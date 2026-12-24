"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "./AuthShell";
import { BrandMark } from "./BrandMark";
import { CheckIcon, CrossIcon } from "./icons";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  deriveAchievements,
  deriveGameStats,
  fetchGameHistory,
  type GameHistoryRow,
} from "@/lib/gameHistory";
import { useLocale } from "@/lib/i18n";

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

/**
 * Full saved-game history + stats + achievements. Everything is derived from
 * the signed-in user's real game_results rows; if migration 0004 has not been
 * applied yet, the richer columns are simply shown as unavailable.
 */
export function HistoryContent() {
  const router = useRouter();
  const { configured, loading, user, profile } = useAuth();
  const { locale, t } = useLocale();
  const [rows, setRows] = useState<GameHistoryRow[]>([]);
  const [rich, setRich] = useState(false);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const loadingRows = Boolean(user && loadedFor !== user.id);

  useEffect(() => {
    if (configured && !loading && !user) {
      router.replace("/login?next=%2Fhistory");
    }
  }, [configured, loading, user, router]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    let active = true;

    void fetchGameHistory(supabase, user.id).then((result) => {
      if (!active) return;
      if (result.error) {
        console.warn("QuizMocha: game history could not be loaded", result.error);
        setRows([]);
        setLoadError(true);
      } else {
        setRows(result.rows);
        setRich(result.rich);
      }
      setLoadedFor(user.id);
    });

    return () => {
      active = false;
    };
  }, [user, reloadTick]);

  const stats = useMemo(() => deriveGameStats(rows), [rows]);
  const achievements = useMemo(
    () => deriveAchievements(stats, rows),
    [stats, rows]
  );
  const earnedCount = achievements.filter((item) => item.earned).length;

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
  const decimalFormatter = useMemo(
    () =>
      new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }),
    [locale]
  );
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    [locale]
  );

  const dash = t("statUnavailable");
  const fmtAvg = (ms: number | null) =>
    ms === null ? dash : fill(t("avgResponseValue"), { s: decimalFormatter.format(ms / 1000) });

  if (!configured) {
    return (
      <AuthShell wide title={t("historyTitle")} subtitle={t("historySubtitle")}>
        <p className="auth-notice">{t("authNotConfigured")}</p>
      </AuthShell>
    );
  }

  if (loading || !user) {
    return (
      <AuthShell wide title={t("historyTitle")}>
        <div className="auth-wait" role="status">
          <BrandMark size={44} className="loading-mark" />
          <span>{t("loading")}</span>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell wide title={t("historyTitle")} subtitle={t("historySubtitle")}>
      <div className="flex flex-col gap-5">
        {loadError ? (
          <div className="auth-form">
            <p className="auth-notice" role="alert">
              {t("historyLoadError")}
            </p>
            <button
              type="button"
              className="stock w-full"
              onClick={() => {
                setLoadError(false);
                setLoadedFor(null);
                setReloadTick((n) => n + 1);
              }}
            >
              {t("retry")}
            </button>
          </div>
        ) : loadingRows ? (
          <div className="auth-wait" role="status">
            <BrandMark size={36} className="loading-mark" />
            <span>{t("loading")}</span>
          </div>
        ) : (
          <>
            <section aria-label={t("accountStatsLabel")}>
              <div className="account-stats history-stats">
                <div className="stat-tile">
                  <b className="tnum">{numberFormatter.format(stats.games)}</b>
                  <span>{t("gamesPlayed")}</span>
                </div>
                <div className="stat-tile">
                  <b className="tnum">{numberFormatter.format(stats.best)}</b>
                  <span>{t("bestScore")}</span>
                </div>
                <div className="stat-tile">
                  <b className="tnum">{numberFormatter.format(stats.total)}</b>
                  <span>{t("totalPoints")}</span>
                </div>
                <div className="stat-tile">
                  <b className="tnum">
                    {rich && stats.rankedGames > 0
                      ? numberFormatter.format(stats.wins)
                      : dash}
                  </b>
                  <span>{t("wins")}</span>
                </div>
                <div className="stat-tile">
                  <b className="tnum">
                    {rich && stats.winRate !== null
                      ? percentFormatter.format(stats.winRate)
                      : dash}
                  </b>
                  <span>{t("winRate")}</span>
                </div>
                <div className="stat-tile">
                  <b className="tnum">
                    {rich && stats.accuracy !== null
                      ? percentFormatter.format(stats.accuracy)
                      : dash}
                  </b>
                  <span>{t("accuracy")}</span>
                </div>
              </div>
            </section>

            <section aria-labelledby="achievements-title">
              <div className="history-section-head">
                <div>
                  <h2 id="achievements-title" className="section-title">
                    {t("achievementsTitle")}
                  </h2>
                  <p className="auth-hint">{t("achievementsSubtitle")}</p>
                </div>
                <span className="history-count tnum" aria-label={t("achievementsTitle")}>
                  {earnedCount}/{achievements.length}
                </span>
              </div>
              <ul className="achievement-grid">
                {achievements.map((item) => (
                  <li
                    key={item.id}
                    className={`achievement-card${item.earned ? " is-earned" : ""}`}
                  >
                    <span className="achievement-mark" aria-hidden="true">
                      {item.earned ? (
                        <CheckIcon size={16} strokeWidth={3.2} />
                      ) : (
                        <CrossIcon size={14} strokeWidth={3} />
                      )}
                    </span>
                    <span className="achievement-body">
                      <b className="achievement-name">{t(item.titleKey)}</b>
                      <span className="achievement-desc">{t(item.descKey)}</span>
                      <span className="achievement-progress tnum">
                        {item.earned
                          ? t("achievementEarned")
                          : fill(t("achievementProgress"), {
                              current: item.current,
                              target: item.target,
                            })}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="history-list-title">
              <div className="history-section-head">
                <h2 id="history-list-title" className="section-title">
                  {fill(t("historyGamesUnit"), { n: stats.games })}
                </h2>
                <span className="history-count">
                  {profile?.username}
                </span>
              </div>
              {rows.length === 0 ? (
                <div className="auth-form mt-3">
                  <p className="auth-notice">{t("historyEmpty")}</p>
                  <Link href="/#masa-kur" className="stock stock-primary w-full">
                    {t("footerStart")}
                  </Link>
                </div>
              ) : (
                <ul className="history-list">
                  {rows.map((row) => {
                    const hasSummary =
                      rich &&
                      (typeof row.correct === "number" ||
                        typeof row.best_streak === "number" ||
                        typeof row.avg_ms === "number");
                    return (
                      <li key={row.id} className="game-row history-row">
                        <span className="game-row-code tnum">{row.room_code}</span>
                        <span className="history-row-main">
                          <span className="game-row-score tnum">
                            {numberFormatter.format(row.score)} {t("points")}
                          </span>
                          <span className="game-row-date">
                            {dateFormatter.format(new Date(row.played_at))} ·{" "}
                            {row.questions} {t("questions")}
                          </span>
                          {hasSummary && (
                            <span className="history-row-stats tnum">
                              <span>
                                {t("statCorrectShort")} {row.correct ?? dash}
                              </span>
                              <span>
                                {t("statWrongShort")} {row.wrong ?? dash}
                              </span>
                              <span>
                                {t("statSkipShort")} {row.unanswered ?? dash}
                              </span>
                              <span>
                                {t("longestStreak")} {row.best_streak ?? dash}
                              </span>
                              <span>
                                {t("avgResponseTime")} {fmtAvg(row.avg_ms ?? null)}
                              </span>
                            </span>
                          )}
                        </span>
                        <span className="history-rank tnum">
                          {typeof row.rank === "number" ? (
                            <>
                              <small>{t("historyRankLabel")}</small>#{row.rank}
                              {typeof row.players === "number" ? `/${row.players}` : ""}
                            </>
                          ) : (
                            <small>{t("historyNoRank")}</small>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Link href="/account" className="stock w-full">
            {t("account")}
          </Link>
          <Link href="/" className="stock stock-primary w-full">
            {t("backToHome")}
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
