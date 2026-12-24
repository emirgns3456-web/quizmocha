package hub

import (
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	mrand "math/rand"
	"net/http"
	"strings"
	"time"

	"github.com/oguzordu/quizle/internal/game"
)

const (
	soloModeStandard = "standard"
	soloModeDaily    = "daily"
	soloModeSpeed    = "speed"
	soloModeSurvival = "survival"

	soloQuestionDuration = 15 * time.Second
	soloSpeedDuration    = 60 * time.Second
	soloStandardCount    = 10
	soloSurvivalCount    = 30
	soloSpeedCount       = 80
	soloGrace            = 1500 * time.Millisecond
	soloSessionTTL       = 3 * time.Hour
	soloMaxSessions      = 5000
	soloMaxRequestBytes  = 4 << 10
)

type soloSession struct {
	id            string
	lang          string
	mode          string
	quizSlug      string
	questions     []game.Question
	index         int
	score         int
	streak        int
	bestStreak    int
	correct       int
	wrong         int
	answered      int
	questionStart time.Time
	speedDeadline time.Time
	expiresAt     time.Time
	finished      bool
	dailyDate     string
	lastTimedOut  bool
}

type soloQuestionView struct {
	Index      int      `json:"index"`
	Total      int      `json:"total,omitempty"`
	ID         string   `json:"id"`
	Text       string   `json:"text"`
	Choices    []string `json:"choices"`
	Image      string   `json:"image,omitempty"`
	Category   string   `json:"category"`
	DurationMs int64    `json:"duration_ms"`
	DeadlineMs int64    `json:"deadline_ms"`
	Mode       string   `json:"mode"`
	DailyDate  string   `json:"daily_date,omitempty"`
}

type soloSummary struct {
	Score      int    `json:"score"`
	Correct    int    `json:"correct"`
	Wrong      int    `json:"wrong"`
	Answered   int    `json:"answered"`
	Total      int    `json:"total"`
	BestStreak int    `json:"best_streak"`
	Mode       string `json:"mode"`
	Category   string `json:"category"`
	QuizSlug   string `json:"quiz_slug"`
	Lang       string `json:"lang"`
	DailyDate  string `json:"daily_date,omitempty"`
	XP         int    `json:"xp"`
}

type soloAnswerView struct {
	Correct       bool              `json:"correct"`
	CorrectIndex  int               `json:"correct_index"`
	Choice        int               `json:"choice"`
	TimedOut      bool              `json:"timed_out"`
	Points        int               `json:"points"`
	Score         int               `json:"score"`
	Streak        int               `json:"streak"`
	BestStreak    int               `json:"best_streak"`
	QuestionIndex int               `json:"question_index"`
	Finished      bool              `json:"finished"`
	Next          *soloQuestionView `json:"next,omitempty"`
	Summary       *soloSummary      `json:"summary,omitempty"`
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeJSONError(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, map[string]any{"error": code, "message": message})
}

func validSoloMode(mode string) bool {
	switch mode {
	case soloModeStandard, soloModeDaily, soloModeSpeed, soloModeSurvival:
		return true
	default:
		return false
	}
}

func validSlug(slug string) bool {
	if len(slug) == 0 || len(slug) > 32 {
		return false
	}
	for _, r := range slug {
		if (r < 'a' || r > 'z') && (r < '0' || r > '9') && r != '-' {
			return false
		}
	}
	return true
}

// selectSoloQuestions pulls a balanced set of questions for a solo session.
// For mixed sets it round-robins across categories so one large category does
// not dominate the run.
func (s *Server) selectSoloQuestions(lang, category string, count int, rng *mrand.Rand) ([]game.Question, error) {
	available := s.poolFor(lang)
	if len(available) == 0 {
		return nil, errors.New("no questions available")
	}
	if category != "" {
		filtered := make([]game.Question, 0, len(available))
		for _, q := range available {
			if q.Category == category {
				filtered = append(filtered, q)
			}
		}
		if len(filtered) < soloStandardCount {
			return nil, fmt.Errorf("category %q is not playable", category)
		}
		shuffled := append([]game.Question(nil), filtered...)
		rng.Shuffle(len(shuffled), func(i, j int) { shuffled[i], shuffled[j] = shuffled[j], shuffled[i] })
		if count > len(shuffled) {
			count = len(shuffled)
		}
		return shuffled[:count], nil
	}

	byCategory := make(map[string][]game.Question)
	slugs := make([]string, 0)
	for _, q := range available {
		if _, ok := byCategory[q.Category]; !ok {
			slugs = append(slugs, q.Category)
		}
		byCategory[q.Category] = append(byCategory[q.Category], q)
	}
	rng.Shuffle(len(slugs), func(i, j int) { slugs[i], slugs[j] = slugs[j], slugs[i] })
	for _, slug := range slugs {
		group := byCategory[slug]
		rng.Shuffle(len(group), func(i, j int) { group[i], group[j] = group[j], group[i] })
	}
	out := make([]game.Question, 0, count)
	for len(out) < count {
		added := false
		for _, slug := range slugs {
			group := byCategory[slug]
			if len(group) == 0 {
				continue
			}
			out = append(out, group[0])
			byCategory[slug] = group[1:]
			added = true
			if len(out) == count {
				break
			}
		}
		if !added {
			break
		}
	}
	return out, nil
}

