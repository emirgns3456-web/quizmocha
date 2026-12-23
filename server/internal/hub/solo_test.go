package hub

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/oguzordu/quizle/internal/game"
)

func testSoloServer() *Server {
	srv := NewServer(NewHub())
	tr := make([]game.Question, 0, 60)
	en := make([]game.Question, 0, 60)
	for i := 0; i < 24; i++ {
		cat := "general"
		if i%2 == 1 {
			cat = "flags"
		}
		q := game.Question{
			ID:       fmt.Sprintf("q-%d", i),
			Category: cat,
			Text:     fmt.Sprintf("Soru %d", i),
			Image:    "",
			Choices:  []string{"A", "B", "C", "D"},
			Correct:  i % 4,
			Duration: 15 * time.Second,
		}
		if cat == "flags" {
			q.Image = "flag:TR"
		}
		tr = append(tr, q)
		eq := q
		eq.Text = fmt.Sprintf("Question %d", i)
		en = append(en, eq)
	}
	srv.SetQuestionPools(map[string][]game.Question{"tr": tr, "en": en}, 10, 0)
	return srv
}

func postJSON(t *testing.T, handler http.HandlerFunc, body any) *httptest.ResponseRecorder {
	t.Helper()
	raw, err := json.Marshal(body)
	if err != nil {
		t.Fatalf("marshal: %v", err)
	}
	req := httptest.NewRequest(http.MethodPost, "/", bytes.NewReader(raw))
	req.RemoteAddr = "203.0.113.10:1234"
	rec := httptest.NewRecorder()
	handler(rec, req)
	return rec
}

func TestSoloStartNeverLeaksAnswers(t *testing.T) {
	srv := testSoloServer()

	for _, mode := range []string{soloModeStandard, soloModeSpeed, soloModeSurvival, soloModeDaily} {
		rec := postJSON(t, srv.SoloStartHandler, map[string]any{"mode": mode, "lang": "tr", "quiz": "general"})
		if rec.Code != http.StatusOK {
			t.Fatalf("%s start status = %d, body = %s", mode, rec.Code, rec.Body.String())
		}
		if strings.Contains(rec.Body.String(), `"correct"`) || strings.Contains(rec.Body.String(), `"correct_index"`) {
			t.Fatalf("%s start response leaked answer key: %s", mode, rec.Body.String())
		}
		var payload soloStartResponse
		if err := json.Unmarshal(rec.Body.Bytes(), &payload); err != nil {
			t.Fatalf("unmarshal: %v", err)
		}
		if payload.SessionID == "" || payload.Question == nil {
			t.Fatalf("%s missing session/question", mode)
		}
		if len(payload.Question.Choices) != 4 {
			t.Fatalf("%s choices = %d", mode, len(payload.Question.Choices))
		}
	}
}

