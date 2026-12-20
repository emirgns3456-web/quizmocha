package hub

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/oguzordu/quizle/internal/game"
)

func customRoomBody(t *testing.T, questionCount int) *bytes.Reader {
	t.Helper()
	req := customRoomRequest{}
	for i := 0; i < questionCount; i++ {
		req.Questions = append(req.Questions, customQuestionInput{
			Text:    "Custom question?",
			Choices: []string{"A", "B", "C", "D"},
			Correct: i % 4,
		})
	}
	body, err := json.Marshal(req)
	if err != nil {
		t.Fatalf("marshal custom room: %v", err)
	}
	return bytes.NewReader(body)
}

func TestServer_CreateRoomHandler_acceptsCustomQuestions(t *testing.T) {
	h := NewHub()
	srv := NewServer(h)
	srv.SetDefaultQuestions([]game.Question{{ID: "pool", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Duration: time.Second}}, time.Second)

	body := customRoomBody(t, 3)
	req := httptest.NewRequest(http.MethodPost, "/rooms?lang=tr", body)
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	srv.CreateRoomHandler(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200: %s", w.Code, w.Body.String())
	}
	var resp createRoomResponse
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("unmarshal response: %v", err)
	}
	actor, ok := h.GetRoom(resp.Code)
	if !ok {
		t.Fatalf("room %q not found", resp.Code)
	}
	t.Cleanup(actor.Stop)

	if got := actor.QuestionCount(); got != 3 {
		t.Fatalf("QuestionCount() = %d, want 3", got)
	}
	if len(actor.Source().Custom) != 3 {
		t.Fatalf("custom source length = %d, want 3", len(actor.Source().Custom))
	}

	sub, unsub := actor.Subscribe()
	defer unsub()
	actor.Start()
	var first game.QuestionStarted
	select {
	case ev := <-sub:
		qs, ok := ev.(game.QuestionStarted)
		if !ok {
			t.Fatalf("first event = %T, want QuestionStarted", ev)
		}
		first = qs
	case <-time.After(testTimeout):
		t.Fatal("timed out waiting for QuestionStarted")
	}
	if first.Question.Text != "Custom question?" {
		t.Errorf("Question.Text = %q, want custom question", first.Question.Text)
	}
	if first.Total != 3 {
		t.Errorf("QuestionStarted.Total = %d, want 3", first.Total)
	}
}

func TestDecodeCustomQuestions_keepsExplanationAndEnforcesLimit(t *testing.T) {
	body := `{"questions":[{"text":"Q","choices":["a","b","c","d"],"correct":2,"explanation":"  Because C  "}]}`
	req := httptest.NewRequest(http.MethodPost, "/rooms", strings.NewReader(body))
	w := httptest.NewRecorder()
	questions, ok, err := decodeCustomQuestions(w, req)
	if err != nil || !ok {
		t.Fatalf("decodeCustomQuestions() = ok %v, err %v; want ok, nil", ok, err)
	}
	if got := questions[0].Explanation; got != "Because C" {
		t.Fatalf("Explanation = %q, want %q", got, "Because C")
	}

	overlong := strings.Repeat("x", maxCustomExplLen+1)
	body = `{"questions":[{"text":"Q","choices":["a","b","c","d"],"correct":0,"explanation":"` + overlong + `"}]}`
	req = httptest.NewRequest(http.MethodPost, "/rooms", strings.NewReader(body))
	w = httptest.NewRecorder()
	if _, _, err := decodeCustomQuestions(w, req); err == nil {
		t.Fatal("decodeCustomQuestions() accepted an overlong explanation")
	}
}

