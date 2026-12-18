package hub

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/oguzordu/quizle/internal/game"
)

func TestServer_RoomStatusHandler_reportsOpenRoom(t *testing.T) {
	h := NewHub()
	questions := []game.Question{{ID: "q1", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Duration: time.Second}}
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
}

func TestServer_RoomStatusHandler_unknownCodeReturns404(t *testing.T) {
	srv := NewServer(NewHub())
	mux := http.NewServeMux()
	mux.HandleFunc("GET /rooms/{code}", srv.RoomStatusHandler)

	req := httptest.NewRequest(http.MethodGet, "/rooms/ZZZZZZ", nil)
	w := httptest.NewRecorder()
	mux.ServeHTTP(w, req)

	if w.Code != http.StatusNotFound {
		t.Errorf("status = %d, want 404", w.Code)
	}
}