func TestSoloStandardFlowScoresAndFinishes(t *testing.T) {
	srv := testSoloServer()
	rec := postJSON(t, srv.SoloStartHandler, map[string]any{"mode": "standard", "lang": "tr", "quiz": "general"})
	if rec.Code != http.StatusOK {
		t.Fatalf("start status %d: %s", rec.Code, rec.Body.String())
	}
	var start soloStartResponse
	_ = json.Unmarshal(rec.Body.Bytes(), &start)
	if start.Question.Category != "general" {
		t.Fatalf("category = %q, want general", start.Question.Category)
	}
	if start.Question.Image != "" {
		t.Fatalf("flags image leaked into general quiz: %q", start.Question.Image)
	}

	sessionID := start.SessionID
	index := 0
	for {
		srv.soloMu.Lock()
		q := srv.soloSessions[sessionID].questions[index]
		srv.soloSessions[sessionID].questionStart = time.Now().UTC()
		srv.soloMu.Unlock()

		chosen := q.Correct
		if index == 1 {
			chosen = (q.Correct + 1) % 4
		}
		rec = postJSON(t, srv.SoloAnswerHandler, map[string]any{
			"session_id": sessionID,
			"index":      index,
			"choice":     chosen,
		})
		if rec.Code != http.StatusOK {
			t.Fatalf("answer %d status %d: %s", index, rec.Code, rec.Body.String())
		}
		var ans soloAnswerView
		_ = json.Unmarshal(rec.Body.Bytes(), &ans)
		if index == 1 {
			if ans.Correct {
				t.Fatalf("wrong answer marked correct")
			}
			if ans.CorrectIndex != q.Correct {
				t.Fatalf("correct_index = %d, want %d", ans.CorrectIndex, q.Correct)
			}
		} else if !ans.Correct {
			t.Fatalf("answer %d unexpectedly incorrect", index)
		}
		if ans.Finished {
			if ans.Summary == nil {
				t.Fatalf("finished without summary")
			}
			if ans.Summary.Correct != 9 || ans.Summary.Wrong != 1 || ans.Summary.Answered != 10 {
				t.Fatalf("unexpected summary: %+v", ans.Summary)
			}
			if ans.Summary.Score <= 0 || ans.Summary.XP <= 0 {
				t.Fatalf("expected positive score/xp: %+v", ans.Summary)
			}
			if ans.Next != nil {
				t.Fatalf("next question present after finish")
			}
			break
		}
		if ans.Next == nil || ans.Next.Index != index+1 {
			t.Fatalf("missing next question after answer %d: %+v", index, ans.Next)
		}
		if strings.Contains(rec.Body.String(), `"correct_index"`) == false {
			t.Fatalf("answer response should reveal correct_index after answering")
		}
		// Next question payload must not include its answer key.
		nextRaw, _ := json.Marshal(ans.Next)
		if strings.Contains(string(nextRaw), "correct") {
			t.Fatalf("next question leaked answer key: %s", nextRaw)
		}
		index++
	}
}

func TestSoloSurvivalEndsOnWrongAnswer(t *testing.T) {
	srv := testSoloServer()
	rec := postJSON(t, srv.SoloStartHandler, map[string]any{"mode": "survival", "lang": "tr", "quiz": "general"})
	var start soloStartResponse
	_ = json.Unmarshal(rec.Body.Bytes(), &start)

	srv.soloMu.Lock()
	q := srv.soloSessions[start.SessionID].questions[0]
	srv.soloMu.Unlock()
	wrong := (q.Correct + 1) % 4
	rec = postJSON(t, srv.SoloAnswerHandler, map[string]any{
		"session_id": start.SessionID,
		"index":      0,
		"choice":     wrong,
	})
	var ans soloAnswerView
	_ = json.Unmarshal(rec.Body.Bytes(), &ans)
	if !ans.Finished || ans.Summary == nil {
		t.Fatalf("survival should finish on wrong answer: %+v", ans)
	}
	if ans.Summary.Score != 0 || ans.Summary.Wrong != 1 {
		t.Fatalf("unexpected survival summary: %+v", ans.Summary)
	}
}

func TestSoloTimedOutAnswerScoresZero(t *testing.T) {
	srv := testSoloServer()
	rec := postJSON(t, srv.SoloStartHandler, map[string]any{"mode": "standard", "lang": "tr", "quiz": "general"})
	var start soloStartResponse
	_ = json.Unmarshal(rec.Body.Bytes(), &start)

	srv.soloMu.Lock()
	q := srv.soloSessions[start.SessionID].questions[0]
	srv.soloSessions[start.SessionID].questionStart = time.Now().UTC().Add(-20 * time.Second)
	srv.soloMu.Unlock()
	rec = postJSON(t, srv.SoloAnswerHandler, map[string]any{
		"session_id": start.SessionID,
		"index":      0,
		"choice":     q.Correct,
	})
	var ans soloAnswerView
	_ = json.Unmarshal(rec.Body.Bytes(), &ans)
	if !ans.TimedOut || ans.Correct || ans.Points != 0 {
		t.Fatalf("late answer should time out with 0 points: %+v", ans)
	}
}

