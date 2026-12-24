"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useLocale } from "@/lib/i18n";
import { config } from "@/lib/config";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cloudRowToQuiz, incrementCloudPlay } from "@/lib/cloudQuizzes";
import { fetchCloudQuizQuestions, type LibraryQuizCard } from "@/lib/library";
import {
  recordSoloResult,
  type RecordSoloOutcome,
  type SoloMode,
} from "@/lib/progression";
import { FlagImage } from "./FlagImage";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  CrossIcon,
  FlameIcon,
  PlayIcon,
  RefreshIcon,
  TrophyIcon,
} from "./icons";
import type { CustomQuestion } from "@/lib/customQuizzes";

const LETTERS = ["A", "B", "C", "D"];

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

interface ServerQuestion {
  index: number;
  total?: number;
  id: string;
  text: string;
  choices: string[];
  image?: string;
  category: string;
  duration_ms: number;
  deadline_ms: number;
  mode: SoloMode;
  daily_date?: string;
}

interface SoloSummary {
  score: number;
  correct: number;
  wrong: number;
  answered: number;
  total: number;
  best_streak: number;
  mode: SoloMode;
  category: string;
  quiz_slug: string;
  lang: string;
  daily_date?: string;
  xp: number;
}

interface AnswerView {
  correct: boolean;
  correct_index: number;
  choice: number;
  timed_out: boolean;
  points: number;
  score: number;
  streak: number;
  best_streak: number;
  question_index: number;
  finished: boolean;
  next?: ServerQuestion;
  summary?: SoloSummary;
}

interface StartResponse {
  session_id: string;
  mode: SoloMode;
  lang: string;
  quiz?: LibraryQuizCard;
  category: string;
  daily_date?: string;
  total?: number;
  time_limit_ms?: number;
  question: ServerQuestion;
}

type Stage = "intro" | "loading" | "question" | "reveal" | "done" | "error";
type ResultStatus = "idle" | "saving" | RecordSoloOutcome["cloud"];

interface LocalState {
  questions: CustomQuestion[];
  index: number;
  mode: SoloMode;
  quizSlug: string;
  category: string;
  score: number;
  streak: number;
  bestStreak: number;
  correct: number;
  wrong: number;
  answered: number;
  questionStart: number;
  speedDeadline: number;
  finished: boolean;
}

const QUESTION_MS = 15000;
const SPEED_TOTAL_MS = 60000;
const GRACE_MS = 1500;

function streakMultiplier(streakBefore: number): number {
  if (streakBefore >= 7) return 1.5;
  if (streakBefore >= 5) return 1.35;
  if (streakBefore >= 3) return 1.2;
  return 1;
}

function localScore(remainingMs: number, streakBefore: number): number {
  const ratio = Math.max(0, Math.min(1, remainingMs / QUESTION_MS));
  return Math.round((100 + 50 * ratio) * streakMultiplier(streakBefore));
}

function localXP(mode: SoloMode, correct: number): number {
  let xp = correct * 10;
  if (mode === "daily") xp += 20;
  if (mode === "survival" || mode === "speed") xp += correct * 2;
  return xp;
}

function QuestionVisual({ image }: { image?: string }) {
  if (!image) return null;
  if (image.startsWith("flag:")) {
    return (
      <div className="solo-visual">
        <FlagImage image={image} size={96} />
      </div>
    );
  }
  if (image.startsWith("https://")) {
    return (
      <div className="solo-visual">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="solo-visual-img" src={image} alt="" loading="lazy" />
      </div>
    );
  }
  return null;
}

