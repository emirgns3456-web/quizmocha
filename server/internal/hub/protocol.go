package hub

import (
	"encoding/json"
	"fmt"
	"time"

	"github.com/oguzordu/quizle/internal/game"
)

// ServerMessage is the wire envelope for every message the server sends to a
// client. Payload is deferred decoding so callers can dispatch on Type first.
type ServerMessage struct {
	Type    string          `json:"type"`
	Payload json.RawMessage `json:"payload"`
}

type playerJoinedPayload struct {
	PlayerID game.PlayerID `json:"player_id"`
	Name     string        `json:"name"`
	Avatar   string        `json:"avatar,omitempty"`
}

type questionStartedPayload struct {
	QuestionID string    `json:"question_id"`
	Text       string    `json:"text"`
	Image      string    `json:"image,omitempty"`
	Choices    []string  `json:"choices"`
	Deadline   time.Time `json:"deadline"`
	Index      int       `json:"index"`
	Total      int       `json:"total"`
}

type answerAcceptedPayload struct {
	PlayerID game.PlayerID `json:"player_id"`
}

type questionRevealedPayload struct {
	CorrectChoice int                   `json:"correct_choice"`
	PointsAwarded map[game.PlayerID]int `json:"points_awarded"`
	Scores        map[game.PlayerID]int `json:"scores"`
	Explanation   string                `json:"explanation,omitempty"`
}

type playerStatsPayload struct {
	Correct       int `json:"correct"`
	Wrong         int `json:"wrong"`
	Unanswered    int `json:"unanswered"`
	LongestStreak int `json:"longest_streak"`
	AvgResponseMs int `json:"avg_response_ms"`
}

type gameFinishedPayload struct {
	FinalScores      map[game.PlayerID]int                `json:"final_scores"`
	HasFastestPlayer bool                                 `json:"has_fastest_player"`
	FastestPlayerID  game.PlayerID                        `json:"fastest_player_id,omitempty"`
	Stats            map[game.PlayerID]playerStatsPayload `json:"stats,omitempty"`
}

// joinedPayload is sent once, immediately after a WebSocket connection joins
// a room, so the client learns its assigned identity and reconnect token.
type joinedPayload struct {
	PlayerID game.PlayerID `json:"player_id"`
	Token    string        `json:"token"`
}

func encodeJoined(id game.PlayerID, token string) []byte {
	payloadBytes, _ := json.Marshal(joinedPayload{PlayerID: id, Token: token})
	out, _ := json.Marshal(ServerMessage{Type: "joined", Payload: payloadBytes})
	return out
}

// roomStatePayload resynchronises a client that just (re)connected: without
// it, a dropped WebSocket could leave the browser stuck on the old screen or
// in the lobby while the rest of the room is already mid-question.
type roomStatePayload struct {
	Phase            string                               `json:"phase"`
	Question         *questionStartedPayload              `json:"question,omitempty"`
	CorrectChoice    *int                                 `json:"correct_choice,omitempty"`
	PointsAwarded    map[game.PlayerID]int                `json:"points_awarded"`
	Scores           map[game.PlayerID]int                `json:"scores"`
	Explanation      string                               `json:"explanation,omitempty"`
	HasFastestPlayer bool                                 `json:"has_fastest_player"`
	FastestPlayerID  game.PlayerID                        `json:"fastest_player_id,omitempty"`
	Stats            map[game.PlayerID]playerStatsPayload `json:"stats"`
	AnsweredIDs      []game.PlayerID                      `json:"answered_ids"`
	MyAnswerChoice   *int                                 `json:"my_answer_choice,omitempty"`
}

