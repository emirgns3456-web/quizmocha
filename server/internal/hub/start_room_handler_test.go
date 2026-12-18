package hub

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/oguzordu/quizle/internal/game"
)

const testHostToken = "host-secret"

func startRequest(code, hostToken string) *http.Request {
	req := httptest.NewRequest(http.MethodPost, "/rooms/"+code+"/start", nil)
	if hostToken != "" {
		req.Header.Set(hostTokenHeader, hostToken)
	}
	return req
}

func TestServer_StartRoomHandler_startsTheGame(t *testing.T) {
	h := NewHub()
	questions := []game.Question{{ID: "q1", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Duration: time.Second}}
	code, actor := h.CreateRoom(questions, time.Second)
	t.Cleanup(actor.Stop)
	actor.SetHostToken(testHostToken)

	srv := NewServer(h)
	mux := http.NewServeMux()
	mux.HandleFunc("POST /rooms/{code}/start", srv.StartRoomHandler)

	req := startRequest(code, testHostToken)
	w := httptest.NewRecorder()
	mux.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", w.Code)
	}
	if actor.room.Phase() != game.PhaseQuestion {
		t.Errorf("Phase() = %v, want PhaseQuestion", actor.room.Phase())
	}
}

func TestServer_StartRoomHandler_rejectsNonHost(t *testing.T) {
	h := NewHub()
	questions := []game.Question{{ID: "q1", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Duration: time.Second}}
	code, actor := h.CreateRoom(questions, time.Second)
	t.Cleanup(actor.Stop)
	actor.SetHostToken(testHostToken)

	srv := NewServer(h)
	mux := http.NewServeMux()
	mux.HandleFunc("POST /rooms/{code}/start", srv.StartRoomHandler)

	for name, token := range map[string]string{"missing": "", "wrong": "not-the-host"} {
		req := startRequest(code, token)
		w := httptest.NewRecorder()
		mux.ServeHTTP(w, req)
		if w.Code != http.StatusForbidden {
			t.Errorf("%s token: status = %d, want 403", name, w.Code)
		}
		if actor.room.Phase() != game.PhaseLobby {
			t.Errorf("%s token: Phase() = %v, want PhaseLobby", name, actor.room.Phase())
		}
	}
}

func TestServer_RematchRoomHandler_resetsRoomToLobby(t *testing.T) {
	h := NewHub()
	questions := []game.Question{{ID: "q1", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Duration: time.Second}}
	code, actor := h.CreateRoom(questions, time.Second)
	t.Cleanup(actor.Stop)
	actor.SetHostToken(testHostToken)
	actor.AddPlayer("alice", "Alice", "")
	actor.Start()
	actor.SubmitAnswer("alice", 0)

	srv := NewServer(h)
	srv.SetQuestionPool(questions, 0, time.Second)
	mux := http.NewServeMux()
	mux.HandleFunc("POST /rooms/{code}/rematch", srv.RematchRoomHandler)

	req := httptest.NewRequest(http.MethodPost, "/rooms/"+code+"/rematch", nil)
	req.Header.Set(hostTokenHeader, testHostToken)
	w := httptest.NewRecorder()
	mux.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", w.Code)
	}
	if actor.room.Phase() != game.PhaseLobby {
		t.Errorf("Phase() = %v, want PhaseLobby", actor.room.Phase())
	}
	for _, p := range actor.room.Players() {
		if p.ID == "alice" && p.Score != 0 {
			t.Errorf("alice score = %d, want 0 after rematch reset", p.Score)
		}
	}
}

func TestServer_RematchRoomHandler_rejectsNonHost(t *testing.T) {
	h := NewHub()
	questions := []game.Question{{ID: "q1", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Duration: time.Second}}
	code, actor := h.CreateRoom(questions, time.Second)
	t.Cleanup(actor.Stop)
	actor.SetHostToken(testHostToken)
	actor.AddPlayer("alice", "Alice", "")
	actor.Start()
	actor.SubmitAnswer("alice", 0) // sole player, so the round is revealed

	srv := NewServer(h)
	srv.SetQuestionPool(questions, 0, time.Second)
	mux := http.NewServeMux()
	mux.HandleFunc("POST /rooms/{code}/rematch", srv.RematchRoomHandler)

	req := httptest.NewRequest(http.MethodPost, "/rooms/"+code+"/rematch", nil)
	w := httptest.NewRecorder()
	mux.ServeHTTP(w, req)

	if w.Code != http.StatusForbidden {
		t.Errorf("status = %d, want 403", w.Code)
	}
	if actor.room.Phase() != game.PhaseReveal {
		t.Errorf("Phase() = %v, want PhaseReveal (room must not reset)", actor.room.Phase())
	}
}

func TestServer_StartRoomHandler_unknownCodeReturns404(t *testing.T) {
	h := NewHub()
	srv := NewServer(h)
	mux := http.NewServeMux()
	mux.HandleFunc("POST /rooms/{code}/start", srv.StartRoomHandler)

	req := httptest.NewRequest(http.MethodPost, "/rooms/ZZZZZZ/start", nil)
	w := httptest.NewRecorder()
	mux.ServeHTTP(w, req)

	if w.Code != http.StatusNotFound {
		t.Errorf("status = %d, want 404", w.Code)
	}
}