export function SoloGame({
  slug,
  source = "builtin",
  initialMode = "standard",
  fixedMode = false,
  initialQuiz,
}: {
  slug: string;
  source?: "builtin" | "community";
  initialMode?: SoloMode;
  fixedMode?: boolean;
  initialQuiz?: LibraryQuizCard;
}) {
  const { locale, t } = useLocale();
  const { user } = useAuth();

  const [stage, setStage] = useState<Stage>("intro");
  const [mode, setMode] = useState<SoloMode>(initialMode);
  const [question, setQuestion] = useState<ServerQuestion | null>(null);
  const [reveal, setReveal] = useState<AnswerView | null>(null);
  const [summary, setSummary] = useState<SoloSummary | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [, setBestStreak] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [deadlineAt, setDeadlineAt] = useState(0);
  const [durationMs, setDurationMs] = useState(QUESTION_MS);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const [, setResultStatus] = useState<ResultStatus>("idle");
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const sessionIdRef = useRef<string | null>(null);
  const localRef = useRef<LocalState | null>(null);
  const submittingRef = useRef(false);
  const recordedKeyRef = useRef<string | null>(null);
  const communityQuestionsRef = useRef<CustomQuestion[] | null>(null);
  const communityTitle = initialQuiz?.title ?? "";

  const availableModes: SoloMode[] = useMemo(
    () =>
      source === "community"
        ? ["standard", "speed", "survival"]
        : ["standard", "daily", "speed", "survival"],
    [source]
  );

  useEffect(() => {
    // The play page passes the mode from the query string; mirror it when the
    // user navigates between modes while the component instance is reused.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!fixedMode) setMode(initialMode);
  }, [initialMode, fixedMode]);

  const recordOutcome = useCallback(
    async (out: SoloSummary, key: string) => {
      if (recordedKeyRef.current === key) return;
      recordedKeyRef.current = key;
      setResultStatus("saving");
      const outcome = await recordSoloResult(
        getSupabaseBrowserClient(),
        user?.id,
        {
          mode: out.mode,
          quizSlug: out.quiz_slug || "mixed",
          score: out.score,
          correct: out.correct,
          wrong: out.wrong,
          total: out.total,
          bestStreak: out.best_streak,
          xp: out.xp,
          dailyDate: out.daily_date,
        }
      );
      setResultStatus(outcome.cloud);
      setResultMessage(
        outcome.cloud === "saved"
          ? t("soloCloudSaved")
          : outcome.cloud === "duplicate"
            ? t("soloCloudDuplicate")
            : outcome.cloud === "failed"
              ? t("soloCloudFailed")
              : t("soloCloudSkipped")
      );
    },
    [t, user?.id]
  );

  const modeLabel = useCallback(
    (m: SoloMode) => {
      switch (m) {
        case "speed":
          return t("modeSpeed");
        case "survival":
          return t("modeSurvival");
        case "daily":
          return t("modeDaily");
        default:
          return t("modeStandard");
      }
    },
    [t]
  );

  const modeDescription = useCallback(
    (m: SoloMode) => {
      switch (m) {
        case "speed":
          return t("modeSpeedDesc");
        case "survival":
          return t("modeSurvivalDesc");
        case "daily":
          return t("modeDailyDesc");
        default:
          return t("modeStandardDesc");
      }
    },
    [t]
  );

  // ----- server-authoritative built-in flow ------------------------------
  const beginServerQuestion = useCallback((next: ServerQuestion, total: number) => {
    submittingRef.current = false;
    setQuestion({ ...next, total: next.total ?? total });
    setReveal(null);
    setSelected(null);
    setDeadlineAt(Date.now() + Math.max(0, next.deadline_ms));
    setDurationMs(
      next.mode === "speed"
        ? Math.max(next.deadline_ms, 1)
        : next.duration_ms || QUESTION_MS
    );
    setNow(Date.now());
    setStage("question");
  }, []);

  const startServer = useCallback(async () => {
    setStage("loading");
    setError(null);
    setSummary(null);
    setReveal(null);
    setQuestion(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setSelected(null);
    setResultStatus("idle");
    setResultMessage(null);
    recordedKeyRef.current = null;
    sessionIdRef.current = null;
    submittingRef.current = false;

    try {
      const quizId = slug === "mixed" ? "mixed" : `builtin:${slug}`;
      const res = await fetch(`${config.apiBase}/solo/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quiz: quizId, mode, lang: locale }),
      });
      if (!res.ok) {
        setError(t("soloError"));
        setStage("error");
        return;
      }
      const data = (await res.json()) as StartResponse;
      sessionIdRef.current = data.session_id;
      beginServerQuestion(data.question, data.total ?? 10);
    } catch {
      setError(t("soloError"));
      setStage("error");
    }
  }, [beginServerQuestion, locale, mode, slug, t]);

  const answerServer = useCallback(
    async (choice: number | null) => {
      if (submittingRef.current) return;
      const sid = sessionIdRef.current;
      const current = question;
      if (!sid || !current) return;
      submittingRef.current = true;
      const picked = choice === null ? 0 : choice;
      setSelected(picked);
      try {
        const res = await fetch(`${config.apiBase}/solo/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            session_id: sid,
            index: current.index,
            choice: picked,
          }),
        });
        if (!res.ok) {
          submittingRef.current = false;
          setError(t("soloSessionError"));
          return;
        }
        const data = (await res.json()) as AnswerView;
        setReveal(data);
        setScore(data.score);
        setStreak(data.streak);
        setBestStreak(data.best_streak);
        setStage("reveal");
        if (data.finished && data.summary) {
          setSummary(data.summary);
          setStage("done");
          const key = `server:${sid}`;
          void recordOutcome(data.summary, key);
        }
      } catch {
        submittingRef.current = false;
        setError(t("soloNetworkError"));
      }
    },
    [question, recordOutcome, t]
  );

  // ----- community / local flow ------------------------------------------
  const localQuestionView = useCallback(
    (state: LocalState): ServerQuestion => {
      const q = state.questions[state.index];
      const started = state.questionStart || Date.now();
      const duration = QUESTION_MS;
      let remaining =
        state.mode === "speed"
          ? state.speedDeadline - Date.now()
          : started + duration - Date.now();
      if (remaining < 0) remaining = 0;
      return {
        index: state.index,
        total: state.questions.length,
        id: q.id,
        text: q.text,
        choices: [...q.choices],
        image: q.image,
        category: state.category,
        duration_ms: state.mode === "speed" ? remaining : duration,
        deadline_ms: remaining,
        mode: state.mode,
      };
    },
    []
  );

  const beginLocalQuestion = useCallback(
    (state: LocalState) => {
      state.questionStart = Date.now();
      submittingRef.current = false;
      const view = localQuestionView(state);
      setQuestion(view);
      setReveal(null);
      setSelected(null);
      setDeadlineAt(Date.now() + Math.max(0, view.deadline_ms));
      setDurationMs(state.mode === "speed" ? Math.max(view.deadline_ms, 1) : QUESTION_MS);
      setNow(Date.now());
      setStage("question");
    },
    [localQuestionView]
  );

  const startCommunity = useCallback(async () => {
    setStage("loading");
    setError(null);
    setSummary(null);
    setReveal(null);
    setQuestion(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setSelected(null);
    setResultStatus("idle");
    setResultMessage(null);
    recordedKeyRef.current = null;
    submittingRef.current = false;
    sessionIdRef.current = null;

    try {
      let questions = communityQuestionsRef.current;
      if (!questions) {
        const row = await fetchCloudQuizQuestions(slug);
        if (!row) {
          setError(t("soloError"));
          setStage("error");
          return;
        }
        const quiz = cloudRowToQuiz(row as never);
        questions = quiz.questions;
        communityQuestionsRef.current = questions;
        const supabase = getSupabaseBrowserClient();
        if (supabase) void incrementCloudPlay(supabase, slug);
      }
      if (!questions || questions.length === 0) {
        setError(t("soloError"));
        setStage("error");
        return;
      }
      const localMode: SoloMode = mode === "daily" ? "standard" : mode;
      const nowMs = Date.now();
      const state: LocalState = {
        questions,
        index: 0,
        mode: localMode,
        quizSlug:
          initialQuiz?.category && /^[a-z0-9-]{2,32}$/.test(initialQuiz.category)
            ? initialQuiz.category
            : "mixed",
        category: initialQuiz?.category ?? "community",
        score: 0,
        streak: 0,
        bestStreak: 0,
        correct: 0,
        wrong: 0,
        answered: 0,
        questionStart: nowMs,
        speedDeadline: nowMs + SPEED_TOTAL_MS,
        finished: false,
      };
      localRef.current = state;
      beginLocalQuestion(state);
    } catch {
      setError(t("soloError"));
      setStage("error");
    }
  }, [beginLocalQuestion, initialQuiz, mode, slug, t]);

  const answerCommunity = useCallback(
    (choice: number | null) => {
      if (submittingRef.current) return;
      const state = localRef.current;
      if (!state) return;
      submittingRef.current = true;
      const q = state.questions[state.index];
      const picked = choice === null ? 0 : choice;
      setSelected(picked);
      const nowMs = Date.now();
      const elapsed = Math.max(0, nowMs - state.questionStart);
      let remaining = QUESTION_MS - elapsed;
      let timedOut = false;
      if (state.mode === "speed") {
        remaining = state.speedDeadline - nowMs;
        if (remaining < 0) {
          timedOut = true;
          remaining = 0;
        }
      } else if (elapsed > QUESTION_MS + GRACE_MS) {
        timedOut = true;
        remaining = 0;
      }
      const correct = !timedOut && picked === q.correct;
      const streakBefore = state.streak;
      const points = correct ? localScore(remaining, streakBefore) : 0;
      state.answered += 1;
      if (correct) {
        state.score += points;
        state.correct += 1;
        state.streak += 1;
        if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      } else {
        state.wrong += 1;
        state.streak = 0;
      }

      let finished = false;
      if (state.mode === "survival" && !correct) finished = true;
      if (state.mode === "speed" && (timedOut || nowMs >= state.speedDeadline)) {
        finished = true;
      }
      if (!finished) {
        if (state.index + 1 >= state.questions.length) finished = true;
        else state.index += 1;
      }

      const answeredCount = state.answered;
      const view: AnswerView = {
        correct,
        correct_index: q.correct,
        choice: picked,
        timed_out: timedOut,
        points,
        score: state.score,
        streak: state.streak,
        best_streak: state.bestStreak,
        question_index: state.index,
        finished,
      };
      if (finished) {
        state.finished = true;
        const out: SoloSummary = {
          score: state.score,
          correct: state.correct,
          wrong: state.wrong,
          answered: answeredCount,
          total: state.questions.length,
          best_streak: state.bestStreak,
          mode: state.mode,
          category: state.category,
          quiz_slug: state.quizSlug,
          lang: locale,
          xp: localXP(state.mode, state.correct),
        };
        view.summary = out;
        setSummary(out);
        setReveal(view);
        setScore(out.score);
        setStreak(view.streak);
        setBestStreak(view.best_streak);
        setStage("done");
        void recordOutcome(out, `community:${slug}:${Date.now()}`);
      } else {
        view.next = localQuestionView(state);
        setReveal(view);
        setScore(view.score);
        setStreak(view.streak);
        setBestStreak(view.best_streak);
        setStage("reveal");
      }
    },
    [locale, localQuestionView, recordOutcome, slug]
  );

  const start = useCallback(() => {
    if (source === "community") void startCommunity();
    else void startServer();
  }, [source, startCommunity, startServer]);

  const nextQuestion = useCallback(() => {
    const info = reveal?.next;
    if (!info) return;
    if (source === "community" && localRef.current) {
      beginLocalQuestion(localRef.current);
      return;
    }
    beginServerQuestion(info, summary?.total ?? 10);
  }, [beginLocalQuestion, beginServerQuestion, reveal, source, summary?.total]);

  // Countdown ticker + automatic timeout submission.
  useEffect(() => {
    if (stage !== "question") return;
    const tick = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(tick);
  }, [stage]);

  useEffect(() => {
    if (stage !== "question" || !question) return;
    if (deadlineAt - now > -GRACE_MS - 120) return;
    if (submittingRef.current) return;
    if (source === "community") answerCommunity(null);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    else void answerServer(null);
  }, [answerCommunity, answerServer, deadlineAt, now, question, source, stage]);

  // Reset when navigating to a different quiz.
  useEffect(() => {
    // Re-initialise when the quiz slug/source changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStage("intro");
    setQuestion(null);
    setReveal(null);
    setSummary(null);
    sessionIdRef.current = null;
    localRef.current = null;
    communityQuestionsRef.current = null;
    recordedKeyRef.current = null;
  }, [slug, source]);

  const remainingMs = Math.max(0, deadlineAt - now);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const fraction = durationMs > 0 ? Math.min(1, remainingMs / durationMs) : 0;
  const lowTime = remainingMs > 0 && remainingSec <= 5;
  const backHref =
    source === "community" ? `/quizzes/${slug}` : `/quizzes/${slug}`;
  const shownTotal = question?.total ?? summary?.total ?? 10;

  function copyLink() {
    try {
      void navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  // ----- render ----------------------------------------------------------
  return (
    <div className="solo-page">
      <div className="solo-topline">
        <Link href={backHref} className="auth-back">
          <ArrowLeftIcon size={15} />
          {t("soloBackToQuiz")}
        </Link>
        <span className="solo-mode-badge">
          {modeLabel(mode)}
          {source === "community" && <> · {t("libraryCommunityBadge")}</>}
        </span>
      </div>

      {stage === "intro" && (
        <section className="card solo-intro">
          <p className="eyebrow">
            <PlayIcon size={14} />
            {source === "community" ? t("libraryCommunityBadge") : t("libraryBuiltinBadge")}
          </p>
          <h1 className="section-title mt-3 text-2xl sm:text-3xl">
            {source === "community"
              ? communityTitle || t("libraryCommunityBadge")
              : slug === "mixed"
                ? mode === "daily"
                  ? t("dailyTitle")
                  : t("libraryTitle")
                : initialQuiz?.title || slug}
          </h1>
          {initialQuiz?.description && (
            <p className="mt-2 max-w-2xl text-sm font-medium leading-relaxed text-ink-2 sm:text-base">
              {initialQuiz.description}
            </p>
          )}

          {fixedMode ? (
            <div className="solo-fixed-mode mt-5">
              <span className="solo-mode-icon" aria-hidden="true">
                {mode === "daily" ? <ClockIcon size={22} /> : <PlayIcon size={20} />}
              </span>
              <span className="min-w-0">
                <b>{modeLabel(mode)}</b>
                <span>{modeDescription(mode)}</span>
              </span>
            </div>
          ) : (
            <div className="solo-mode-grid mt-5" role="radiogroup" aria-label={t("quizDetailModesTitle")}>
              {availableModes.map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={mode === m}
                  className={`solo-mode-card${mode === m ? " is-active" : ""}`}
                  onClick={() => setMode(m)}
                >
                  <span className="solo-mode-icon" aria-hidden="true">
                    {m === "speed" ? (
                      <FlameIcon size={20} />
                    ) : m === "survival" ? (
                      <TrophyIcon size={20} />
                    ) : m === "daily" ? (
                      <ClockIcon size={20} />
                    ) : (
                      <PlayIcon size={20} />
                    )}
                  </span>
                  <b>{modeLabel(m)}</b>
                  <span>{modeDescription(m)}</span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" className="stock stock-primary" onClick={start}>
              <PlayIcon size={17} />
              {t("modeStart")}
            </button>
            {source === "builtin" && (
              <span className="auth-hint">{t("soloGuestNote")}</span>
            )}
          </div>
        </section>
      )}

      {stage === "loading" && (
        <section className="card solo-loading" aria-busy="true">
          <span className="spinner" aria-hidden="true" />
          <p>{t("soloLoading")}</p>
        </section>
      )}

      {stage === "error" && (
        <section className="card solo-loading" role="alert">
          <span className="error-badge" aria-hidden="true">
            <CrossIcon size={12} strokeWidth={3.2} />
          </span>
          <p>{error ?? t("soloError")}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button type="button" className="stock stock-primary stock-sm" onClick={start}>
              <RefreshIcon size={15} />
              {t("soloPlayAgain")}
            </button>
            <Link href={backHref} className="stock stock-sm">
              {t("soloBackToQuiz")}
            </Link>
          </div>
        </section>
      )}

      {(stage === "question" || stage === "reveal") && question && (
        <section className="card solo-game-card" aria-live="polite">
          <div className="solo-game-head">
            <div className="min-w-0">
              <p className="solo-progress-label tnum">
                {mode === "speed"
                  ? fill(t("soloTimeLeft"), { n: remainingSec })
                  : fill(t("soloQuestionOf"), {
                      current: question.index + 1,
                      total: shownTotal,
                    })}
              </p>
              <div className="solo-timer" aria-hidden="true">
                <span
                  className={`solo-timer-fill${lowTime ? " is-low" : ""}`}
                  style={{ width: `${Math.round(fraction * 100)}%` }}
                />
              </div>
            </div>
            <div className="solo-head-stats">
              <span className="solo-stat">
                <b className="tnum">{score}</b> {t("soloScore")}
              </span>
              <span className="solo-stat">
                <FlameIcon size={15} />
                <b className="tnum">{streak}</b>
              </span>
              <span
                className={`solo-clock${lowTime ? " is-low" : ""}`}
                role="timer"
                aria-label={fill(t("soloTimeLeft"), { n: remainingSec })}
              >
                {remainingSec}
              </span>
            </div>
          </div>

          <QuestionVisual image={question.image} />
          <h1 className="solo-question">{question.text}</h1>

          <div
            className="solo-choices"
            role="group"
            aria-label={fill(t("soloQuestionOf"), {
              current: question.index + 1,
              total: shownTotal,
            })}
          >
            {question.choices.map((label, i) => {
              const isPicked = reveal?.choice === i;
              const isCorrect = reveal?.correct_index === i;
              const isReveal = stage === "reveal";
              const stateClass = isReveal
                ? isCorrect
                  ? " is-correct"
                  : isPicked
                    ? " is-wrong"
                    : ""
                : selected === i
                  ? " is-picked"
                  : "";
              return (
                <button
                  key={`${question.index}-${i}`}
                  type="button"
                  className={`solo-choice${stateClass}`}
                  onClick={() => {
                    if (stage !== "question") return;
                    if (source === "community") answerCommunity(i);
                    else void answerServer(i);
                  }}
                  disabled={stage !== "question"}
                >
                  <span className="solo-choice-letter">{LETTERS[i] ?? i + 1}</span>
                  <span className="solo-choice-text">{label}</span>
                  {isReveal && isCorrect && (
                    <CheckIcon size={18} strokeWidth={3} aria-label={t("correctAnswer")} />
                  )}
                  {isReveal && isPicked && !isCorrect && (
                    <CrossIcon size={18} strokeWidth={3} />
                  )}
                </button>
              );
            })}
          </div>

          {error && (
            <p className="error-note mt-3" role="alert">
              <span className="error-badge" aria-hidden="true">
                <CrossIcon size={12} strokeWidth={3.2} />
              </span>
              {error}
            </p>
          )}

          {stage === "reveal" && reveal && (
            <div className="solo-reveal" role="status">
              <div className="solo-reveal-top">
                <span
                  className={`solo-reveal-title${reveal.correct ? " is-ok" : " is-bad"}`}
                >
                  {reveal.correct ? (
                    <CheckIcon size={18} strokeWidth={3} />
                  ) : (
                    <CrossIcon size={18} strokeWidth={3} />
                  )}
                  {reveal.timed_out
                    ? t("soloTimedOut")
                    : reveal.correct
                      ? t("soloRevealCorrect")
                      : t("soloRevealWrong")}
                </span>
                {reveal.correct && (
                  <span className="solo-points tnum">
                    {fill(t("soloAnswerPoints"), { n: reveal.points })}
                  </span>
                )}
              </div>
              {reveal.correct_index >= 0 &&
                question.choices[reveal.correct_index] && (
                  <p className="solo-reveal-answer">
                    <b>{t("correctAnswer")}:</b>{" "}
                    {question.choices[reveal.correct_index]}
                  </p>
                )}
              <button
                type="button"
                className="stock stock-primary mt-4 w-full sm:w-auto"
                onClick={nextQuestion}
                disabled={!reveal.next}
              >
                {reveal.next ? t("soloNext") : t("soloFinish")}
                <ArrowRightIcon size={17} />
              </button>
            </div>
          )}
        </section>
      )}

      {stage === "done" && summary && (
        <section className="card solo-done">
          <p className="eyebrow">
            <TrophyIcon size={14} />
            {modeLabel(summary.mode)}
          </p>
          <h1 className="section-title mt-3 text-2xl sm:text-3xl">
            {t("soloDoneTitle")}
          </h1>
          <p className="mt-2 text-sm font-medium text-ink-2 sm:text-base">
            {summary.mode === "speed"
              ? t("soloDoneSpeed")
              : summary.mode === "survival"
                ? t("soloDoneSurvival")
                : summary.mode === "daily"
                  ? t("soloDoneDaily")
                  : t("soloDoneStandard")}
          </p>

          <div className="solo-result-hero">
            <div>
              <span className="label">{t("soloScore")}</span>
              <b className="solo-result-score tnum">{summary.score}</b>
            </div>
            <span className="solo-xp tnum">{fill(t("soloXp"), { n: summary.xp })}</span>
          </div>

          <div className="solo-result-grid">
            <div>
              <b className="tnum">{summary.correct}</b>
              <span>{t("soloCorrect")}</span>
            </div>
            <div>
              <b className="tnum">{summary.wrong}</b>
              <span>{t("soloWrong")}</span>
            </div>
            <div>
              <b className="tnum">{summary.best_streak}</b>
              <span>{t("soloBestStreak")}</span>
            </div>
            <div>
              <b className="tnum">{summary.answered}</b>
              <span>{t("soloAnswered")}</span>
            </div>
          </div>

          {summary.answered > 0 &&
            (() => {
              const accuracy = Math.round((summary.correct / summary.answered) * 100);
              return (
                <div
                  className="solo-accuracy"
                  role="img"
                  aria-label={`${t("accuracy")}: %${accuracy}`}
                >
                  <div className="solo-accuracy-head">
                    <span>{t("accuracy")}</span>
                    <b className="tnum">%{accuracy}</b>
                  </div>
                  <div className="solo-accuracy-track" aria-hidden="true">
                    <span style={{ width: `${accuracy}%` }} />
                  </div>
                </div>
              );
            })()}

          {reveal?.timed_out && reveal.choice >= 0 && question && (
            <p className="solo-reveal-answer mt-3">
              {summary.mode === "survival"
                ? t("soloSurvivalEnded")
                : t("soloTimeUp")}
            </p>
          )}

          {resultMessage && (
            <p className="auth-notice mt-4" role="status">
              {resultMessage}
            </p>
          )}

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <button type="button" className="stock stock-primary" onClick={start}>
              <RefreshIcon size={16} />
              {t("soloPlayAgain")}
            </button>
            <Link href={backHref} className="stock">
              {t("soloBackToQuiz")}
            </Link>
            <Link href="/quizzes" className="stock">
              {t("soloBackToLibrary")}
            </Link>
            <button type="button" className="stock" onClick={copyLink}>
              {copied ? <CheckIcon size={15} strokeWidth={3} /> : <PlayIcon size={14} />}
              {copied ? t("copied") : t("editorCloudCopyLink")}
            </button>
          </div>

          {user && (
            <p className="mt-4 text-xs font-semibold text-muted">
              <Link href="/account" className="underline">
                {t("account")}
              </Link>
            </p>
          )}
        </section>
      )}
    </div>
  );
}
