"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useGameConnection } from "@/lib/useGameConnection";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { config } from "@/lib/config";
import { Player } from "@/lib/gameTypes";
import { Avatar } from "@/components/Avatar";
import { BrandMark } from "@/components/BrandMark";
import { CountdownRing } from "@/components/CountdownRing";
import { AnimatedScore } from "@/components/AnimatedScore";
import { FlagImage } from "@/components/FlagImage";
import { Confetti } from "@/components/Confetti";
import { Hills } from "@/components/Hills";
import {
  BoltIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  CrownIcon,
  CrossIcon,
  FlameIcon,
  HomeIcon,
  LinkIcon,
  MuteIcon,
  PlayIcon,
  PlusIcon,
  QuestionIcon,
  RefreshIcon,
  ShareIcon,
  StarIcon,
  UsersIcon,
  VolumeIcon,
} from "@/components/icons";
import { finalTitleFor, randomEveryoneWrongQuip, randomLobbyQuip } from "@/lib/quips";
import { hostHeaders, readHostToken } from "@/lib/host";
import { useLocale } from "@/lib/i18n";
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

type RoundStats = {
  questionId: string | null;
  streak: number;
  correct: number;
};

const EMPTY_STATS: RoundStats = {
  questionId: null,
  streak: 0,
  correct: 0,
};

/** Multiplier the next correct answer earns for the current streak. */
function streakMultiplier(streak: number): string {
  if (streak >= 7) return "1.5";
  if (streak >= 5) return "1.35";
  if (streak >= 3) return "1.2";
  return "1";
}

/** Fill {placeholders} in a translated template string. */
function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

function playerName(
  id: string,
  roster: Player[],
  selfId: string | null,
  selfName: string
) {
  const found = roster.find((p) => p.id === id)?.name;
  if (found) return found;
  if (id === selfId) return selfName;
  return id.slice(0, 6);
}

function avatarFor(id: string, roster: Player[]) {
  return roster.find((p) => p.id === id)?.avatar;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }
}

