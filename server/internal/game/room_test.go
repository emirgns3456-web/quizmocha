package game

import (
	"testing"
	"time"
)

func twoPlayerQuiz() (players []Player, questions []Question) {
	players = []Player{
		{ID: "alice", Name: "Alice"},
		{ID: "bob", Name: "Bob"},
	}
	questions = []Question{
		{ID: "q1", Choices: []string{"a", "b", "c", "d"}, Correct: 1, Duration: 10 * time.Second},
		{ID: "q2", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Duration: 10 * time.Second},
	}
	return
}

func TestRoom_Start_beginsFirstQuestion(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)

	events := r.Start(now)

	if r.Phase() != PhaseQuestion {
		t.Fatalf("Phase() = %v, want PhaseQuestion", r.Phase())
	}
	qs := findEvent[QuestionStarted](t, events)
	if qs.Question.ID != "q1" {
		t.Errorf("started question = %q, want q1", qs.Question.ID)
	}
	if qs.Index != 1 || qs.Total != 2 {
		t.Errorf("Index/Total = %d/%d, want 1/2", qs.Index, qs.Total)
	}
	wantDeadline := now.Add(10 * time.Second)
	if !qs.Deadline.Equal(wantDeadline) {
		t.Errorf("deadline = %v, want %v", qs.Deadline, wantDeadline)
	}
}

func TestRoom_SubmitAnswer_recordsAnswerWithoutRevealingCorrectness(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)

	events := r.SubmitAnswer("alice", 1, now)

	aa := findEvent[AnswerAccepted](t, events)
	if aa.PlayerID != "alice" {
		t.Errorf("PlayerID = %q, want alice", aa.PlayerID)
	}
	if len(events) != 1 {
		t.Errorf("events = %d, want only AnswerAccepted while others are still answering", len(events))
	}
	// Points depend on the final answer order, so nothing is awarded yet.
	if r.players["alice"].Score != 0 {
		t.Errorf("player score = %d, want 0 before reveal", r.players["alice"].Score)
	}
}

func TestRoom_SubmitAnswer_incorrectResetsStreakImmediately(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.players["alice"].Streak = 4

	events := r.SubmitAnswer("alice", 2, now)

	aa := findEvent[AnswerAccepted](t, events)
	if aa.PlayerID != "alice" {
		t.Errorf("PlayerID = %q, want alice", aa.PlayerID)
	}
	if r.players["alice"].Streak != 0 {
		t.Errorf("streak = %d, want 0 after wrong answer", r.players["alice"].Streak)
	}
}

func TestRoom_Reveal_instantCorrectAnswerGetsBaseplusMaxSpeedBonus(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.SubmitAnswer("alice", 1, now) // answered the instant the question opened

	events := r.SubmitAnswer("bob", 2, now) // wrong, and last player -> triggers reveal

	qr := findEvent[QuestionRevealed](t, events)
	if qr.PointsAwarded["alice"] != 150 {
		t.Errorf("alice PointsAwarded = %d, want 150 (100 base + full 50 speed bonus)", qr.PointsAwarded["alice"])
	}
	if _, wrongPlayerScored := qr.PointsAwarded["bob"]; wrongPlayerScored {
		t.Errorf("bob should not appear in PointsAwarded, got %d", qr.PointsAwarded["bob"])
	}
}

func TestRoom_Reveal_slowerCorrectAnswerStillGetsTheBaseGuarantee(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.SubmitAnswer("alice", 1, now) // instant -> full bonus

	// Question duration is 10s; answering at the 5s mark leaves half the
	// window, so bob should earn half the speed bonus on top of the base.
	events := r.SubmitAnswer("bob", 1, now.Add(5*time.Second))

	qr := findEvent[QuestionRevealed](t, events)
	if qr.PointsAwarded["alice"] != 150 {
		t.Errorf("alice PointsAwarded = %d, want 150", qr.PointsAwarded["alice"])
	}
	if qr.PointsAwarded["bob"] != 125 {
		t.Errorf("bob PointsAwarded = %d, want 125 (100 base + half the speed bonus)", qr.PointsAwarded["bob"])
	}
}