func TestServer_CreateRoomHandler_rejectsInvalidCustomQuestions(t *testing.T) {
	cases := map[string]string{
		"empty":            `{}`,
		"no choices":       `{"questions":[{"text":"Q","choices":["a"],"correct":0}]}`,
		"five choices":     `{"questions":[{"text":"Q","choices":["a","b","c","d","e"],"correct":0}]}`,
		"blank text":       `{"questions":[{"text":"   ","choices":["a","b","c","d"],"correct":0}]}`,
		"blank choice":     `{"questions":[{"text":"Q","choices":["a","","c","d"],"correct":0}]}`,
		"bad correct":      `{"questions":[{"text":"Q","choices":["a","b","c","d"],"correct":4}]}`,
		"negative correct": `{"questions":[{"text":"Q","choices":["a","b","c","d"],"correct":-1}]}`,
		"malformed json":   `{"questions":`,
		"too many":         strings.TrimSuffix(strings.Repeat(`{"text":"Q","choices":["a","b","c","d"],"correct":0},`, maxCustomQuestions+1), ","),
	}
	for name, body := range cases {
		t.Run(name, func(t *testing.T) {
			srv := NewServer(NewHub())
			if name == "too many" {
				body = `{"questions":[` + body + `]}`
			}
			req := httptest.NewRequest(http.MethodPost, "/rooms", strings.NewReader(body))
			w := httptest.NewRecorder()
			srv.CreateRoomHandler(w, req)
			if w.Code != http.StatusBadRequest {
				t.Fatalf("status = %d, want 400 (body: %s)", w.Code, w.Body.String())
			}
		})
	}
}

func TestServer_RematchRoomHandler_keepsCustomQuestions(t *testing.T) {
	h := NewHub()
	srv := NewServer(h)
	srv.SetDefaultQuestions([]game.Question{{ID: "pool", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Duration: time.Second}}, time.Second)

	req := httptest.NewRequest(http.MethodPost, "/rooms", customRoomBody(t, 2))
	w := httptest.NewRecorder()
	srv.CreateRoomHandler(w, req)
	var resp createRoomResponse
	json.Unmarshal(w.Body.Bytes(), &resp)
	actor, ok := h.GetRoom(resp.Code)
	if !ok {
		t.Fatalf("room %q not found", resp.Code)
	}
	t.Cleanup(actor.Stop)

	mux := http.NewServeMux()
	mux.HandleFunc("POST /rooms/{code}/rematch", srv.RematchRoomHandler)
	rematch := httptest.NewRequest(http.MethodPost, "/rooms/"+resp.Code+"/rematch", nil)
	rematch.Header.Set(hostTokenHeader, resp.HostToken)
	rw := httptest.NewRecorder()
	mux.ServeHTTP(rw, rematch)

	if rw.Code != http.StatusOK {
		t.Fatalf("rematch status = %d, want 200: %s", rw.Code, rw.Body.String())
	}
	src := actor.Source()
	if len(src.Custom) != 2 {
		t.Fatalf("custom source after rematch = %d questions, want 2", len(src.Custom))
	}
	if actor.QuestionCount() != 2 {
		t.Fatalf("QuestionCount() after rematch = %d, want 2", actor.QuestionCount())
	}
}

func TestServer_RoomStatusHandler_reportsQuestionCount(t *testing.T) {
	h := NewHub()
	questions := []game.Question{
		{ID: "q1", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Duration: time.Second},
		{ID: "q2", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Duration: time.Second},
		{ID: "q3", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Duration: time.Second},
	}
	code, actor := h.CreateRoom(questions, time.Second)
	t.Cleanup(actor.Stop)

	srv := NewServer(h)
	mux := http.NewServeMux()
	mux.HandleFunc("GET /rooms/{code}", srv.RoomStatusHandler)
	req := httptest.NewRequest(http.MethodGet, "/rooms/"+code, nil)
	w := httptest.NewRecorder()
	mux.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", w.Code)
	}
	var got struct {
		Code      string `json:"code"`
		Questions int    `json:"questions"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if got.Code != code || got.Questions != 3 {
		t.Fatalf("response = %+v, want code %q and 3 questions", got, code)
	}
}