func fnvSeed(parts ...string) int64 {
	var h uint64 = 14695981039346656037
	for _, part := range parts {
		for i := 0; i < len(part); i++ {
			h ^= uint64(part[i])
			h *= 1099511628211
		}
		h ^= 0xff
		h *= 1099511628211
	}
	return int64(h & math.MaxInt64)
}

func soloQuestionDurationFor(mode string, q game.Question) time.Duration {
	if mode == soloModeSpeed {
		return soloQuestionDuration
	}
	if q.Duration > 0 {
		return q.Duration
	}
	return soloQuestionDuration
}

func (s *Server) viewSoloQuestion(sess *soloSession, now time.Time) *soloQuestionView {
	if sess.index >= len(sess.questions) {
		return nil
	}
	q := sess.questions[sess.index]
	deadline := soloQuestionDurationFor(sess.mode, q)
	if sess.mode == soloModeSpeed {
		deadline = sess.speedDeadline.Sub(now)
	} else if !sess.questionStart.IsZero() {
		deadline = sess.questionStart.Add(soloQuestionDurationFor(sess.mode, q)).Sub(now)
	}
	if deadline < 0 {
		deadline = 0
	}
	view := &soloQuestionView{
		Index:      sess.index,
		ID:         q.ID,
		Text:       q.Text,
		Choices:    append([]string(nil), q.Choices...),
		Image:      q.Image,
		Category:   q.Category,
		DurationMs: deadline.Milliseconds(),
		DeadlineMs: deadline.Milliseconds(),
		Mode:       sess.mode,
		DailyDate:  sess.dailyDate,
	}
	if sess.mode != soloModeSpeed {
		view.Total = len(sess.questions)
	}
	return view
}

func soloXP(summary soloSummary) int {
	xp := summary.Correct * 10
	if summary.Mode == soloModeDaily {
		xp += 20
	}
	if summary.Mode == soloModeSurvival {
		xp += summary.Correct * 2
	}
	if summary.Mode == soloModeSpeed {
		xp += summary.Correct * 2
	}
	return xp
}

func (sess *soloSession) summary() *soloSummary {
	cat := sess.quizSlug
	if cat == "" {
		cat = "mixed"
	}
	out := &soloSummary{
		Score:      sess.score,
		Correct:    sess.correct,
		Wrong:      sess.wrong,
		Answered:   sess.answered,
		Total:      len(sess.questions),
		BestStreak: sess.bestStreak,
		Mode:       sess.mode,
		Category:   cat,
		QuizSlug:   sess.quizSlug,
		Lang:       sess.lang,
		DailyDate:  sess.dailyDate,
	}
	out.XP = soloXP(*out)
	return out
}

type soloStartRequest struct {
	Quiz string `json:"quiz"`
	Mode string `json:"mode"`
	Lang string `json:"lang"`
}

type soloStartResponse struct {
	SessionID   string            `json:"session_id"`
	Mode        string            `json:"mode"`
	Lang        string            `json:"lang"`
	Quiz        *LibraryQuiz      `json:"quiz,omitempty"`
	Category    string            `json:"category"`
	DailyDate   string            `json:"daily_date,omitempty"`
	Total       int               `json:"total,omitempty"`
	TimeLimitMs int64             `json:"time_limit_ms,omitempty"`
	Question    *soloQuestionView `json:"question"`
}