func TestRoom_GameFinished_awardsFastestPlayerBonusToBestAverageResponder(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.SubmitAnswer("alice", 1, now.Add(1*time.Second)) // correct, answered quickly
	r.SubmitAnswer("bob", 1, now.Add(9*time.Second))   // correct, answered slowly
	r.NextQuestion(now.Add(10 * time.Second))

	events := r.SubmitAnswer("alice", 0, now.Add(11*time.Second)) // correct again, quickly
	events = append(events, r.SubmitAnswer("bob", 0, now.Add(19*time.Second))...)
	events = append(events, r.NextQuestion(now.Add(20*time.Second))...)

	gf := findEvent[GameFinished](t, events)
	if !gf.HasFastestPlayer || gf.FastestPlayerID != "alice" {
		t.Fatalf("FastestPlayerID = %q (has=%v), want alice", gf.FastestPlayerID, gf.HasFastestPlayer)
	}
	// alice: two answers at the 90%-of-window mark (145 each) + FastestPlayerBonus.
	// bob: two answers at the 10%-of-window mark (105 each), no bonus.
	if gf.FinalScores["alice"] != 145+145+FastestPlayerBonus {
		t.Errorf("alice final score = %d, want %d", gf.FinalScores["alice"], 145+145+FastestPlayerBonus)
	}
	if gf.FinalScores["bob"] != 105+105 {
		t.Errorf("bob final score = %d, want %d (no bonus, slower on average)", gf.FinalScores["bob"], 105+105)
	}
}

func TestRoom_GameFinished_noFastestBonusIfNobodyAnsweredCorrectly(t *testing.T) {
	players, questions := twoPlayerQuiz()
	questions = questions[:1]
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.SubmitAnswer("alice", 3, now) // wrong
	r.SubmitAnswer("bob", 3, now)   // wrong

	events := r.NextQuestion(now.Add(1 * time.Second))

	gf := findEvent[GameFinished](t, events)
	if gf.HasFastestPlayer {
		t.Errorf("HasFastestPlayer = true, want false when nobody answered correctly")
	}
}

func TestRoom_AllPlayersAnswered_advancesToRevealEarly(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)

	r.SubmitAnswer("alice", 1, now)
	if r.Phase() != PhaseQuestion {
		t.Fatalf("Phase() = %v after 1/2 answers, want still PhaseQuestion", r.Phase())
	}

	events := r.SubmitAnswer("bob", 0, now.Add(time.Second))

	if r.Phase() != PhaseReveal {
		t.Fatalf("Phase() = %v after 2/2 answers, want PhaseReveal", r.Phase())
	}
	findEvent[QuestionRevealed](t, events)
}

func TestRoom_Tick_timeoutAdvancesToRevealWithUnansweredScoringZero(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.SubmitAnswer("alice", 1, now)

	events := r.Tick(now.Add(10 * time.Second))

	if r.Phase() != PhaseReveal {
		t.Fatalf("Phase() = %v after timeout, want PhaseReveal", r.Phase())
	}
	findEvent[QuestionRevealed](t, events)
	if r.players["bob"].Score != 0 {
		t.Errorf("bob score = %d, want 0 (never answered)", r.players["bob"].Score)
	}
}

func TestRoom_Tick_beforeDeadlineDoesNothing(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)

	events := r.Tick(now.Add(time.Second))

	if r.Phase() != PhaseQuestion {
		t.Fatalf("Phase() = %v, want still PhaseQuestion", r.Phase())
	}
	if len(events) != 0 {
		t.Errorf("events = %v, want none", events)
	}
}

