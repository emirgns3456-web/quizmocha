"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AuthShell } from "./AuthShell";
import { Avatar } from "./Avatar";
import { BrandMark } from "./BrandMark";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLocale } from "@/lib/i18n";

interface LeaderRow {
  rank: number;
  username: string;
  avatar: string;
  /** Best single-game score (the leaderboard's ranking metric). */
  score: number;
  questions: number;
  played_at: string;
  /** Added by migration 0004; absent on older views. */
  games_played?: number | null;
  wins?: number | null;
  win_rate?: number | null;
  total_points?: number | null;
}

type LoadState = "loading" | "ready" | "error";

const BASE_COLUMNS = "rank, username, avatar, score, questions, played_at";
const FULL_COLUMNS = `${BASE_COLUMNS}, games_played, wins, win_rate, total_points`;

/**
 * Top 100 leaderboard, backed by the public `top_scores` view
 * (supabase/migrations/0003_top100.sql + 0004_top100_stats_and_reports.sql).
 * Ranking is each player's best single game. Migration 0004 adds real
 * aggregates (games played, wins, win rate, total points); until it is
 * applied the board still works with the original columns and shows "—" for
 * the new stats instead of inventing values.
 */
export function Top100Content({ compact = false }: { compact?: boolean } = {}) {
  const { configured, profile } = useAuth();
  const { locale, t } = useLocale();
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [ownRank, setOwnRank] = useState<LeaderRow | null>(null);
  const [state, setState] = useState<LoadState>(configured ? "loading" : "ready");
  const [reloadTick, setReloadTick] = useState(0);
  const [statsAvailable, setStatsAvailable] = useState(true);

  useEffect(() => {
    if (!configured) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    let active = true;

    void (async () => {
      type QueryResult = {
        data: LeaderRow[] | null;
        error: { message: string } | null;
      };
      const fetchBoard = async (columns: string): Promise<QueryResult> =>
        (await supabase
          .from("top_scores")
          .select(columns)
          .order("rank", { ascending: true })
          .limit(compact ? 10 : 100)) as unknown as QueryResult;

      let usedFull = true;
      let board = await fetchBoard(FULL_COLUMNS);
      if (board.error) {
        // Before migration 0004 the aggregate columns don't exist yet.
        usedFull = false;
        board = await fetchBoard(BASE_COLUMNS);
      }

      if (!active) return;
      if (board.error) {
        console.warn("QuizMocha: leaderboard could not be loaded", board.error.message);
        setRows([]);
        setOwnRank(null);
        setState("error");
        return;
      }

      const loaded = (board.data ?? []).slice(0, compact ? 10 : 100);
      setRows(loaded);
      setStatsAvailable(usedFull);
      setState("ready");

      // Locate the signed-in player's own row. If they are inside the top
      // 100 it is already in `loaded`; otherwise the view (unlimited since
      // 0004) can report their real rank.
      const username = profile?.username?.trim();
      if (!username) {
        setOwnRank(null);
        return;
      }
      const inBoard = loaded.find(
        (row) => row.username.toLowerCase() === username.toLowerCase()
      );
      if (inBoard) {
        setOwnRank(inBoard);
        return;
      }
      const fetchOwn = async (columns: string): Promise<LeaderRow | null> => {
        const result = (await supabase
          .from("top_scores")
          .select(columns)
          .eq("username", username)
          .limit(1)
          .maybeSingle()) as unknown as {
          data: LeaderRow | null;
          error: { message: string } | null;
        };
        if (result.error) {
          console.warn("QuizMocha: own rank could not be loaded", result.error.message);
          return null;
        }
        return result.data;
      };
      let own = await fetchOwn(usedFull ? FULL_COLUMNS : BASE_COLUMNS);
      if (own === null && usedFull) {
        own = await fetchOwn(BASE_COLUMNS);
      }
      if (!active) return;
      setOwnRank(own);
    })();

    return () => {
      active = false;
    };
  }, [configured, reloadTick, profile?.username, compact]);

  const numberFormatter = useMemo(
    () => new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US"),
    [locale]
  );
  const percentFormatter = useMemo(
    () =>
      new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US", {
        style: "percent",
        maximumFractionDigits: 0,
      }),
    [locale]
  );
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
        day: "numeric",
        month: "short",
      }),
    [locale]
  );

  const dash = t("statUnavailable");
  const fmtInt = (value: number | null | undefined) =>
    value === null || value === undefined ? dash : numberFormatter.format(value);
  const fmtPercent = (value: number | null | undefined) =>
    value === null || value === undefined ? dash : percentFormatter.format(value);

  function statSummary(row: LeaderRow) {
    return [
      `${fmtInt(row.games_played)} ${t("gamesPlayed")}`,
      // win_rate is null until at least one game has a recorded rank, so
      // wins are shown as unavailable rather than as a misleading zero.
      `${row.win_rate === null || row.win_rate === undefined ? dash : fmtInt(row.wins)} ${t("wins")}`,
      `${fmtPercent(row.win_rate)} ${t("winRate")}`,
      `${fmtInt(row.total_points)} ${t("totalPoints")}`,
    ].join(" · ");
  }

  const boardContent = (
    <>
      {!configured ? (
        <div className="auth-form">
          <p className="auth-notice">{t("top100NotConfigured")}</p>
          <Link href="/#masa-kur" className="stock stock-primary w-full text-lg">
            {t("footerStart")}
          </Link>
        </div>
      ) : state === "loading" ? (
        <div className="auth-wait" role="status">
          <BrandMark size={44} className="loading-mark" />
          <span>{t("loading")}</span>
        </div>
      ) : state === "error" ? (
        <div className="auth-form">
          <p className="auth-notice" role="alert">
            {t("top100LoadError")}
          </p>
          <button
            type="button"
            className="stock w-full"
            onClick={() => {
              setState("loading");
              setReloadTick((n) => n + 1);
            }}
          >
            {t("retry")}
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="auth-form">
          <p className="auth-notice">{t("top100Empty")}</p>
          <Link href="/#masa-kur" className="stock stock-primary w-full text-lg">
            {t("footerStart")}
          </Link>
        </div>
      ) : (
        <div>
          {profile && (
            <section
              className={`leader-you${ownRank ? "" : " is-unranked"}`}
              aria-label={t("top100YourRank")}
            >
              <p className="leader-you-label">{t("top100YourRank")}</p>
              {ownRank ? (
                <>
                  <p className="leader-you-main">
                    <span className="leader-you-rank tnum">#{ownRank.rank}</span>
                    <span className="leader-you-name">{ownRank.username}</span>
                  </p>
                  <p className="leader-you-meta tnum">
                    {fmtInt(ownRank.score)} {t("bestScore")} · {statSummary(ownRank)}
                  </p>
                </>
              ) : (
                <p className="leader-you-meta">{t("top100NotRanked")}</p>
              )}
            </section>
          )}
          <p className="leader-note">
            {t("top100RankNote")}
            {statsAvailable && !compact && (
              <>
                {" "}
                {t("leaderDetailStats")}.
              </>
            )}
          </p>
          <ol
            className={`leader-board${compact ? " leader-board-compact" : ""}`}
            aria-label={t("top100Title")}
          >
            {(compact ? rows.slice(0, 10) : rows).map((row) => {
              const isMe =
                !!profile &&
                profile.username.toLowerCase() === row.username.toLowerCase();
              const podium = row.rank <= 3 ? ` is-podium is-top${row.rank}` : "";
              return (
                <li
                  key={`${row.rank}-${row.username}`}
                  className={`leader-row${podium}${isMe ? " is-me" : ""}`}
                >
                  <span className="leader-rank tnum">{row.rank}</span>
                  <Avatar avatar={row.avatar} size={36} />
                  <span className="leader-who">
                    <span className="leader-name">
                      <span className="leader-name-text">{row.username}</span>
                      {isMe && <em className="leader-me">{t("you")}</em>}
                    </span>
                    <span className="leader-meta">
                      {row.questions} {t("questions")} ·{" "}
                      {dateFormatter.format(new Date(row.played_at))}
                    </span>
                    {statsAvailable && !compact && (
                      <span className="leader-stats tnum">{statSummary(row)}</span>
                    )}
                  </span>
                  <span className="leader-score tnum">
                    {numberFormatter.format(row.score)}
                    <small>{t("bestScore")}</small>
                  </span>
                </li>
              );
            })}
          </ol>
          <Link
            href={compact ? "/top100" : "/#masa-kur"}
            className="stock stock-primary mt-5 w-full text-lg"
          >
            {compact ? t("top100HomeCta") : t("footerStart")}
          </Link>
        </div>
      )}
    </>
  );

  if (compact) {
    return (
      <section
        id="top100"
        className="relative z-10 mx-auto w-full max-w-6xl scroll-mt-6 px-4 pb-12 sm:px-8 sm:pb-16"
        aria-labelledby="home-leaderboard-title"
      >
        <div className="card home-top100-card p-4 sm:p-7 lg:p-8">
          <p className="eyebrow">
            <span className="live-dot" aria-hidden="true" />
            {t("top100HomeEyebrow")}
          </p>
          <h2
            id="home-leaderboard-title"
            className="section-title mt-2 text-2xl sm:text-[1.7rem]"
          >
            {t("top100Title")}
          </h2>
          <p className="mb-5 mt-1.5 text-sm font-medium leading-relaxed text-ink-2 sm:text-base">
            {t("top100Subtitle")}
          </p>
          {boardContent}
        </div>
      </section>
    );
  }

  return (
    <AuthShell title={t("top100Title")} subtitle={t("top100Subtitle")}>
      {boardContent}
    </AuthShell>
  );
}