// SoloStartHandler handles POST /solo/start. It starts a server-authoritative
// solo round: the response contains the first question without its answer
// key, and every later answer is checked by the server.
func (s *Server) SoloStartHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	if !s.soloLimiter.Allow(clientIP(r)) {
		writeJSONError(w, http.StatusTooManyRequests, "rate_limited", "Çok fazla oyun başlattın, biraz bekleyip tekrar dene.")
		return
	}

	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, soloMaxRequestBytes))
	var req soloStartRequest
	if err := decoder.Decode(&req); err != nil {
		if errors.Is(err, io.EOF) {
			req = soloStartRequest{}
		} else {
			writeJSONError(w, http.StatusBadRequest, "invalid_body", "Geçersiz istek.")
			return
		}
	}

	mode := strings.TrimSpace(req.Mode)
	if mode == "" {
		mode = soloModeStandard
	}
	if !validSoloMode(mode) {
		writeJSONError(w, http.StatusBadRequest, "invalid_mode", "Geçersiz oyun modu.")
		return
	}
	lang := strings.TrimSpace(req.Lang)
	if lang != "en" {
		lang = "tr"
	}

	// Accept "builtin:<slug>" or a bare category slug. "mixed" / "daily"
	// mean no category restriction.
	slug := strings.TrimSpace(req.Quiz)
	slug = strings.TrimPrefix(slug, "builtin:")
	if slug == "mixed" || slug == "daily" {
		slug = ""
	}
	if slug != "" && !validSlug(slug) {
		writeJSONError(w, http.StatusBadRequest, "invalid_quiz", "Geçersiz quiz.")
		return
	}

	now := time.Now().UTC()
	var (
		cat     string
		seed    int64
		count   int
		daily   string
		quizRef *LibraryQuiz
	)
	switch mode {
	case soloModeDaily:
		daily = now.Format("2006-01-02")
		seed = fnvSeed("daily", daily, lang)
		count = soloStandardCount
	case soloModeSpeed:
		cat = slug
		seed = randomSeed(now)
		count = soloSpeedCount
	case soloModeSurvival:
		cat = slug
		seed = randomSeed(now)
		count = soloSurvivalCount
	default:
		cat = slug
		seed = randomSeed(now)
		count = soloStandardCount
	}

	if cat != "" && validSlug(cat) {
		for _, item := range s.libraryQuizzes(lang) {
			if item.Slug == cat {
				copyItem := item
				quizRef = &copyItem
				break
			}
		}
		if quizRef == nil {
			writeJSONError(w, http.StatusNotFound, "quiz_not_found", "Quiz bulunamadı.")
			return
		}
	}

	rng := mrand.New(mrand.NewSource(seed))
	qs, err := s.selectSoloQuestions(lang, cat, count, rng)
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "quiz_unavailable", err.Error())
		return
	}
	if len(qs) < soloStandardCount {
		writeJSONError(w, http.StatusBadRequest, "quiz_unavailable", "Bu quiz için yeterli soru yok.")
		return
	}

	sess := &soloSession{
		id:        generateToken(18),
		lang:      lang,
		mode:      mode,
		quizSlug:  cat,
		questions: qs,
		dailyDate: daily,
		expiresAt: now.Add(soloSessionTTL),
	}
	if mode == soloModeSpeed {
		sess.speedDeadline = now.Add(soloSpeedDuration)
	}
	sess.questionStart = now

	s.soloMu.Lock()
	s.cleanupSoloSessionsLocked(now)
	for len(s.soloSessions) >= soloMaxSessions {
		// Evict the oldest session if the server is under memory pressure.
		var oldestID string
		var oldest time.Time
		for id, existing := range s.soloSessions {
			if oldestID == "" || existing.expiresAt.Before(oldest) {
				oldestID = id
				oldest = existing.expiresAt
			}
		}
		if oldestID == "" {
			break
		}
		delete(s.soloSessions, oldestID)
	}
	s.soloSessions[sess.id] = sess
	s.soloMu.Unlock()

	if cat != "" {
		s.addLibraryPlay(cat)
	}

	resp := soloStartResponse{
		SessionID: sess.id,
		Mode:      mode,
		Lang:      lang,
		Quiz:      quizRef,
		Category:  cat,
		DailyDate: daily,
		Question:  s.viewSoloQuestion(sess, now),
	}
	if mode == soloModeSpeed {
		resp.TimeLimitMs = soloSpeedDuration.Milliseconds()
	} else {
		resp.Total = len(sess.questions)
	}
	writeJSON(w, http.StatusOK, resp)
}

func randomSeed(now time.Time) int64 {
	var b [8]byte
	if _, err := rand.Read(b[:]); err == nil {
		var n int64
		for _, v := range b {
			n = (n << 8) | int64(v)
		}
		if n < 0 {
			n = -n
		}
		return n
	}
	return now.UnixNano()
}