func TestRoom_NextQuestion_advancesToSecondQuestion(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.SubmitAnswer("alice", 1, now)
	r.SubmitAnswer("bob", 1, now)

	events := r.NextQuestion(now.Add(3 * time.Second))

	if r.Phase() != PhaseQuestion {
		t.Fatalf("Phase() = %v, want PhaseQuestion", r.Phase())
	}
	qs := findEvent[QuestionStarted](t, events)
	if qs.Question.ID != "q2" {
		t.Errorf("started question = %q, want q2", qs.Question.ID)
	}
}

func TestRoom_NextQuestion_afterLastQuestionFinishesGame(t *testing.T) {
	players, questions := twoPlayerQuiz()
	questions = questions[:1] // single-question game
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.SubmitAnswer("alice", 1, now)
	r.SubmitAnswer("bob", 1, now)

	events := r.NextQuestion(now.Add(3 * time.Second))

	if r.Phase() != PhaseFinished {
		t.Fatalf("Phase() = %v, want PhaseFinished", r.Phase())
	}
	// Both answered at the exact same instant, so it's a genuine tie; the
	// fastest-player bonus tiebreak falls to whichever PlayerID sorts first.
	gf := findEvent[GameFinished](t, events)
	if gf.FinalScores["alice"] != 150+FastestPlayerBonus {
		t.Errorf("alice final score = %d, want %d (instant answer, wins the tiebreak)", gf.FinalScores["alice"], 150+FastestPlayerBonus)
	}
}

func TestRoom_StreakBuildsAcrossQuestions(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.SubmitAnswer("alice", 1, now) // correct -> streak 1
	r.SubmitAnswer("bob", 1, now)
	r.NextQuestion(now.Add(3 * time.Second))

	r.SubmitAnswer("alice", 0, now.Add(3*time.Second)) // correct again -> streak 2

	if r.players["alice"].Streak != 2 {
		t.Errorf("alice streak = %d, want 2", r.players["alice"].Streak)
	}
}

func TestRoom_AddPlayer_succeedsDuringLobby(t *testing.T) {
	_, questions := twoPlayerQuiz()
	r := NewRoom(nil, questions)

	events, err := r.AddPlayer("alice", "Alice", "🦊|#FF5733")

	if err != nil {
		t.Fatalf("AddPlayer: %v", err)
	}
	if _, ok := r.players["alice"]; !ok {
		t.Fatalf("player alice not present after AddPlayer")
	}
	if r.players["alice"].Avatar != "🦊|#FF5733" {
		t.Errorf("player avatar = %q, want 🦊|#FF5733", r.players["alice"].Avatar)
	}
	pj := findEvent[PlayerJoined](t, events)
	if pj.PlayerID != "alice" || pj.Name != "Alice" || pj.Avatar != "🦊|#FF5733" {
		t.Errorf("PlayerJoined = %+v, want alice/Alice/🦊|#FF5733", pj)
	}
}

func TestRoom_Players_returnsCurrentRoster(t *testing.T) {
	_, questions := twoPlayerQuiz()
	r := NewRoom(nil, questions)
	r.AddPlayer("alice", "Alice", "")
	r.AddPlayer("bob", "Bob", "")

	roster := r.Players()

	if len(roster) != 2 {
		t.Fatalf("len(roster) = %d, want 2", len(roster))
	}
	names := map[PlayerID]string{}
	for _, p := range roster {
		names[p.ID] = p.Name
	}
	if names["alice"] != "Alice" || names["bob"] != "Bob" {
		t.Errorf("roster = %+v, want alice/Alice and bob/Bob", roster)
	}
}

func TestRoom_AddPlayer_rejectedOnceGameStarted(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	r.Start(time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC))

	_, err := r.AddPlayer("carol", "Carol", "")

	if err == nil {
		t.Fatal("expected error adding player after game started, got nil")
	}
}

