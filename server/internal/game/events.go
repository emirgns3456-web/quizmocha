package game

import "time"

// PlayerJoined is emitted when a new player is enrolled during the lobby
// phase, so already-connected clients can show a live roster.
type PlayerJoined struct {
	PlayerID PlayerID
	Name     string
	Avatar   string
}

// QuestionStarted is emitted when a new question begins. Index is 1-based
// ("question 4 of 16") so clients can show progress without tracking it
// themselves.
type QuestionStarted struct {
	Question Question
	Deadline time.Time
	Index    int
	Total    int
}

// GameReset is emitted when a finished game is restarted in the same room
// with the same roster (a "play again"). Everyone's score, streak, and
// speed stats are cleared; the room returns to PhaseLobby with a fresh
// question set.
type GameReset struct{}

// AnswerAccepted is emitted in direct response to a player's SubmitAnswer
// call, confirming the answer was recorded. It deliberately carries no
// correctness flag: whether the pick was right stays hidden from every client
// until QuestionRevealed, so nobody can see the answer early.
type AnswerAccepted struct {
	PlayerID PlayerID
}

// QuestionRevealed is emitted when a question's answer window closes, either
// because everyone answered or the deadline passed. PointsAwarded holds only
// the points earned this round (for a "+80" style popup); Scores holds each
// player's running total.
type QuestionRevealed struct {
	CorrectChoice int
	PointsAwarded map[PlayerID]int
	Scores        map[PlayerID]int
	// Explanation is the optional author-written note for the correct answer.
	// It travels only with the reveal so it can never leak before lock-in.
	Explanation string
}

// PlayerStats is the server-computed per-player summary for one finished
// round. Correct + Wrong + Unanswered equals the number of questions played.
type PlayerStats struct {
	Correct       int
	Wrong         int
	Unanswered    int
	LongestStreak int
	AvgResponseMs int
}

// GameFinished is emitted when the last question has been revealed and
// NextQuestion is called with no questions remaining. If HasFastestPlayer is
// true, FastestPlayerID already received FastestPlayerBonus and that bonus
// is reflected in FinalScores.
type GameFinished struct {
	FinalScores      map[PlayerID]int
	HasFastestPlayer bool
	FastestPlayerID  PlayerID
	// Stats holds the authoritative per-player summary of the round.
	Stats map[PlayerID]PlayerStats
}
