package hub

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math/rand"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/oguzordu/quizle/internal/game"
)

const (
	maxCustomQuestions   = 30
	maxCustomQuestionLen = 280
	maxCustomChoiceLen   = 120
	maxCustomExplLen     = 280
	maxCustomChoices     = 4
	maxCustomRoomBytes   = 128 << 10
	customQuestionTime   = 15 * time.Second
)

type customRoomRequest struct {
	Questions []customQuestionInput `json:"questions"`
}

type customQuestionInput struct {
	Text        string   `json:"text"`
	Choices     []string `json:"choices"`
	Correct     int      `json:"correct"`
	Explanation string   `json:"explanation,omitempty"`
	Image       string   `json:"image,omitempty"`
}

// validCustomImage accepts only bundled flag hints and clean https URLs, the
// same rule the Studio applies before sending a custom quiz to a live room.
func validCustomImage(raw string) (string, bool) {
	value := strings.TrimSpace(raw)
	if value == "" {
		return "", true
	}
	if len(value) > 500 {
		return "", false
	}
	if len(value) == 7 && strings.HasPrefix(value, "flag:") {
		for _, r := range value[5:] {
			if r < 'A' || r > 'Z' {
				return "", false
			}
		}
		return value, true
	}
	if strings.HasPrefix(strings.ToLower(value), "https://") && !strings.ContainsAny(value, " \t\r\n<>\"'`") {
		return value, true
	}
	return "", false
}

// decodeCustomQuestions reads an optional custom-quiz body from a room
// creation request. The bool result reports whether the request carried a
// custom quiz at all; an empty body falls back to the server's question pool.
func decodeCustomQuestions(w http.ResponseWriter, r *http.Request) ([]game.Question, bool, error) {
	if r.Body == nil {
		return nil, false, nil
	}
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxCustomRoomBytes))
	var req customRoomRequest
	if err := decoder.Decode(&req); err != nil {
		if errors.Is(err, io.EOF) {
			return nil, false, nil
		}
		return nil, false, fmt.Errorf("invalid custom quiz payload")
	}
	if len(req.Questions) == 0 {
		return nil, false, fmt.Errorf("custom quiz needs at least one question")
	}
	if len(req.Questions) > maxCustomQuestions {
		return nil, false, fmt.Errorf("custom quiz supports at most %d questions", maxCustomQuestions)
	}

	out := make([]game.Question, 0, len(req.Questions))
	for i, item := range req.Questions {
		text := strings.TrimSpace(item.Text)
		if text == "" {
			return nil, false, fmt.Errorf("question %d: text is required", i+1)
		}
		if utf8.RuneCountInString(text) > maxCustomQuestionLen {
			return nil, false, fmt.Errorf("question %d: text is too long", i+1)
		}
		if len(item.Choices) != maxCustomChoices {
			return nil, false, fmt.Errorf("question %d: exactly %d choices are required", i+1, maxCustomChoices)
		}
		choices := make([]string, maxCustomChoices)
		for c, raw := range item.Choices {
			choice := strings.TrimSpace(raw)
			if choice == "" {
				return nil, false, fmt.Errorf("question %d: choice %d is empty", i+1, c+1)
			}
			if utf8.RuneCountInString(choice) > maxCustomChoiceLen {
				return nil, false, fmt.Errorf("question %d: choice %d is too long", i+1, c+1)
			}
			choices[c] = choice
		}
		if item.Correct < 0 || item.Correct >= maxCustomChoices {
			return nil, false, fmt.Errorf("question %d: correct choice is out of range", i+1)
		}
		explanation := strings.TrimSpace(item.Explanation)
		if utf8.RuneCountInString(explanation) > maxCustomExplLen {
			return nil, false, fmt.Errorf("question %d: explanation is too long", i+1)
		}
		image, ok := validCustomImage(item.Image)
		if !ok {
			return nil, false, fmt.Errorf("question %d: image must be a flag:XX hint or an https URL", i+1)
		}
		out = append(out, game.Question{
			ID:          fmt.Sprintf("custom-%d", i+1),
			Category:    "custom",
			Text:        text,
			Image:       image,
			Choices:     choices,
			Correct:     item.Correct,
			Explanation: explanation,
			Duration:    customQuestionTime,
		})
	}
	return out, true, nil
}

// shuffleQuestions returns a shuffled copy so a custom-quiz rematch uses the
// same questions in a fresh order without mutating the stored source.
func shuffleQuestions(questions []game.Question) []game.Question {
	out := make([]game.Question, len(questions))
	copy(out, questions)
	rand.Shuffle(len(out), func(i, j int) { out[i], out[j] = out[j], out[i] })
	return out
}
