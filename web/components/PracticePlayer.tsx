"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { StudioShell } from "./StudioShell";
import { CountdownRing } from "./CountdownRing";
import { Hills } from "./Hills";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  CrossIcon,
  FlameIcon,
  MuteIcon,
  PlayIcon,
  QuestionIcon,
  RefreshIcon,
  StarIcon,
  UsersIcon,
  VolumeIcon,
} from "./icons";
import { useLocale } from "@/lib/i18n";
import {
  QUESTION_SECONDS,
  getQuiz,
  validateQuiz,
  type CustomQuiz,
  type QuizIssue,
} from "@/lib/customQuizzes";
import {
  isSoundMuted,
  playCorrect,
  playFinish,
  playStreak,
  playTick,
  playWrong,
  setSoundMuted,
  vibrate,
} from "@/lib/sound";

const LETTERS = ["A", "B", "C", "D"];
const QUESTION_MS = QUESTION_SECONDS * 1000;

type Stage = "intro" | "question" | "reveal" | "done";

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

function nowMs(): number {
  return Date.now();
}

/** Mirrors the server's per-answer scoring so solo practice feels the same. */
function streakMultiplier(streak: number): number {
  if (streak >= 7) return 1.5;
  if (streak >= 5) return 1.35;
  if (streak >= 3) return 1.2;
  return 1;
}

function pointsFor(correct: boolean, remainingMs: number, streak: number): number {
  if (!correct) return 0;
  const ratio = Math.max(0, Math.min(1, remainingMs / QUESTION_MS));
  const raw = 100 + 50 * ratio;
  return Math.round(raw * streakMultiplier(streak));
}