func TestRoom_Reset_clearsScoresAndReturnsToLobby(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.SubmitAnswer("alice", 1, now)
	r.SubmitAnswer("bob", 2, now)
	if r.players["alice"].Score == 0 {
		t.Fatalf("test setup: alice should have scored before reset")
	}

	newQuestions := []Question{{ID: "q9", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Duration: 5 * time.Second}}
	events := r.Reset(newQuestions)

	if r.Phase() != PhaseLobby {
		t.Fatalf("Phase() = %v, want PhaseLobby", r.Phase())
	}
	findEvent[GameReset](t, events)
	if r.players["alice"].Score != 0 || r.players["alice"].Streak != 0 {
		t.Errorf("alice = %+v, want Score/Streak reset to 0", r.players["alice"])
	}
	if r.players["bob"].Score != 0 {
		t.Errorf("bob score = %d, want 0", r.players["bob"].Score)
	}

	// The new question set actually takes effect.
	startEvents := r.Start(now)
	qs := findEvent[QuestionStarted](t, startEvents)
	if qs.Question.ID != "q9" {
		t.Errorf("started question = %q, want q9 (the reset question set)", qs.Question.ID)
	}
}

func TestRoom_Reset_keepsRoster(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)

	r.Reset(questions)

	if len(r.Players()) != 2 {
		t.Errorf("len(Players()) = %d, want 2 (roster preserved across reset)", len(r.Players()))
	}
}

func TestRoom_SubmitAnswer_rejectsExpiredAndOutOfRange(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)

	// After the deadline the answer must be dropped, even before Tick fires.
	if events := r.SubmitAnswer("alice", 1, now.Add(10*time.Second)); len(events) != 0 {
		t.Fatalf("expired answer produced events: %v", events)
	}
	if len(r.answers) != 0 {
		t.Fatalf("expired answer was recorded: %v", r.answers)
	}
	// Out-of-range choice is dropped too.
	if events := r.SubmitAnswer("alice", 9, now.Add(time.Second)); len(events) != 0 {
		t.Fatalf("out-of-range answer produced events: %v", events)
	}
	// Unknown player is ignored rather than panicking.
	if events := r.SubmitAnswer("ghost", 1, now.Add(time.Second)); len(events) != 0 {
		t.Fatalf("unknown player produced events: %v", events)
	}
}

func TestRoom_GameFinished_reportsAuthoritativePerPlayerStats(t *testing.T) {
	players, questions := twoPlayerQuiz()
	questions[0].Explanation = "Because one."
	players = append(players, Player{ID: "carol", Name: "Carol"})
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)

	// Q1 (10s): alice right at +2s, bob wrong at +4s, carol never answers.
	r.SubmitAnswer("alice", 1, now.Add(2*time.Second))
	r.SubmitAnswer("bob", 2, now.Add(4*time.Second))
	reveal := r.Tick(now.Add(10 * time.Second))
	qr := findEvent[QuestionRevealed](t, reveal)
	if qr.Explanation != "Because one." {
		t.Errorf("reveal explanation = %q, want %q", qr.Explanation, "Because one.")
	}
	r.NextQuestion(now.Add(11 * time.Second))

	// Q2 (10s): alice answers quickly and is right, bob answers slow and
	// right, carol again answers nothing.
	r.SubmitAnswer("alice", 0, now.Add(12*time.Second))
	r.SubmitAnswer("bob", 0, now.Add(20*time.Second))
	r.NextQuestion(now.Add(21 * time.Second))
	// Carol never answers, so the deadline ends Q2; NextQuestion finishes.
	r.Tick(now.Add(21 * time.Second))
	finished := r.NextQuestion(now.Add(22 * time.Second))
	gf := findEvent[GameFinished](t, finished)

	alice := gf.Stats["alice"]
	if alice.Correct != 2 || alice.Wrong != 0 || alice.Unanswered != 0 {
		t.Errorf("alice stats = %+v, want 2 correct / 0 wrong / 0 unanswered", alice)
	}
	if alice.LongestStreak != 2 {
		t.Errorf("alice longest streak = %d, want 2", alice.LongestStreak)
	}
	// Responses at 2s and 1s -> average 1500ms.
	if alice.AvgResponseMs != 1500 {
		t.Errorf("alice avg response = %dms, want 1500ms", alice.AvgResponseMs)
	}

	bob := gf.Stats["bob"]
	if bob.Correct != 1 || bob.Wrong != 1 || bob.Unanswered != 0 {
		t.Errorf("bob stats = %+v, want 1 correct / 1 wrong / 0 unanswered", bob)
	}
	if bob.LongestStreak != 1 {
		t.Errorf("bob longest streak = %d, want 1", bob.LongestStreak)
	}

	carol := gf.Stats["carol"]
	if carol.Correct != 0 || carol.Wrong != 0 || carol.Unanswered != 2 {
		t.Errorf("carol stats = %+v, want 0 correct / 0 wrong / 2 unanswered", carol)
	}
	if carol.AvgResponseMs != 0 || carol.LongestStreak != 0 {
		t.Errorf("carol avg/streak = %d/%d, want 0/0", carol.AvgResponseMs, carol.LongestStreak)
	}
}