func (s *Server) cleanupSoloSessionsLocked(now time.Time) {
	for id, sess := range s.soloSessions {
		if now.After(sess.expiresAt) {
			delete(s.soloSessions, id)
		}
	}
}

type soloAnswerRequest struct {
	SessionID string `json:"session_id"`
	Index     *int   `json:"index"`
	Choice    *int   `json:"choice"`
}

// SoloAnswerHandler handles POST /solo/answer. Timing and correctness are
// decided entirely on the server; the client only sends which option it picked.
func (s *Server) SoloAnswerHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, soloMaxRequestBytes))
	var req soloAnswerRequest
	if err := decoder.Decode(&req); err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid_body", "Geçersiz istek.")
		return
	}
	req.SessionID = strings.TrimSpace(req.SessionID)
	if req.SessionID == "" || req.Index == nil || req.Choice == nil {
		writeJSONError(w, http.StatusBadRequest, "missing_fields", "Eksik alanlar.")
		return
	}

	now := time.Now().UTC()
	s.soloMu.Lock()
	defer s.soloMu.Unlock()

	sess, ok := s.soloSessions[req.SessionID]
	if !ok || now.After(sess.expiresAt) {
		writeJSONError(w, http.StatusNotFound, "session_not_found", "Oyun oturumu bulunamadı.")
		return
	}
	if sess.finished {
		writeJSONError(w, http.StatusConflict, "already_finished", "Bu oyun zaten bitti.")
		return
	}
	if *req.Index != sess.index || sess.index >= len(sess.questions) {
		writeJSONError(w, http.StatusConflict, "question_mismatch", "Soru sırası uyuşmuyor.")
		return
	}
	q := sess.questions[sess.index]
	if *req.Choice < 0 || *req.Choice >= len(q.Choices) {
		writeJSONError(w, http.StatusBadRequest, "invalid_choice", "Geçersiz seçenek.")
		return
	}
	choice := *req.Choice
	elapsed := now.Sub(sess.questionStart)
	if elapsed < 0 {
		elapsed = 0
	}

	questionDuration := soloQuestionDurationFor(sess.mode, q)
	timedOut := false
	remaining := questionDuration - elapsed
	if sess.mode == soloModeSpeed {
		remaining = sess.speedDeadline.Sub(now)
		if remaining < 0 {
			timedOut = true
			remaining = 0
		}
	} else if elapsed > questionDuration+soloGrace {
		timedOut = true
		remaining = 0
	}

	correct := !timedOut && choice == q.Correct
	streakBefore := sess.streak
	points := 0
	sess.answered++
	if correct {
		points = game.Score(true, questionDuration, remaining, streakBefore)
		sess.score += points
		sess.correct++
		sess.streak++
		if sess.streak > sess.bestStreak {
			sess.bestStreak = sess.streak
		}
	} else {
		sess.wrong++
		sess.streak = 0
	}
	sess.lastTimedOut = timedOut

	finished := false
	switch sess.mode {
	case soloModeSurvival:
		if !correct {
			finished = true
		}
	case soloModeSpeed:
		if timedOut || now.Sub(sess.speedDeadline) >= 0 {
			finished = true
		}
	}
	if !finished {
		if sess.index+1 >= len(sess.questions) {
			finished = true
		} else {
			sess.index++
			sess.questionStart = now
			if sess.mode == soloModeSpeed && now.Sub(sess.speedDeadline) >= 0 {
				finished = true
			}
		}
	}

	view := soloAnswerView{
		Correct:       correct,
		CorrectIndex:  q.Correct,
		Choice:        choice,
		TimedOut:      timedOut,
		Points:        points,
		Score:         sess.score,
		Streak:        sess.streak,
		BestStreak:    sess.bestStreak,
		QuestionIndex: *req.Index,
		Finished:      finished,
	}
	if finished {
		sess.finished = true
		sess.expiresAt = now.Add(30 * time.Minute)
		view.Summary = sess.summary()
	} else {
		view.Next = s.viewSoloQuestion(sess, now)
	}
	writeJSON(w, http.StatusOK, view)
}

// initSoloState lazily initialises solo/library maps. NewServer calls this so
// production paths are ready, and tests that construct a bare Server still
// work safely.
func (s *Server) initSoloState() {
	if s.soloSessions == nil {
		s.soloSessions = make(map[string]*soloSession)
	}
	if s.libraryPlays == nil {
		s.libraryPlays = make(map[string]int64)
	}
	if s.soloLimiter == nil {
		s.soloLimiter = newRateLimiter(40, time.Minute)
	}
}
