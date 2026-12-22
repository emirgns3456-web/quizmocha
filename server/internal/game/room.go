// Package game implements QuizMocha's core multiplayer quiz logic as a pure,
// network-free state machine. A Room advances only in response to explicit
// method calls carrying a caller-supplied timestamp, and reports what
// happened via returned events. Callers (the WebSocket hub) own goroutines,
// timers, and wall-clock time; this package owns none of that, which is what
// makes it deterministically testable.
package game

import (
	"errors"
	"sort"
	"time"
)

// ErrGameAlreadyStarted is returned by AddPlayer once the Room has left
// PhaseLobby.
var ErrGameAlreadyStarted = errors.New("game already started")

// Phase is where a Room currently sits in its lifecycle.
type Phase int

const (
	PhaseLobby Phase = iota
	PhaseQuestion
	PhaseReveal
	PhaseFinished
)

func (p Phase) String() string {
	switch p {
	case PhaseLobby:
		return "lobby"
	case PhaseQuestion:
		return "question"
	case PhaseReveal:
		return "reveal"
	case PhaseFinished:
		return "finished"
	default:
		return "unknown"
	}
}

// PlayerID uniquely identifies a player within a Room.
type PlayerID string

// Player tracks a participant's identity and running game state. Avatar is
// an opaque string the frontend knows how to render (e.g. "emoji|#hexcolor")
// — the server never interprets it, just relays it.
type Player struct {
	ID     PlayerID
	Name   string
	Avatar string
	Score  int
	Streak int

	// LongestStreak, CorrectCount, WrongCount and AnsweredCount are the
	// authoritative per-player round summary shown on the results screen.
	LongestStreak int
	CorrectCount  int
	WrongCount    int
	AnsweredCount int

	// totalElapsedCorrect and correctAnswerCount track response speed only
	// for the end-of-game FastestPlayerBonus award — they never affect
	// per-question scoring, so a slower player never loses points to a
	// faster one.
	totalElapsedCorrect time.Duration
	correctAnswerCount  int

	// totalElapsed is the sum of response times for every answer (correct or
	// not), used for the average response time shown in results.
	totalElapsed time.Duration
}

// Question is one round of the quiz. Correct is the index into Choices.
// Image is an opaque hint the frontend knows how to render (e.g.
// "flag:TR") — the server never interprets it, just relays it.
type Question struct {
	ID          string
	Category    string
	Text        string
	Image       string
	Choices     []string
	Correct     int
	Explanation string
	Duration    time.Duration
}

// Event is a marker interface for anything a Room reports back to its caller.
// Concrete event types are declared in events.go.
type Event interface{}

type answer struct {
	choice       int
	at           time.Time
	streakBefore int // player's streak going into this answer, for scoring at reveal
}

// Room is the state machine for one game. Zero value is not usable; create
// with NewRoom.
type Room struct {
	phase           Phase
	questions       []Question
	currentIdx      int
	players         map[PlayerID]*Player
	answers         map[PlayerID]answer
	questionStarted time.Time
	questionEnds    time.Time

	// lastReveal and lastFinished keep the most recent reveal/finish payload
	// so a reconnecting client can be sent the exact screen state it missed.
	lastReveal   *QuestionRevealed
	lastFinished *GameFinished
}

// Snapshot is a point-in-time view of a Room used to resynchronise a client
// that reconnects after a dropped WebSocket. It carries only information that
// the reconnecting player is allowed to see: the correct answer is omitted
// until the room is already in PhaseReveal or PhaseFinished, and
// MyAnswerChoice only exposes that player's own locked-in pick.
type Snapshot struct {
	Phase            Phase
	Question         *Question
	Index            int
	Total            int
	Deadline         time.Time
	CorrectChoice    *int
	PointsAwarded    map[PlayerID]int
	Scores           map[PlayerID]int
	Explanation      string
	HasFastestPlayer bool
	FastestPlayerID  PlayerID
	Stats            map[PlayerID]PlayerStats
	AnsweredIDs      []PlayerID
	MyAnswerChoice   *int
}

// NewRoom creates a Room in PhaseLobby, ready for Start.
func NewRoom(players []Player, questions []Question) *Room {
	m := make(map[PlayerID]*Player, len(players))
	for i := range players {
		p := players[i]
		m[p.ID] = &p
	}
	return &Room{
		phase:     PhaseLobby,
		questions: questions,
		players:   m,
		answers:   make(map[PlayerID]answer),
	}
}

// Phase reports the Room's current phase.
func (r *Room) Phase() Phase {
	return r.phase
}

// Players returns a snapshot of every enrolled player, for building an
// initial roster when a new connection joins mid-lobby.
func (r *Room) Players() []Player {
	out := make([]Player, 0, len(r.players))
	for _, p := range r.players {
		out = append(out, *p)
	}
	return out
}