func TestSoloDailyIsDeterministicPerDay(t *testing.T) {
	srv := testSoloServer()
	first := postJSON(t, srv.SoloStartHandler, map[string]any{"mode": "daily", "lang": "tr"})
	second := postJSON(t, srv.SoloStartHandler, map[string]any{"mode": "daily", "lang": "tr"})
	if first.Code != http.StatusOK || second.Code != http.StatusOK {
		t.Fatalf("daily start failed: %s / %s", first.Body.String(), second.Body.String())
	}
	var a, b soloStartResponse
	_ = json.Unmarshal(first.Body.Bytes(), &a)
	_ = json.Unmarshal(second.Body.Bytes(), &b)
	if a.DailyDate == "" || a.DailyDate != b.DailyDate {
		t.Fatalf("daily date mismatch: %q vs %q", a.DailyDate, b.DailyDate)
	}
	if a.Question.ID != b.Question.ID || a.Question.Text != b.Question.Text {
		t.Fatalf("daily quiz should serve the same first question all day: %+v vs %+v", a.Question, b.Question)
	}
}

func TestSoloRejectsBadInputAndWrongIndex(t *testing.T) {
	srv := testSoloServer()
	if rec := postJSON(t, srv.SoloStartHandler, map[string]any{"mode": "cheat"}); rec.Code != http.StatusBadRequest {
		t.Fatalf("bad mode status = %d", rec.Code)
	}
	if rec := postJSON(t, srv.SoloStartHandler, map[string]any{"mode": "standard", "quiz": "does-not-exist"}); rec.Code != http.StatusNotFound {
		t.Fatalf("unknown quiz status = %d", rec.Code)
	}
	rec := postJSON(t, srv.SoloStartHandler, map[string]any{"mode": "standard", "lang": "tr", "quiz": "general"})
	var start soloStartResponse
	_ = json.Unmarshal(rec.Body.Bytes(), &start)
	rec = postJSON(t, srv.SoloAnswerHandler, map[string]any{"session_id": start.SessionID, "index": 1, "choice": 0})
	if rec.Code != http.StatusConflict {
		t.Fatalf("out-of-order answer status = %d", rec.Code)
	}
	rec = postJSON(t, srv.SoloAnswerHandler, map[string]any{"session_id": start.SessionID, "index": 0, "choice": 9})
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("bad choice status = %d", rec.Code)
	}
}

func TestLibraryQuizzesFiltersAndHidesUnplayableCategories(t *testing.T) {
	srv := NewServer(NewHub())
	tr := make([]game.Question, 0)
	for i := 0; i < 15; i++ {
		tr = append(tr, game.Question{ID: fmt.Sprintf("g-%d", i), Category: "general", Text: "x", Choices: []string{"a", "b", "c", "d"}, Correct: 0})
	}
	tr = append(tr, game.Question{ID: "tiny", Category: "movies", Text: "x", Choices: []string{"a", "b", "c", "d"}, Correct: 0})
	srv.SetQuestionPools(map[string][]game.Question{"tr": tr, "en": tr}, 10, 0)

	req := httptest.NewRequest(http.MethodGet, "/library/quizzes?lang=tr", nil)
	rec := httptest.NewRecorder()
	srv.LibraryQuizzesHandler(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d", rec.Code)
	}
	var payload struct {
		Quizzes []LibraryQuiz `json:"quizzes"`
		Total   int           `json:"total"`
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &payload)
	if payload.Total != 1 || len(payload.Quizzes) != 1 {
		t.Fatalf("expected only playable general category, got %+v", payload)
	}
	if payload.Quizzes[0].Slug != "general" || payload.Quizzes[0].QuestionCount != 15 || payload.Quizzes[0].RoundSize != 10 {
		t.Fatalf("unexpected quiz metadata: %+v", payload.Quizzes[0])
	}

	req = httptest.NewRequest(http.MethodGet, "/library/quizzes?lang=tr&q=olmayan", nil)
	rec = httptest.NewRecorder()
	srv.LibraryQuizzesHandler(rec, req)
	_ = json.Unmarshal(rec.Body.Bytes(), &payload)
	if payload.Total != 0 {
		t.Fatalf("search should return no results, got %d", payload.Total)
	}

	req = httptest.NewRequest(http.MethodGet, "/library/quizzes/general?lang=tr", nil)
	req.SetPathValue("slug", "general")
	rec = httptest.NewRecorder()
	srv.LibraryQuizHandler(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("detail status = %d", rec.Code)
	}
}