function RoomScreen() {
  const params = useParams<{ code: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { locale, t } = useLocale();
  const name = searchParams.get("name") ?? (locale === "tr" ? "Oyuncu" : "Player");
  const avatar = searchParams.get("avatar") ?? "";
  const code = params.code.toUpperCase();
  const { state, submitAnswer, rematch, connectFailed, reconnect } = useGameConnection(code, name, avatar);
  const { user, configured: authConfigured } = useAuth();
  const recordedResult = useRef(false);
  const [starting, setStarting] = useState(false);
  const [rematching, setRematching] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copied, setCopied] = useState<"code" | "invite" | "result" | null>(null);
  const [soundMuted, setSoundMutedState] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [roundStats, setRoundStats] = useState<RoundStats>(EMPTY_STATS);
  const [roomQuestionCount, setRoomQuestionCount] = useState<number | null>(null);
  // The shared reveal lands in two beats. First the question stays on screen
  // with the correct option (and the player's own pick) coloured in, then the
  // scoreboard slides in. Without this pause the ranking replaced the
  // question instantly and the answer itself was never seen.
  const [scoresFor, setScoresFor] = useState<string | null>(null);
  const revealQuestionId = state.phase === "reveal" ? (state.question?.question_id ?? null) : null;
  const scoresVisible = revealQuestionId !== null && scoresFor === revealQuestionId;
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastScoredQuestion = useRef<string | null>(null);
  const lastSoundQuestion = useRef<string | null>(null);
  const finishSoundPlayed = useRef(false);

  // The streak for the current beat: during a reveal that has not been
  // recorded yet, fold this answer's outcome in immediately so the chip is
  // right on the very first frame. Once the effect below records it, the
  // stored value already matches.
  const streak =
    state.phase === "reveal" &&
    state.question &&
    roundStats.questionId !== state.question.question_id
      ? state.myAnswerCorrect
        ? roundStats.streak + 1
        : 0
      : roundStats.streak;

  const lobbyQuip = useMemo(() => randomLobbyQuip(locale), [locale]);
  const revealQuip = useMemo(() => {
    if (state.phase !== "reveal") return null;
    const nobodyScored = Object.keys(state.pointsAwarded).length === 0;
    return nobodyScored ? randomEveryoneWrongQuip(locale) : null;
  }, [state.phase, state.pointsAwarded, locale]);

  useEffect(() => {
    // Only the tab that created the room holds its host token; everyone else
    // sees a waiting card instead of the start button.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsHost(Boolean(readHostToken(code)));
  }, [code]);

  useEffect(() => {
    // The room status endpoint reports how many questions this room holds
    // (pool rounds and custom quizzes alike) so the lobby facts are truthful.
    let cancelled = false;
    fetch(`${config.apiBase}/rooms/${code}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { questions?: number } | null) => {
        if (!cancelled && data && typeof data.questions === "number" && data.questions > 0) {
          setRoomQuestionCount(data.questions);
        }
      })
      .catch(() => {
        // Older backends omit the count; fall back to the default below.
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  useEffect(() => {
    // Browser-only capabilities (stored sound preference, native share sheet)
    // are read after mount so server and client markup match.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSoundMutedState(isSoundMuted());
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  function toggleSound() {
    const next = !soundMuted;
    setSoundMuted(next);
    setSoundMutedState(next);
    if (!next) playTick();
  }

  // A fresh lobby starts a fresh game: clear per-round sound guards and the
  // local stats so a rematch gets its sounds and a clean personal summary.
  useEffect(() => {
    if (state.phase !== "lobby") return;
    lastSoundQuestion.current = null;
    lastScoredQuestion.current = null;
    finishSoundPlayed.current = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRoundStats(EMPTY_STATS);
  }, [state.phase]);

  // Correct/wrong sounds play when the shared answer is revealed, never
  // when the player locks in their pick (the result isn't known until then).
  useEffect(() => {
    if (state.phase !== "reveal" || !state.question) return;
    if (lastSoundQuestion.current === state.question.question_id) return;
    lastSoundQuestion.current = state.question.question_id;
    if (state.myAnswerCorrect === true) {
      playCorrect();
      vibrate(25);
      if (streak >= 3) playStreak();
    }
    if (state.myAnswerCorrect === false) {
      playWrong();
      vibrate(65);
    }
  }, [state.phase, state.question, state.myAnswerCorrect, streak]);

  // Local per-round stats for the finish summary and streak chip. The server
  // does not send streaks to clients, so consecutive correct answers are
  // counted here from the shared reveal.
  useEffect(() => {
    if (state.phase !== "reveal" || !state.question) return;
    const questionId = state.question.question_id;
    if (lastScoredQuestion.current === questionId) return;
    lastScoredQuestion.current = questionId;
    const correct = state.myAnswerCorrect === true;
    setRoundStats((prev) => {
      const nextStreak = correct ? prev.streak + 1 : 0;
      return {
        questionId,
        streak: nextStreak,
        correct: prev.correct + (correct ? 1 : 0),
      };
    });
  }, [state.phase, state.question, state.myAnswerCorrect]);

  // A short fanfare and a celebratory buzz once per finished game.
  useEffect(() => {
    if (state.phase !== "finished" || finishSoundPlayed.current) return;
    finishSoundPlayed.current = true;
    playFinish();
    vibrate([35, 55, 35]);
  }, [state.phase]);

  useEffect(() => {
    if (state.phase !== "reveal" || !revealQuestionId) return;
    const timer = setTimeout(() => setScoresFor(revealQuestionId), 2400);
    return () => clearTimeout(timer);
  }, [state.phase, revealQuestionId]);

  // Signed-in players get their finished games saved to their account. This
  // runs once per finished game (the ref resets when the room returns to the
  // lobby for a rematch). Scores are recorded client-side; the SQL policies
  // only let a player write rows for their own user id.
  useEffect(() => {
    if (state.phase === "lobby") {
      recordedResult.current = false;
      return;
    }
    if (state.phase !== "finished" || recordedResult.current) return;
    recordedResult.current = true;

    // Signed-in players get their finished games saved to their account. The
    // score and the per-player summary come from the server's game_finished
    // payload (never from local UI state). Columns added by migration 0004 are
    // written first; if that migration isn't applied yet, the original columns
    // are still saved so existing deployments keep their history.
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user || !state.selfId) return;
    const selfId = state.selfId;
    const score = state.scores[selfId] ?? 0;
    const totalQuestions = state.question?.total ?? 0;
    const ps = state.stats[selfId];
    // Same stable ordering as `sortedScores` below, so the saved rank matches
    // the rank shown in the results list.
    const order = Object.entries(state.scores).sort(([, a], [, b]) => b - a);
    const players = order.length;
    const rank = order.findIndex(([id]) => id === selfId) + 1;
    const base = {
      user_id: user.id,
      room_code: code,
      score,
      questions: totalQuestions,
    };
    const enriched = {
      ...base,
      correct: ps?.correct ?? null,
      wrong: ps?.wrong ?? null,
      unanswered: ps?.unanswered ?? null,
      best_streak: ps?.longest_streak ?? null,
      avg_ms: ps?.avg_response_ms ?? null,
      players,
      rank: players > 0 ? rank : null,
    };
    void (async () => {
      let insertError: { message: string } | null = (
        await supabase.from("game_results").insert(enriched)
      ).error;
      if (insertError) {
        insertError = (await supabase.from("game_results").insert(base)).error;
      }
      if (insertError) {
        console.warn("QuizMocha: game result could not be saved", insertError.message);
      }
    })();
  }, [
    state.phase,
    state.scores,
    state.selfId,
    state.stats,
    state.question?.total,
    user,
    code,
  ]);

  useEffect(() => {
    return () => clearTimeout(copyTimer.current);
  }, []);

  async function handleCopy(text: string, kind: "code" | "invite" | "result") {
    const ok = await copyText(text);
    if (!ok) return;
    setCopied(kind);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(null), 1900);
  }

  async function handleInvite() {
    const url = `${window.location.origin}/join/${code}`;
    const text = `${t("inviteMessage")} ${t("roomCode")}: ${code}`;
    // Phones get the native share sheet (WhatsApp, Messages, ...); desktops
    // copy a ready-to-paste invite with a real join link.
    if (canShare) {
      try {
        await navigator.share({ title: t("shareTitle"), text, url });
        return;
      } catch (err) {
        if ((err as { name?: string } | null)?.name === "AbortError") return;
      }
    }
    await handleCopy(`${text} ${url}`, "invite");
  }

  async function handleShareResult() {
    const hasRank = sortedScores.some(([id]) => id === state.selfId);
    const template = hasRank && sortedScores[0]?.[0] === state.selfId
      ? t("shareResultWin")
      : t("shareResultRank");
    const text = fill(template, {
      score: myScore,
      rank: sortedScores.findIndex(([id]) => id === state.selfId) + 1,
    });
    const url = window.location.origin;
    if (canShare) {
      try {
        await navigator.share({ title: t("shareResultTitle"), text, url });
        return;
      } catch (err) {
        if ((err as { name?: string } | null)?.name === "AbortError") return;
      }
    }
    await handleCopy(`${text} ${url}`, "result");
  }

  async function startGame() {
    setStarting(true);
    setActionError(null);
    try {
      const res = await fetch(`${config.apiBase}/rooms/${code}/start`, {
        method: "POST",
        headers: hostHeaders(code),
      });
      if (!res.ok) {
        setActionError(res.status === 403 ? t("hostOnlyStart") : t("startFailed"));
      }
    } catch {
      setActionError(t("startFailed"));
    } finally {
      setStarting(false);
    }
  }

  async function handleRematch() {
    setRematching(true);
    setActionError(null);
    try {
      await rematch();
    } catch {
      setActionError(t("rematchFailed"));
    } finally {
      setRematching(false);
    }
  }

  const sortedScores = Object.entries(state.scores).sort(([, a], [, b]) => b - a);
  const myScore = state.selfId ? (state.scores[state.selfId] ?? 0) : 0;
  const myRankIndex = state.selfId
    ? sortedScores.findIndex(([id]) => id === state.selfId)
    : -1;
  const myRank = myRankIndex >= 0 ? myRankIndex + 1 : 0;
  const myPointsThisRound = state.selfId ? (state.pointsAwarded[state.selfId] ?? 0) : 0;
  const champion = sortedScores[0];
  const rest = sortedScores.slice(1);
  const q = state.question;
  const totalQuestions = q?.total ?? roomQuestionCount ?? 10;
  const answered = state.myAnswerChoice !== null;
  const answeredCount = state.answeredIds.length;
  const totalPlayers = state.roster.length || 1;
  const streakLabel = fill(t("streakChipLabel"), { n: streak });
  const streakTitle = fill(t("streakTitle"), { n: streak });
  const myStats = state.selfId ? state.stats[state.selfId] : undefined;
  const myCorrect = myStats ? myStats.correct : roundStats.correct;
  const myWrong = myStats ? myStats.wrong : null;
  const myUnanswered = myStats ? myStats.unanswered : null;
  const myLongestStreak = myStats ? myStats.longest_streak : null;
  const myAvgMs = myStats ? myStats.avg_response_ms : null;
  const decimalFmt = new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const dash = t("statUnavailable");
  const fmtAvg = (ms: number | null) =>
    ms === null ? dash : fill(t("avgResponseValue"), { s: decimalFmt.format(ms / 1000) });
  const fmtCount = (n: number | null) => (n === null ? dash : String(n));

  const verdictTone =
    state.myAnswerCorrect === true
      ? "is-ok"
      : state.myAnswerCorrect === false
        ? "is-bad"
        : "";
  const verdictContent =
    state.myAnswerChoice === null ? (
      <span>{t("youSkipped")}</span>
    ) : state.myAnswerCorrect ? (
      <>
        <CheckIcon size={16} strokeWidth={3} />
        <span>{t("youGotIt")}</span>
      </>
    ) : (
      <>
        <CrossIcon size={15} strokeWidth={3} />
        <span>{t("youMissed")}</span>
      </>
    );

  return (
    <div className="relative min-h-screen overflow-x-clip px-4 pb-20 pt-5 sm:px-6 sm:pt-7">
      {/* Decorative backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="sun-disc room-sun" />
      </div>
      <Hills />

      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col gap-5">
        <header className="room-top">
          <button
            type="button"
            onClick={() => router.push("/")}
            aria-label={t("backToHome")}
            title={t("backToHome")}
            className="stock stock-square"
          >
            <HomeIcon size={19} />
          </button>

          <div className="room-meta" title={state.connected ? t("connected") : t("connecting")}>
            <span className={`conn-dot ${state.connected ? "is-on" : ""}`} aria-hidden="true" />
            <span className="room-meta-label">{t("roomCode")}</span>
            <b className="tnum tracking-[0.16em]">{code}</b>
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

            <div className="score-pill" title={t("scoreboard")}>
              <StarIcon size={15} />
              <span className="tnum">{myScore}</span>
            </div>
          </div>
        </header>

        {/* ------------------------------------------------ connecting */}
        {state.phase === "connecting" &&
          (connectFailed ? (
            <section className="card flex flex-col items-center gap-4 px-5 py-10 text-center sm:px-8">
              <span
                aria-hidden="true"
                className="grid h-12 w-12 place-items-center rounded-full bg-coral-soft text-coral-deep"
              >
                <CrossIcon size={22} strokeWidth={3} />
              </span>
              <p className="max-w-sm text-base font-semibold leading-snug text-ink-2">
                {t("connectFailed")}
              </p>
              <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  className="stock stock-primary stock-sm"
                  onClick={reconnect}
                >
                  <RefreshIcon size={17} />
                  {t("retry")}
                </button>
                <button
                  type="button"
                  className="stock stock-sm"
                  onClick={() => router.push("/")}
                >
                  <HomeIcon size={17} />
                  {t("backToHome")}
                </button>
              </div>
            </section>
          ) : (
            <section className="card flex flex-col items-center gap-5 px-6 py-14 text-center">
              <BrandMark size={54} className="loading-mark" />
              <p className="connecting-text">{t("connectingToRoom")}</p>
            </section>
          ))}

        {/* ---------------------------------------------------- lobby */}
        {state.phase === "lobby" && (
          <section key="lobby" className="card rise-in">
            <div className="px-5 pb-6 pt-7 text-center sm:px-8 sm:pb-7 sm:pt-8">
              <p className="label justify-center">{t("roomCode")}</p>
              <div
                className="code-tiles mt-3"
                role="img"
                aria-label={`${t("roomCode")}: ${code}`}
              >
                {code.split("").map((ch, i) => (
                  <span
                    key={i}
                    className="code-tile"
                    style={{ animationDelay: `${0.12 + i * 0.055}s` }}
                    aria-hidden="true"
                  >
                    {ch}
                  </span>
                ))}
              </div>
              <p className="mx-auto mt-4 max-w-sm text-sm font-medium leading-relaxed text-muted">
                {t("shareCode")}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  className="stock stock-primary stock-sm"
                  onClick={() => void handleCopy(code, "code")}
                >
                  {copied === "code" ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
                  {copied === "code" ? t("copied") : t("copyCode")}
                </button>
                <button
                  type="button"
                  className="stock stock-sm"
                  onClick={() => void handleInvite()}
                >
                  {copied === "invite" ? (
                    <CheckIcon size={16} />
                  ) : canShare ? (
                    <ShareIcon size={16} />
                  ) : (
                    <LinkIcon size={16} />
                  )}
                  {copied === "invite"
                    ? t("copied")
                    : canShare
                      ? t("shareInvite")
                      : t("copyInvite")}
                </button>
              </div>
            </div>

            <div className="perforation" aria-hidden="true" />

            <div className="px-5 pb-6 pt-5 sm:px-8 sm:pb-8">
              <div className="flex items-center justify-between gap-3">
                <h2 className="section-title flex items-center gap-2">
                  <UsersIcon size={18} />
                  {t("playersAtTable")}
                </h2>
                <span className="count-badge tnum">{state.roster.length}</span>
              </div>

              <ul className="mt-4 flex flex-wrap gap-2">
                {state.roster.map((p, i) => (
                  <li
                    key={p.id}
                    className={`player-chip ${p.id === state.selfId ? "is-self" : ""}`}
                    style={{ animation: `pop 0.38s var(--ease-spring) ${0.12 + i * 0.05}s both` }}
                  >
                    <Avatar avatar={p.avatar} size={32} />
                    <span className="max-w-[150px] truncate">{p.name}</span>
                    {p.id === state.selfId && <span className="self-tag">{t("you")}</span>}
                    {isHost && p.id === state.selfId && (
                      <span className="host-tag">{t("hostBadge")}</span>
                    )}
                  </li>
                ))}
              </ul>

              <p className="quip-note mt-5">{lobbyQuip}</p>

              <ul className="lobby-facts" aria-label={t("lobbyFactsLabel")}>
                <li className="lobby-fact">
                  <QuestionIcon size={14} />
                  {fill(t("factQuestions"), { n: roomQuestionCount ?? 10 })}
                </li>
                <li className="lobby-fact">
                  <ClockIcon size={14} />
                  {t("factSeconds")}
                </li>
                <li className="lobby-fact">
                  <BoltIcon size={14} />
                  {t("factSpeed")}
                </li>
              </ul>

              {isHost ? (
                <>
                  <button
                    type="button"
                    className="stock stock-primary mt-5 w-full text-lg"
                    onClick={() => void startGame()}
                    disabled={starting}
                  >
                    {starting ? (
                      <>
                        <span className="spinner" aria-hidden="true" />
                        {t("starting")}
                      </>
                    ) : (
                      <>
                        <PlayIcon size={18} />
                        {t("startGame")}
                      </>
                    )}
                  </button>
                  <p className="host-hint mt-3">{t("hostStartHint")}</p>
                </>
              ) : (
                <>
                  <div className="host-wait mt-5" role="status">
                    <span className="host-wait-dot" aria-hidden="true" />
                    <span>{t("waitingForHost")}</span>
                  </div>
                  <p className="host-hint mt-3">{t("hostOnlyStart")}</p>
                </>
              )}

              {actionError && (
                <p className="error-note mt-4" role="alert">
                  {actionError}
                </p>
              )}
            </div>
          </section>
        )}

        {/* ------------------------------------------------- question */}
        {state.phase === "question" && q && (
          <section
            key={q.question_id}
            className="flex flex-col gap-4"
            style={{ animation: "rise 0.42s var(--ease-spring) both" }}
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="q-count">
                  {t("question")} <b className="tnum text-ink">{q.index}</b>{" "}
                  <span className="tnum text-muted">/ {q.total}</span>
                </span>
                <div className="flex items-center gap-2">
                  {streak >= 2 && (
                    <span
                      className={`streak-chip ${streak >= 3 ? "is-hot" : ""}`}
                      title={streakLabel}
                      aria-label={streakLabel}
                    >
                      <FlameIcon size={15} />
                      <b className="tnum">{streak}</b>
                      {streak >= 3 && (
                        <span className="streak-mult tnum">×{streakMultiplier(streak)}</span>
                      )}
                    </span>
                  )}
                  <CountdownRing deadline={q.deadline} />
                </div>
              </div>
              <div className="ladder mt-2" aria-hidden="true">
                {Array.from({ length: q.total }, (_, i) => (
                  <span
                    key={i}
                    className={`ladder-step ${
                      i + 1 < q.index ? "is-done" : i + 1 === q.index ? "is-now" : ""
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="card q-card">
              {q.image && (
                <div className="flag-frame mb-4 flex justify-center sm:justify-start">
                  <FlagImage image={q.image} size={84} />
                </div>
              )}
              <p className="q-text">{q.text}</p>

              <div className="q-options-enter mt-5 grid gap-3 sm:grid-cols-2 sm:gap-x-4">
                {q.choices.map((choice, i) => {
                  const picked = state.myAnswerChoice === i;
                  // No correctness feedback while the round is open: the
                  // chosen option simply stays highlighted yellow and the
                  // rest dim until the shared reveal arrives.
                  const cls = `option${picked ? " is-picked" : answered ? " is-dim" : ""}`;

                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        playTick();
                        vibrate(8);
                        submitAnswer(i);
                      }}
                      disabled={answered}
                      className={cls}
                    >
                      <span className="option-letter">{LETTERS[i]}</span>
                      <span className="min-w-0 flex-1">{choice}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="answer-rail"
              role="status"
              aria-live="polite"
              aria-label={fill(t("answeredRailLabel"), {
                n: answeredCount,
                total: totalPlayers,
              })}
            >
              <div className="answer-rail-track">
                {state.roster.map((p) => {
                  const done = state.answeredIds.includes(p.id);
                  return (
                    <span
                      key={p.id}
                      className={`answer-player ${done ? "is-in" : "is-wait"} ${
                        p.id === state.selfId ? "is-self" : ""
                      }`}
                      title={p.name}
                    >
                      <Avatar avatar={p.avatar} size={27} />
                      {done && (
                        <span className="answer-check" aria-hidden="true">
                          <CheckIcon size={10} strokeWidth={3.4} />
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>

            {answered ? (
              <div key="fb-locked" role="status" className="feedback-pill">
                <CheckIcon size={16} strokeWidth={3} />
                <span>
                  {t("answerLocked")}{" "}
                  <b className="tnum">
                    {answeredCount}/{totalPlayers}
                  </b>
                </span>
              </div>
            ) : (
              answeredCount > 0 && (
                <div key="fb-progress" role="status" className="feedback-pill">
                  <span className="spinner spinner-sm" aria-hidden="true" />
                  <span>
                    <b className="tnum">
                      {answeredCount}/{totalPlayers}
                    </b>{" "}
                    {t("playersAnswered")}
                  </span>
                </div>
              )
            )}
            {answered && <p className="answer-hint">{t("answerLockedHint")}</p>}
          </section>
        )}

        {/* --------------------------------------------------- reveal */}
        {state.phase === "reveal" && q && (
          <section key={`reveal-${q.question_id}`} className="rise-in flex flex-col gap-4">
            {scoresVisible ? (
              /* Second beat: the question leaves the screen and the ranking
                 takes its place, with the correct answer and the player's own
                 verdict kept at the top. */
              <div key="reveal-scores" className="reveal-scores flex flex-col gap-4">
                <div className="card reveal-banner">
                  <div className="reveal-banner-top">
                    <span className="reveal-label">{t("correctAnswer")}</span>
                    <span className="reveal-verdicts">
                      <span role="status" className={`reveal-self ${verdictTone}`}>
                        {verdictContent}
                      </span>
                    </span>
                  </div>
                  <p className="reveal-answer">{q.choices[state.correctChoice ?? -1]}</p>
                  {state.explanation && (
                    <p className="reveal-explanation">{state.explanation}</p>
                  )}
                  {revealQuip && <p className="quip-line">{revealQuip}</p>}
                </div>

                <div className="flex items-center justify-between gap-3 px-1">
                  <h2 className="section-title">{t("scoreboard")}</h2>
                  <span className="text-xs font-semibold text-muted">
                    {t("question")} {q.index} / {q.total}
                  </span>
                </div>

                <ScoreTable
                  sortedScores={sortedScores}
                  pointsAwarded={state.pointsAwarded}
                  roster={state.roster}
                  selfId={state.selfId}
                  selfName={name}
                  you={t("you")}
                />

                <p className="answer-hint">{t("nextQuestionSoon")}</p>
              </div>
            ) : (
              /* First beat: the question stays up and the options show which
                 one was right and how the player's own pick fared. */
              <>
                <div key="reveal-question" className="card q-card">
                  {q.image && (
                    <div className="flag-frame mb-4 flex justify-center sm:justify-start">
                      <FlagImage image={q.image} size={84} />
                    </div>
                  )}
                  <p className="q-text">{q.text}</p>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 sm:gap-x-4">
                    {q.choices.map((choice, i) => {
                      const isCorrect = i === state.correctChoice;
                      const isMine = i === state.myAnswerChoice;
                      const cls = `option${isCorrect ? " is-correct" : isMine ? " is-wrong" : " is-dim"}`;
                      return (
                        <div key={i} className={cls}>
                          <span className="option-letter">{LETTERS[i]}</span>
                          <span className="min-w-0 flex-1">{choice}</span>
                          <span className="option-verdict" aria-hidden="true">
                            {isCorrect && <CheckIcon size={18} strokeWidth={3} />}
                            {isMine && !isCorrect && <CrossIcon size={16} strokeWidth={3} />}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div
                  role="status"
                  className={`feedback-pill ${verdictTone}`}
                >
                  {verdictContent}
                  {state.myAnswerCorrect && myPointsThisRound > 0 && (
                    <span
                      className="verdict-points tnum"
                      aria-label={t("pointsGained")}
                    >
                      +{myPointsThisRound}
                    </span>
                  )}
                </div>

                {state.explanation && (
                  <div className="explanation-note" role="note">
                    <b>{t("editorExplanationLabel")}</b>
                    <p>{state.explanation}</p>
                  </div>
                )}

                {state.myAnswerCorrect && streak >= 2 && (
                  <div key={`streak-${streak}`} className="streak-callout" role="status">
                    <span className="streak-callout-main">
                      <FlameIcon size={17} />
                      {streakTitle}
                    </span>
                    {streak >= 3 && (
                      <span className="streak-next">
                        {fill(t("streakNextBonus"), { mult: streakMultiplier(streak) })}
                      </span>
                    )}
                  </div>
                )}

                <p className="answer-hint" aria-live="polite">
                  {t("revealNextHint")}
                </p>
              </>
            )}
          </section>
        )}

        {/* ------------------------------------------------- finished */}
        {state.phase === "finished" && (
          <section key="finished" className="relative flex flex-col gap-4">
            <Confetti />

            <div className="rise-in text-center" style={{ "--d": "40ms" } as CSSProperties}>
              <p className="eyebrow">
                <span className="live-dot" aria-hidden="true" />
                {t("gameOver")}
              </p>
            </div>

            {champion && (
              <div className="champion-card">
                <span className="crown-badge" aria-hidden="true">
                  <CrownIcon size={28} />
                </span>
                <p className="champion-label">{t("champion")}</p>
                <div className="avatar-pop mt-2">
                  <Avatar avatar={avatarFor(champion[0], state.roster)} size={74} />
                </div>
                <p className="champion-name flex flex-wrap items-center justify-center gap-2">
                  <span>{playerName(champion[0], state.roster, state.selfId, name)}</span>
                  {champion[0] === state.selfId && <span className="self-tag">{t("you")}</span>}
                </p>
                <p className="champion-score tnum">
                  <StarIcon size={18} />
                  {champion[1]}
                  <span>{t("points")}</span>
                </p>
                {state.stats[champion[0]] && (
                  <p className="champion-stats">
                    {t("statCorrectShort")} {state.stats[champion[0]].correct} ·{" "}
                    {t("longestStreak")} {state.stats[champion[0]].longest_streak} ·{" "}
                    {fmtAvg(state.stats[champion[0]].avg_response_ms)}
                  </p>
                )}
                <ChampionTitle
                  rank={1}
                  total={sortedScores.length}
                  score={champion[1]}
                  fastest={state.hasFastestPlayer && state.fastestPlayerId === champion[0]}
                  locale={locale}
                />
              </div>
            )}

            {myRank > 0 && (
              <div
                className="finish-summary rise-in"
                role="group"
                aria-label={t("yourResult")}
                style={{ "--d": "160ms" } as CSSProperties}
              >
                <p className="finish-summary-title">{t("yourResult")}</p>
                <dl className="finish-stats finish-stats-rich">
                  <div className="finish-stat tone-accent">
                    <dt>
                      <CrownIcon size={14} />
                      {t("yourRank")}
                    </dt>
                    <dd className="tnum">
                      #{myRank}
                      <span>/{sortedScores.length}</span>
                    </dd>
                  </div>
                  <div className="finish-stat tone-mint">
                    <dt>
                      <CheckIcon size={14} strokeWidth={3.2} />
                      {t("correctAnswers")}
                    </dt>
                    <dd className="tnum">
                      {myCorrect}
                      <span>/{totalQuestions}</span>
                    </dd>
                  </div>
                  <div className="finish-stat">
                    <dt>
                      <CrossIcon size={14} strokeWidth={3.2} />
                      {t("wrongAnswers")}
                    </dt>
                    <dd className="tnum">{fmtCount(myWrong)}</dd>
                  </div>
                  <div className="finish-stat">
                    <dt>
                      <QuestionIcon size={14} />
                      {t("unanswered")}
                    </dt>
                    <dd className="tnum">{fmtCount(myUnanswered)}</dd>
                  </div>
                  <div className="finish-stat">
                    <dt>
                      <ClockIcon size={14} />
                      {t("avgResponseTime")}
                    </dt>
                    <dd className="tnum finish-stat-text">{fmtAvg(myAvgMs)}</dd>
                  </div>
                  <div className="finish-stat">
                    <dt>
                      <FlameIcon size={14} />
                      {t("longestStreak")}
                    </dt>
                    <dd className="tnum">
                      {fmtCount(myLongestStreak)}
                      {myLongestStreak !== null && myLongestStreak > 0 && (
                        <span className="finish-stat-unit">{t("streakUnit")}</span>
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            {rest.length > 0 && (
              <ul className="flex flex-col gap-2.5">
                {rest.map(([id, score], i) => {
                  const rank = i + 2;
                  const self = id === state.selfId;
                  const rowStats = state.stats[id];
                  const title = finalTitleFor(
                    rank,
                    sortedScores.length,
                    score,
                    state.hasFastestPlayer && state.fastestPlayerId === id,
                    locale
                  );
                  return (
                    <li
                      key={id}
                      className={`score-row ${self ? "is-self" : ""} ${
                        rank <= 3 ? "is-podium" : ""
                      }`}
                      style={{ animation: `riseSm 0.42s var(--ease-spring) ${0.16 + i * 0.07}s both` }}
                    >
                      <span className="rank tnum">{rank}</span>
                      <Avatar avatar={avatarFor(id, state.roster)} size={34} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate font-semibold">
                            {playerName(id, state.roster, state.selfId, name)}
                          </span>
                          {self && <span className="self-tag">{t("you")}</span>}
                        </span>
                        <span className="title-line">
                          <i className={`title-dot tone-${title.tone}`} aria-hidden="true" />
                          <span className="truncate">{title.title}</span>
                        </span>
                        {rowStats && (
                          <span className="score-row-sub">
                            {t("statCorrectShort")} {rowStats.correct} ·{" "}
                            {t("statWrongShort")} {rowStats.wrong} ·{" "}
                            {t("statSkipShort")} {rowStats.unanswered} ·{" "}
                            {fmtAvg(rowStats.avg_response_ms)}
                          </span>
                        )}
                      </span>
                      <span className="score-total tnum">{score}</span>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="finish-actions mt-2">
              {isHost ? (
                <button
                  type="button"
                  className="stock stock-primary"
                  onClick={() => void handleRematch()}
                  disabled={rematching}
                >
                  {rematching ? (
                    <span className="spinner" aria-hidden="true" />
                  ) : (
                    <RefreshIcon size={17} />
                  )}
                  {t("playAgain")}
                </button>
              ) : (
                <div className="host-wait" role="status">
                  <span className="host-wait-dot" aria-hidden="true" />
                  <span>{t("waitingForHostRematch")}</span>
                </div>
              )}
              <button
                type="button"
                className="stock"
                onClick={() => void handleShareResult()}
              >
                {copied === "result" ? (
                  <CheckIcon size={17} />
                ) : (
                  <ShareIcon size={17} />
                )}
                {copied === "result" ? t("copied") : t("shareResult")}
              </button>
              <Link href="/#masa-kur" className="stock">
                <PlusIcon size={17} />
                {t("createNewRoom")}
              </Link>
              <button
                type="button"
                className="stock"
                onClick={() => router.push("/")}
              >
                <HomeIcon size={17} />
                {t("backToHome")}
              </button>
            </div>
            {!isHost && <p className="host-hint">{t("hostOnlyRematch")}</p>}
            {authConfigured && !user && (
              <div className="guest-cta">
                <span>{t("guestCta")}</span>
                <Link href="/register" className="stock stock-sm stock-primary">
                  {t("guestCtaButton")}
                </Link>
              </div>
            )}
            {actionError && (
              <p className="error-note" role="alert">
                {actionError}
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function ChampionTitle({
  rank,
  total,
  score,
  fastest,
  locale,
}: {
  rank: number;
  total: number;
  score: number;
  fastest: boolean;
  locale: "tr" | "en";
}) {
  const title = finalTitleFor(rank, total, score, fastest, locale);
  return <span className="title-chip">{title.title}</span>;
}

function ScoreTable({
  sortedScores,
  pointsAwarded,
  roster,
  selfId,
  selfName,
  you,
}: {
  sortedScores: [string, number][];
  pointsAwarded: Record<string, number>;
  roster: Player[];
  selfId: string | null;
  selfName: string;
  you: string;
}) {
  const { t } = useLocale();
  // Previous totals (before this question's award) give the previous ranking,
  // so each row can show whether this answer moved the player up or down.
  const previousOrder = [...sortedScores]
    .sort(
      (a, b) =>
        b[1] - (pointsAwarded[b[0]] ?? 0) - (a[1] - (pointsAwarded[a[0]] ?? 0))
    )
    .map(([id]) => id);

  return (
    <ul className="flex flex-col gap-2.5">
      {sortedScores.map(([id, score], i) => {
        const self = id === selfId;
        const delta = previousOrder.indexOf(id) - i;
        return (
          <li
            key={id}
            className={`score-row ${self ? "is-self" : ""}`}
            style={{ animation: `riseSm 0.4s var(--ease-spring) ${i * 0.07}s both` }}
          >
            <span className={`rank tnum ${i === 0 ? "is-first" : ""}`}>{i + 1}</span>
            <Avatar avatar={avatarFor(id, roster)} size={34} />
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              <span className="truncate font-semibold">
                {playerName(id, roster, selfId, selfName)}
              </span>
              {self && <span className="self-tag">{you}</span>}
              {delta !== 0 && (
                <span
                  className={`rank-delta ${delta > 0 ? "is-up" : "is-down"}`}
                  aria-label={fill(delta > 0 ? t("rankUpLabel") : t("rankDownLabel"), {
                    n: Math.abs(delta),
                  })}
                >
                  <span aria-hidden="true">
                    {delta > 0 ? "▲" : "▼"}
                    {Math.abs(delta)}
                  </span>
                </span>
              )}
            </span>
            <AnimatedScore
              previousTotal={score - (pointsAwarded[id] ?? 0)}
              newTotal={score}
              pointsThisRound={pointsAwarded[id]}
            />
          </li>
        );
      })}
    </ul>
  );
}

export default function RoomPage() {
  return (
    <Suspense
      fallback={
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
          <div className="card flex flex-col items-center gap-5 px-8 py-12">
            <BrandMark size={54} className="loading-mark" />
            <p className="connecting-text">Yükleniyor...</p>
          </div>
        </div>
      }
    >
      <RoomScreen />
    </Suspense>
  );
}