// AddPlayer enrolls a new player while the Room is still in the lobby. It is
// rejected once the game has started so mid-game joiners can't dodge
// questions everyone else already answered.
func (r *Room) AddPlayer(id PlayerID, name, avatar string) ([]Event, error) {
	if r.phase != PhaseLobby {
		return nil, ErrGameAlreadyStarted
	}
	r.players[id] = &Player{ID: id, Name: name, Avatar: avatar}
	return []Event{PlayerJoined{PlayerID: id, Name: name, Avatar: avatar}}, nil
}

// Start moves the Room from PhaseLobby into the first question.
func (r *Room) Start(now time.Time) []Event {
	if len(r.questions) == 0 {
		return nil
	}
	r.lastReveal = nil
	r.lastFinished = nil
	return r.beginQuestion(0, now)
}

func (r *Room) beginQuestion(idx int, now time.Time) []Event {
	r.currentIdx = idx
	r.phase = PhaseQuestion
	r.answers = make(map[PlayerID]answer)
	r.lastReveal = nil
	q := r.questions[idx]
	r.questionStarted = now
	r.questionEnds = now.Add(q.Duration)
	return []Event{QuestionStarted{
		Question: q,
		Deadline: r.questionEnds,
		Index:    idx + 1,
		Total:    len(r.questions),
	}}
}

// Reset returns a finished (or in-progress) Room to PhaseLobby with the same
// roster but every player's score, streak, and speed stats cleared, ready
// for a "play again" with a fresh question set.
func (r *Room) Reset(questions []Question) []Event {
	r.phase = PhaseLobby
	r.questions = questions
	r.currentIdx = 0
	r.answers = make(map[PlayerID]answer)
	r.lastReveal = nil
	r.lastFinished = nil
	for _, p := range r.players {
		p.Score = 0
		p.Streak = 0
		p.LongestStreak = 0
		p.CorrectCount = 0
		p.WrongCount = 0
		p.AnsweredCount = 0
		p.totalElapsedCorrect = 0
		p.correctAnswerCount = 0
		p.totalElapsed = 0
	}
	return []Event{GameReset{}}
}

// SubmitAnswer records a player's choice for the current question.
// Correctness (and its effect on streak) is decided immediately, but the
// points it earns depend on this round's final answer order, so they aren't
// computed until reveal. If every player has now answered, the question is
// revealed immediately.
func (r *Room) SubmitAnswer(id PlayerID, choice int, now time.Time) []Event {
	if r.phase != PhaseQuestion {
		return nil
	}
	player := r.players[id]
	if player == nil {
		return nil
	}
	if _, already := r.answers[id]; already {
		return nil
	}
	// Answers arriving at or after the server deadline are dropped. The
	// reveal timer may not have fired yet, so the clock must be enforced here
	// rather than relying on Tick alone.
	if !now.Before(r.questionEnds) {
		return nil
	}
	q := r.questions[r.currentIdx]
	if choice < 0 || choice >= len(q.Choices) {
		return nil
	}

	elapsed := now.Sub(r.questionStarted)
	if elapsed < 0 {
		elapsed = 0
	}
	r.answers[id] = answer{choice: choice, at: now, streakBefore: player.Streak}
	player.AnsweredCount++
	player.totalElapsed += elapsed

	if choice == q.Correct {
		player.Streak++
		player.CorrectCount++
		if player.Streak > player.LongestStreak {
			player.LongestStreak = player.Streak
		}
	} else {
		player.Streak = 0
		player.WrongCount++
	}

	// Correctness stays on the server until reveal; the client only learns
	// that the answer was recorded.
	events := []Event{AnswerAccepted{PlayerID: id}}

	if len(r.answers) >= len(r.players) {
		events = append(events, r.reveal()...)
	}
	return events
}

// Tick lets the caller drive timeout-based transitions. If the current
// question's deadline has passed, the question is revealed. Otherwise it is
// a no-op.
func (r *Room) Tick(now time.Time) []Event {
	if r.phase != PhaseQuestion {
		return nil
	}
	if now.Before(r.questionEnds) {
		return nil
	}
	return r.reveal()
}

func (r *Room) reveal() []Event {
	r.phase = PhaseReveal
	q := r.questions[r.currentIdx]

	pointsAwarded := make(map[PlayerID]int)
	for id, a := range r.answers {
		if a.choice != q.Correct {
			continue
		}
		player := r.players[id]
		points := Score(true, q.Duration, r.questionEnds.Sub(a.at), a.streakBefore)
		pointsAwarded[id] = points
		player.Score += points
		player.totalElapsedCorrect += a.at.Sub(r.questionStarted)
		player.correctAnswerCount++
	}

	scores := make(map[PlayerID]int, len(r.players))
	for id, p := range r.players {
		scores[id] = p.Score
	}

	ev := QuestionRevealed{
		CorrectChoice: q.Correct,
		PointsAwarded: pointsAwarded,
		Scores:        scores,
		Explanation:   q.Explanation,
	}
	// Keep a private copy for reconnects; the maps are never mutated after
	// reveal, so sharing them with the snapshot is safe on the actor goroutine.
	r.lastReveal = &ev
	return []Event{ev}
}