func encodeRoomState(s game.Snapshot) []byte {
	payload := roomStatePayload{
		Phase:            s.Phase.String(),
		CorrectChoice:    s.CorrectChoice,
		PointsAwarded:    s.PointsAwarded,
		Scores:           s.Scores,
		Explanation:      s.Explanation,
		HasFastestPlayer: s.HasFastestPlayer,
		FastestPlayerID:  s.FastestPlayerID,
		Stats:            make(map[game.PlayerID]playerStatsPayload, len(s.Stats)),
		AnsweredIDs:      s.AnsweredIDs,
		MyAnswerChoice:   s.MyAnswerChoice,
	}
	if payload.PointsAwarded == nil {
		payload.PointsAwarded = map[game.PlayerID]int{}
	}
	if payload.Scores == nil {
		payload.Scores = map[game.PlayerID]int{}
	}
	if payload.AnsweredIDs == nil {
		payload.AnsweredIDs = []game.PlayerID{}
	}
	if s.Question != nil {
		payload.Question = &questionStartedPayload{
			QuestionID: s.Question.ID,
			Text:       s.Question.Text,
			Image:      s.Question.Image,
			Choices:    s.Question.Choices,
			Deadline:   s.Deadline,
			Index:      s.Index,
			Total:      s.Total,
		}
	}
	for id, st := range s.Stats {
		payload.Stats[id] = playerStatsPayload{
			Correct:       st.Correct,
			Wrong:         st.Wrong,
			Unanswered:    st.Unanswered,
			LongestStreak: st.LongestStreak,
			AvgResponseMs: st.AvgResponseMs,
		}
	}
	payloadBytes, err := json.Marshal(payload)
	if err != nil {
		payloadBytes = []byte(`{}`)
	}
	out, err := json.Marshal(ServerMessage{Type: "room_state", Payload: payloadBytes})
	if err != nil {
		return []byte(`{"type":"unknown","payload":{}}`)
	}
	return out
}

// EncodeEvent serializes a game.Event into its wire representation. Unknown
// event types produce a message with an empty payload rather than panicking,
// since a malformed broadcast should never crash the server.
func EncodeEvent(ev game.Event) []byte {
	var msgType string
	var payload any

	switch e := ev.(type) {
	case game.PlayerJoined:
		msgType = "player_joined"
		payload = playerJoinedPayload{PlayerID: e.PlayerID, Name: e.Name, Avatar: e.Avatar}
	case game.QuestionStarted:
		msgType = "question_started"
		payload = questionStartedPayload{
			QuestionID: e.Question.ID,
			Text:       e.Question.Text,
			Image:      e.Question.Image,
			Choices:    e.Question.Choices,
			Deadline:   e.Deadline,
			Index:      e.Index,
			Total:      e.Total,
		}
	case game.AnswerAccepted:
		msgType = "answer_accepted"
		payload = answerAcceptedPayload{
			PlayerID: e.PlayerID,
		}
	case game.QuestionRevealed:
		msgType = "question_revealed"
		payload = questionRevealedPayload{
			CorrectChoice: e.CorrectChoice,
			PointsAwarded: e.PointsAwarded,
			Scores:        e.Scores,
			Explanation:   e.Explanation,
		}
	case game.GameReset:
		msgType = "game_reset"
		payload = struct{}{}
	case game.GameFinished:
		msgType = "game_finished"
		stats := make(map[game.PlayerID]playerStatsPayload, len(e.Stats))
		for id, s := range e.Stats {
			stats[id] = playerStatsPayload{
				Correct:       s.Correct,
				Wrong:         s.Wrong,
				Unanswered:    s.Unanswered,
				LongestStreak: s.LongestStreak,
				AvgResponseMs: s.AvgResponseMs,
			}
		}
		payload = gameFinishedPayload{
			FinalScores:      e.FinalScores,
			HasFastestPlayer: e.HasFastestPlayer,
			FastestPlayerID:  e.FastestPlayerID,
			Stats:            stats,
		}
	default:
		msgType = "unknown"
		payload = struct{}{}
	}

	payloadBytes, err := json.Marshal(payload)
	if err != nil {
		payloadBytes = []byte(`{}`)
	}
	out, err := json.Marshal(ServerMessage{Type: msgType, Payload: payloadBytes})
	if err != nil {
		return []byte(`{"type":"unknown","payload":{}}`)
	}
	return out
}

// ClientCommand is a marker interface for decoded inbound messages.
type ClientCommand interface{}

// SubmitAnswerCommand is sent by a client choosing an answer for the current
// question.
type SubmitAnswerCommand struct {
	Choice int
}

type clientMessageEnvelope struct {
	Type   string `json:"type"`
	Choice int    `json:"choice"`
}

// DecodeClientMessage parses a raw inbound WebSocket frame into a
// ClientCommand. Unknown types are rejected so a typo'd client can't silently
// no-op.
func DecodeClientMessage(raw []byte) (ClientCommand, error) {
	var env clientMessageEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return nil, fmt.Errorf("decode client message: %w", err)
	}

	switch env.Type {
	case "submit_answer":
		return SubmitAnswerCommand{Choice: env.Choice}, nil
	default:
		return nil, fmt.Errorf("unknown client message type %q", env.Type)
	}
}