func TestRoom_SnapshotFor_questionPhaseNeverLeaksCorrectAnswer(t *testing.T) {
	players, questions := twoPlayerQuiz()
	questions[0].Explanation = "Because it is."
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.SubmitAnswer("alice", 1, now.Add(time.Second))

	snap := r.SnapshotFor("alice")
	if snap.Phase != PhaseQuestion {
		t.Fatalf("Phase = %v, want PhaseQuestion", snap.Phase)
	}
	if snap.Question == nil || snap.Question.ID != "q1" {
		t.Fatalf("Question = %+v, want q1", snap.Question)
	}
	if snap.Index != 1 || snap.Total != 2 {
		t.Errorf("Index/Total = %d/%d, want 1/2", snap.Index, snap.Total)
	}
	if snap.CorrectChoice != nil {
		t.Errorf("CorrectChoice = %d, want nil before reveal", *snap.CorrectChoice)
	}
	if snap.Explanation != "" {
		t.Errorf("Explanation = %q, want empty before reveal", snap.Explanation)
	}
	if snap.MyAnswerChoice == nil || *snap.MyAnswerChoice != 1 {
		t.Errorf("MyAnswerChoice = %v, want 1", snap.MyAnswerChoice)
	}
	if len(snap.AnsweredIDs) != 1 || snap.AnsweredIDs[0] != "alice" {
		t.Errorf("AnsweredIDs = %v, want [alice]", snap.AnsweredIDs)
	}
	if !snap.Deadline.Equal(now.Add(10 * time.Second)) {
		t.Errorf("Deadline = %v, want %v", snap.Deadline, now.Add(10*time.Second))
	}

	bobSnap := r.SnapshotFor("bob")
	if bobSnap.MyAnswerChoice != nil {
		t.Errorf("bob MyAnswerChoice = %d, want nil", *bobSnap.MyAnswerChoice)
	}
}

func TestRoom_SnapshotFor_revealIncludesPublicAnswerAndScores(t *testing.T) {
	players, questions := twoPlayerQuiz()
	questions[0].Explanation = "Because it is."
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.SubmitAnswer("alice", 1, now.Add(time.Second))
	r.SubmitAnswer("bob", 2, now.Add(2*time.Second))

	snap := r.SnapshotFor("alice")
	if snap.Phase != PhaseReveal {
		t.Fatalf("Phase = %v, want PhaseReveal", snap.Phase)
	}
	if snap.CorrectChoice == nil || *snap.CorrectChoice != 1 {
		t.Errorf("CorrectChoice = %v, want 1", snap.CorrectChoice)
	}
	if snap.PointsAwarded["alice"] <= 0 {
		t.Errorf("alice PointsAwarded = %d, want > 0", snap.PointsAwarded["alice"])
	}
	if snap.Scores["alice"] <= 0 {
		t.Errorf("alice Score = %d, want > 0", snap.Scores["alice"])
	}
	if snap.Explanation != "Because it is." {
		t.Errorf("Explanation = %q, want %q", snap.Explanation, "Because it is.")
	}
	if snap.MyAnswerChoice == nil || *snap.MyAnswerChoice != 1 {
		t.Errorf("MyAnswerChoice = %v, want 1", snap.MyAnswerChoice)
	}
}