// NextQuestion advances from PhaseReveal to the next question, or to
// PhaseFinished if the question just revealed was the last one.
func (r *Room) NextQuestion(now time.Time) []Event {
	if r.phase != PhaseReveal {
		return nil
	}
	next := r.currentIdx + 1
	if next >= len(r.questions) {
		r.phase = PhaseFinished

		fastestID, hasFastest := r.fastestPlayer()
		if hasFastest {
			r.players[fastestID].Score += FastestPlayerBonus
		}

		scores := make(map[PlayerID]int, len(r.players))
		stats := make(map[PlayerID]PlayerStats, len(r.players))
		for id, p := range r.players {
			scores[id] = p.Score
			avgMs := 0
			if p.AnsweredCount > 0 {
				avgMs = int((p.totalElapsed / time.Duration(p.AnsweredCount)).Milliseconds())
			}
			unanswered := len(r.questions) - p.AnsweredCount
			if unanswered < 0 {
				unanswered = 0
			}
			stats[id] = PlayerStats{
				Correct:       p.CorrectCount,
				Wrong:         p.WrongCount,
				Unanswered:    unanswered,
				LongestStreak: p.LongestStreak,
				AvgResponseMs: avgMs,
			}
		}
		ev := GameFinished{
			FinalScores:      scores,
			HasFastestPlayer: hasFastest,
			FastestPlayerID:  fastestID,
			Stats:            stats,
		}
		r.lastFinished = &ev
		return []Event{ev}
	}
	return r.beginQuestion(next, now)
}

// SnapshotFor returns a consistent view of the room for the given player,
// used when that player's WebSocket reconnects. Must be called from the
// actor goroutine (or while the Room is otherwise exclusively owned).
func (r *Room) SnapshotFor(id PlayerID) Snapshot {
	snap := Snapshot{
		Phase:         r.phase,
		PointsAwarded: map[PlayerID]int{},
		Scores:        map[PlayerID]int{},
		Stats:         map[PlayerID]PlayerStats{},
		AnsweredIDs:   []PlayerID{},
	}
	if r.phase != PhaseLobby && len(r.questions) > 0 && r.currentIdx >= 0 && r.currentIdx < len(r.questions) {
		q := r.questions[r.currentIdx]
		snap.Question = &q
		snap.Index = r.currentIdx + 1
		snap.Total = len(r.questions)
	}
	if r.phase == PhaseQuestion || r.phase == PhaseReveal || r.phase == PhaseFinished {
		snap.Deadline = r.questionEnds
	}
	for playerID, p := range r.players {
		snap.Scores[playerID] = p.Score
	}
	for playerID := range r.answers {
		snap.AnsweredIDs = append(snap.AnsweredIDs, playerID)
	}
	sort.Slice(snap.AnsweredIDs, func(i, j int) bool {
		return snap.AnsweredIDs[i] < snap.AnsweredIDs[j]
	})
	if a, ok := r.answers[id]; ok {
		choice := a.choice
		snap.MyAnswerChoice = &choice
	}

	switch r.phase {
	case PhaseLobby:
		// Lobby resets are represented as an empty running state; the client
		// clears scores/stats/question when it applies this snapshot.
		snap.Scores = map[PlayerID]int{}
		snap.AnsweredIDs = []PlayerID{}
	case PhaseReveal:
		if r.lastReveal != nil {
			cc := r.lastReveal.CorrectChoice
			snap.CorrectChoice = &cc
			snap.PointsAwarded = r.lastReveal.PointsAwarded
			snap.Scores = r.lastReveal.Scores
			snap.Explanation = r.lastReveal.Explanation
		}
	case PhaseFinished:
		if r.lastFinished != nil {
			snap.Scores = r.lastFinished.FinalScores
			snap.HasFastestPlayer = r.lastFinished.HasFastestPlayer
			snap.FastestPlayerID = r.lastFinished.FastestPlayerID
			snap.Stats = r.lastFinished.Stats
		}
		if r.lastReveal != nil {
			// The last question's correct answer is public once the round is
			// over, and the result screen needs the player's own verdict.
			cc := r.lastReveal.CorrectChoice
			snap.CorrectChoice = &cc
			snap.Explanation = r.lastReveal.Explanation
		}
	}
	return snap
}

// fastestPlayer finds whoever had the lowest average response time among
// their correct answers. Players with no correct answers don't qualify.
// Exact ties are broken by PlayerID so the result is deterministic
// regardless of Go's randomized map iteration order.
func (r *Room) fastestPlayer() (PlayerID, bool) {
	var bestID PlayerID
	var bestAvg time.Duration
	found := false

	for id, p := range r.players {
		if p.correctAnswerCount == 0 {
			continue
		}
		avg := p.totalElapsedCorrect / time.Duration(p.correctAnswerCount)
		if !found || avg < bestAvg || (avg == bestAvg && id < bestID) {
			bestID, bestAvg, found = id, avg, true
		}
	}

	return bestID, found
}