export function PracticePlayer({ id }: { id: string }) {
  const { t } = useLocale();
  const [loaded, setLoaded] = useState(false);
  const [quiz, setQuiz] = useState<CustomQuiz | null>(null);
  const [stage, setStage] = useState<Stage>("intro");
  const [soundMuted, setSoundMutedState] = useState(false);

  const [index, setIndex] = useState(0);
  const [deadline, setDeadline] = useState<string | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const [correctNow, setCorrectNow] = useState<boolean | null>(null);
  const [gained, setGained] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const deadlineMsRef = useRef(0);
  const streakRef = useRef(0);
  const answeredRef = useRef(false);

  useEffect(() => {
    // localStorage is client-only, so read after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuiz(getQuiz(id));
    setSoundMutedState(isSoundMuted());
    setLoaded(true);
  }, [id]);

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  function toggleSound() {
    const next = !soundMuted;
    setSoundMuted(next);
    setSoundMutedState(next);
    if (!next) playTick();
  }

  function describeIssue(issue: QuizIssue): string {
    switch (issue.type) {
      case "titleRequired":
        return t("editorErrorTitle");
      case "questionsEmpty":
        return t("editorErrorQuestionsEmpty");
      case "tooManyQuestions":
        return fill(t("editorErrorTooMany"), { n: issue.max });
      case "questionText":
        return fill(t("editorErrorQuestionText"), { n: issue.index + 1 });
      case "choice":
        return fill(t("editorErrorChoice"), {
          n: issue.index + 1,
          letter: LETTERS[issue.choice] ?? "A",
        });
      case "image":
        return fill(t("editorErrorImage"), { n: issue.index + 1 });
    }
  }

  function beginQuestion(qIndex: number) {
    answeredRef.current = false;
    deadlineMsRef.current = nowMs() + QUESTION_MS;
    setIndex(qIndex);
    setDeadline(new Date(deadlineMsRef.current).toISOString());
    setChoice(null);
    setCorrectNow(null);
    setGained(0);
    setStage("question");
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => finishQuestion(qIndex, null), QUESTION_MS + 40);
  }

  function finishQuestion(qIndex: number, picked: number | null) {
    if (answeredRef.current) return;
    answeredRef.current = true;
    clearTimeout(timerRef.current);
    const active = quiz;
    if (!active) return;
    const question = active.questions[qIndex];
    if (!question) return;
    const correct = picked !== null && picked === question.correct;
    const remaining = picked === null ? 0 : Math.max(0, deadlineMsRef.current - nowMs());
    const nextStreak = correct ? streakRef.current + 1 : 0;
    const points = pointsFor(correct, remaining, nextStreak);
    streakRef.current = nextStreak;

    setChoice(picked);
    setCorrectNow(correct);
    setGained(points);
    setStreak(nextStreak);
    if (correct) {
      setScore((previous) => previous + points);
      setCorrectCount((previous) => previous + 1);
      playCorrect();
      vibrate(25);
      if (nextStreak >= 3) playStreak();
    } else if (picked !== null) {
      playWrong();
      vibrate(65);
    }
    setStage("reveal");
  }

  function pick(optionIndex: number) {
    if (stage !== "question") return;
    playTick();
    vibrate(8);
    finishQuestion(index, optionIndex);
  }

  function start() {
    streakRef.current = 0;
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    beginQuestion(0);
  }

  function next() {
    if (!quiz) return;
    if (index + 1 >= quiz.questions.length) {
      clearTimeout(timerRef.current);
      setStage("done");
      playFinish();
      vibrate([35, 55, 35]);
      return;
    }
    beginQuestion(index + 1);
  }

  if (!loaded) {
    return (
      <StudioShell narrow>
        <section className="card quiz-empty" aria-busy="true">
          <p className="connecting-text">{t("loading")}</p>
        </section>
      </StudioShell>
    );
  }

  if (!quiz) {
    return (
      <StudioShell narrow>
        <section className="card quiz-empty">
          <span className="quiz-empty-art" aria-hidden="true">
            <span className="quiz-empty-sheet">
              <QuestionIcon size={26} />
            </span>
          </span>
          <h1 className="section-title text-2xl">{t("editorNotFoundTitle")}</h1>
          <p className="mt-2 max-w-md text-sm font-medium leading-relaxed text-ink-2 sm:text-base">
            {t("editorNotFoundText")}
          </p>
          <Link href="/create" className="stock stock-primary mt-5">
            <ArrowLeftIcon size={17} />
            {t("editorBack")}
          </Link>
        </section>
      </StudioShell>
    );
  }

  const issues = validateQuiz(quiz);
  if (issues.length > 0) {
    return (
      <StudioShell narrow>
        <section className="card quiz-empty">
          <span className="quiz-empty-art" aria-hidden="true">
            <span className="quiz-empty-sheet">
              <QuestionIcon size={26} />
            </span>
          </span>
          <h1 className="section-title text-2xl">{t("hostInvalid")}</h1>
          <ul className="editor-issues mt-4 text-left">
            {issues.map((issue, i) => (
              <li key={`${issue.type}-${i}`}>
                <span className="error-badge" aria-hidden="true">
                  <CrossIcon size={12} strokeWidth={3.2} />
                </span>
                <span>{describeIssue(issue)}</span>
              </li>
            ))}
          </ul>
          <Link href={`/create/${quiz.id}`} className="stock stock-primary mt-5">
            <ArrowLeftIcon size={17} />
            {t("hostBackEditor")}
          </Link>
        </section>
      </StudioShell>
    );
  }

  const total = quiz.questions.length;
  const question = stage === "question" || stage === "reveal" ? quiz.questions[index] : null;
  const title = quiz.title.trim() || t("studioUntitled");
  const description = quiz.description.trim();
  const lastQuestion = index + 1 >= total;

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="sun-disc room-sun" />
      </div>
      <Hills />

      <div className="practice-wrap relative z-10">
        <header className="room-top">
          <Link
            href="/create"
            className="stock stock-square"
            aria-label={t("editorBack")}
            title={t("editorBack")}
          >
            <ArrowLeftIcon size={19} />
          </Link>

          <div className="room-meta">
            <span className="practice-meta-mark" aria-hidden="true">
              <QuestionIcon size={15} />
            </span>
            <span className="room-meta-label">{t("practiceEyebrow")}</span>
            <b className="truncate">{title}</b>
          </div>

          <div className="room-top-right">
            <button
              type="button"
              onClick={toggleSound}
              className="stock stock-square sound-btn"
              aria-pressed={soundMuted}
              aria-label={soundMuted ? t("soundOff") : t("soundOn")}
              title={soundMuted ? t("soundOff") : t("soundOn")}
            >
              {soundMuted ? <MuteIcon size={19} /> : <VolumeIcon size={19} />}
            </button>
            {stage !== "intro" && stage !== "done" && (
              <div className="score-pill" title={t("points")}>
                <StarIcon size={15} />
                <span className="tnum">{score}</span>
              </div>
            )}
          </div>
        </header>

        {stage === "intro" && (
          <section className="card practice-intro rise-in">
            <p className="eyebrow">
              <span className="live-dot" aria-hidden="true" />
              {t("practiceEyebrow")}
            </p>
            <h1 className="practice-title">{title}</h1>
            {description && <p className="practice-desc">{description}</p>}

            <ul className="practice-facts" aria-label={t("lobbyFactsLabel")}>
              <li>
                <QuestionIcon size={15} />
                {fill(t("studioQuizCount"), { n: total })}
              </li>
              <li>
                <ClockIcon size={15} />
                {fill(t("practiceMeta"), { n: total })}
              </li>
              <li>
                <StarIcon size={15} />
                {t("factSpeed")}
              </li>
            </ul>

            <p className="practice-scoring">{t("practiceScoring")}</p>
            <p className="practice-time-note">{t("practiceTimeNote")}</p>

            <div className="practice-intro-actions">
              <button
                type="button"
                className="stock stock-primary text-lg"
                onClick={start}
              >
                <PlayIcon size={18} />
                {t("practiceStart")}
              </button>
              <Link href={`/create/${quiz.id}`} className="stock">
                <ArrowLeftIcon size={17} />
                {t("hostBackEditor")}
              </Link>
              <Link href={`/host/${quiz.id}`} className="stock">
                <UsersIcon size={17} />
                {t("studioHostLive")}
              </Link>
            </div>
          </section>
        )}

        {question && (
          <section
            key={`${question.id}-${index}-${stage}`}
            className="flex flex-col gap-4"
            style={{ animation: "rise 0.42s var(--ease-spring) both" }}
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="q-count">
                  {t("question")} <b className="tnum text-ink">{index + 1}</b>{" "}
                  <span className="tnum text-muted">/ {total}</span>
                </span>
                <div className="flex items-center gap-2">
                  {streak >= 2 && (
                    <span
                      className={`streak-chip ${streak >= 3 ? "is-hot" : ""}`}
                      title={fill(t("streakChipLabel"), { n: streak })}
                      aria-label={fill(t("streakChipLabel"), { n: streak })}
                    >
                      <FlameIcon size={15} />
                      <b className="tnum">{streak}</b>
                      {streak >= 3 && (
                        <span className="streak-mult tnum">
                          ×{streakMultiplier(streak)}
                        </span>
                      )}
                    </span>
                  )}
                  {stage === "question" && deadline ? (
                    <CountdownRing deadline={deadline} />
                  ) : (
                    <span
                      className={`practice-verdict-dot ${
                        correctNow ? "is-ok" : "is-bad"
                      }`}
                      aria-hidden="true"
                    >
                      {correctNow ? (
                        <CheckIcon size={20} strokeWidth={3.2} />
                      ) : (
                        <CrossIcon size={18} strokeWidth={3.2} />
                      )}
                    </span>
                  )}
                </div>
              </div>
              <div className="ladder mt-2" aria-hidden="true">
                {Array.from({ length: total }, (_, i) => (
                  <span
                    key={i}
                    className={`ladder-step ${
                      i < index
                        ? "is-done"
                        : i === index
                          ? stage === "question"
                            ? "is-now"
                            : "is-done"
                          : ""
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="card q-card">
              <p className="q-text">{question.text}</p>
              <div className="q-options-enter mt-5 grid gap-3 sm:grid-cols-2 sm:gap-x-4">
                {question.choices.map((label, i) => {
                  const isCorrect = i === question.correct;
                  const isMine = i === choice;
                  let cls = "option";
                  if (stage === "reveal") {
                    cls += isCorrect
                      ? " is-correct"
                      : isMine
                        ? " is-wrong"
                        : " is-dim";
                  }
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => pick(i)}
                      disabled={stage !== "question"}
                      className={cls}
                    >
                      <span className="option-letter">{LETTERS[i]}</span>
                      <span className="min-w-0 flex-1">{label}</span>
                      {stage === "reveal" && (isCorrect || isMine) && (
                        <span className="option-verdict" aria-hidden="true">
                          {isCorrect ? (
                            <CheckIcon size={18} strokeWidth={3} />
                          ) : (
                            <CrossIcon size={16} strokeWidth={3} />
                          )}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {stage === "question" ? (
              <p className="answer-hint">{t("practiceChooseHint")}</p>
            ) : (
              <>
                <div
                  role="status"
                  className={`feedback-pill ${correctNow ? "is-ok" : "is-bad"}`}
                >
                  {correctNow ? (
                    <>
                      <CheckIcon size={16} strokeWidth={3} />
                      <span>{t("practiceCorrect")}</span>
                    </>
                  ) : (
                    <>
                      <CrossIcon size={15} strokeWidth={3} />
                      <span>
                        {choice === null ? t("practiceTimeout") : t("practiceWrong")}
                      </span>
                    </>
                  )}
                  {gained > 0 && (
                    <span className="verdict-points tnum" aria-label={t("pointsGained")}>
                      +{gained}
                    </span>
                  )}
                </div>

                {correctNow && streak >= 2 && (
                  <div className="streak-callout" role="status">
                    <span className="streak-callout-main">
                      <FlameIcon size={17} />
                      {fill(t("streakTitle"), { n: streak })}
                    </span>
                    {streak >= 3 && (
                      <span className="streak-next">
                        {fill(t("streakNextBonus"), {
                          mult: streakMultiplier(streak),
                        })}
                      </span>
                    )}
                  </div>
                )}

                {question.explanation?.trim() && (
                  <div className="explanation-note">
                    <b>{t("editorExplanationLabel")}</b>
                    <p>{question.explanation.trim()}</p>
                  </div>
                )}

                <button
                  type="button"
                  className="stock stock-primary w-full text-lg"
                  onClick={next}
                >
                  {lastQuestion ? t("practiceSeeResult") : t("practiceNext")}
                  <ArrowRightIcon size={18} />
                </button>
              </>
            )}
          </section>
        )}

        {stage === "done" && (
          <section className="card practice-done rise-in">
            <p className="eyebrow justify-center">
              <StarIcon size={15} />
              {t("practiceDoneTitle")}
            </p>
            <h1 className="practice-done-title">{title}</h1>

            <div className="practice-score-hero">
              <span>{t("practiceYourScore")}</span>
              <b className="tnum">{score}</b>
            </div>

            <dl className="finish-stats practice-done-stats">
              <div className="finish-stat tone-accent">
                <dt>
                  <CheckIcon size={14} strokeWidth={3.2} />
                  {t("practiceCorrectCount")}
                </dt>
                <dd className="tnum">
                  {correctCount}
                  <span>/{total}</span>
                </dd>
              </div>
              <div className="finish-stat">
                <dt>
                  <CrossIcon size={14} strokeWidth={3.2} />
                  {t("practiceWrongCount")}
                </dt>
                <dd className="tnum">{total - correctCount}</dd>
              </div>
            </dl>

            <div className="practice-done-actions">
              <button type="button" className="stock stock-primary" onClick={start}>
                <RefreshIcon size={17} />
                {t("practiceRetry")}
              </button>
              <Link href={`/host/${quiz.id}`} className="stock">
                <UsersIcon size={17} />
                {t("studioHostLive")}
              </Link>
              <Link href="/create" className="stock">
                <ArrowLeftIcon size={17} />
                {t("editorBack")}
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