func TestRoom_SnapshotFor_finishedIncludesStatsAndVerdict(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.SubmitAnswer("alice", 1, now.Add(time.Second))
	r.SubmitAnswer("bob", 2, now.Add(2*time.Second))
	r.NextQuestion(now.Add(3 * time.Second))
	r.SubmitAnswer("alice", 0, now.Add(4*time.Second))
	r.SubmitAnswer("bob", 0, now.Add(5*time.Second))
	r.NextQuestion(now.Add(6 * time.Second))

	snap := r.SnapshotFor("alice")
	if snap.Phase != PhaseFinished {
		t.Fatalf("Phase = %v, want PhaseFinished", snap.Phase)
	}
	if snap.Stats["alice"].Correct != 2 {
		t.Errorf("alice Correct = %d, want 2", snap.Stats["alice"].Correct)
	}
	if snap.Scores["alice"] <= 0 {
		t.Errorf("alice final score = %d, want > 0", snap.Scores["alice"])
	}
	if snap.CorrectChoice == nil || *snap.CorrectChoice != 0 {
		t.Errorf("CorrectChoice = %v, want 0", snap.CorrectChoice)
	}
	if snap.MyAnswerChoice == nil || *snap.MyAnswerChoice != 0 {
		t.Errorf("MyAnswerChoice = %v, want 0", snap.MyAnswerChoice)
	}
}

func TestRoom_SnapshotFor_afterResetIsEmptyLobby(t *testing.T) {
	players, questions := twoPlayerQuiz()
	r := NewRoom(players, questions)
	now := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	r.Start(now)
	r.SubmitAnswer("alice", 1, now.Add(time.Second))
	r.SubmitAnswer("bob", 2, now.Add(2*time.Second))
	r.NextQuestion(now.Add(3 * time.Second))
	r.SubmitAnswer("alice", 0, now.Add(4*time.Second))
	r.SubmitAnswer("bob", 0, now.Add(5*time.Second))
	r.NextQuestion(now.Add(6 * time.Second))

	r.Reset([]Question{{ID: "q9", Choices: []string{"a", "b", "c", "d"}, Correct: 0, Duration: 5 * time.Second}})

	snap := r.SnapshotFor("alice")
	if snap.Phase != PhaseLobby {
		t.Fatalf("Phase = %v, want PhaseLobby", snap.Phase)
	}
	if snap.Question != nil {
		t.Errorf("Question = %+v, want nil in lobby snapshot", snap.Question)
	}
	if len(snap.Scores) != 0 || len(snap.PointsAwarded) != 0 || len(snap.AnsweredIDs) != 0 || len(snap.Stats) != 0 {
		t.Errorf("lobby snapshot should be empty, got %+v", snap)
	}
	if snap.CorrectChoice != nil || snap.MyAnswerChoice != nil {
		t.Errorf("lobby snapshot leaked answer state: correct=%v mine=%v", snap.CorrectChoice, snap.MyAnswerChoice)
	}
}

func TestRoom_Start_emptyQuestionSetStaysInLobby(t *testing.T) {
	players, _ := twoPlayerQuiz()
	r := NewRoom(players, nil)

	if events := r.Start(time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)); len(events) != 0 {
		t.Errorf("events = %v, want none", events)
	}
	if r.Phase() != PhaseLobby {
		t.Errorf("Phase = %v, want PhaseLobby", r.Phase())
	}
}

// findEvent returns the first event of type T in events, failing the test if none found.
func findEvent[T any](t *testing.T, events []Event) T {
	t.Helper()
	for _, e := range events {
		if v, ok := e.(T); ok {
			return v
		}
	}
	var zero T
	t.Fatalf("no event of type %T found in %#v", zero, events)
	return zero
}
