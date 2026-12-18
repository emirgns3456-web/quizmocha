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
  score: number;
  questions: number;
  played_at: string;
}

type LoadState = "loading" | "ready" | "error";

/**
 * Top 100 leaderboard, backed by the public `top_scores` view from
 * supabase/migrations/0003_top100.sql (each player's best single game).
 * Without Supabase env vars it explains guest mode instead of breaking.
 */
export function Top100Content() {
  const { configured, profile } = useAuth();
  const { locale, t } = useLocale();
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [state, setState] = useState<LoadState>(configured ? "loading" : "ready");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!configured) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    let active = true;

    void supabase
      .from("top_scores")
      .select("rank, username, avatar, score, questions, played_at")
      .order("rank", { ascending: true })
      .limit(100)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.warn("QuizMocha: leaderboard could not be loaded", error.message);
          setRows([]);
          setState("error");
          return;
        }
        setRows(((data as LeaderRow[] | null) ?? []).slice(0, 100));
        setState("ready");
      });

    return () => {
      active = false;
    };
  }, [configured, reloadTick]);

  const numberFormatter = useMemo(
    () => new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US"),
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

  return (
    <AuthShell title={t("top100Title")} subtitle={t("top100Subtitle")}>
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
          <p className="leader-note">{t("top100RankNote")}</p>
          <ol className="leader-board" aria-label={t("top100Title")}>
            {rows.map((row) => {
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
                  </span>
                  <span className="leader-score tnum">
                    {numberFormatter.format(row.score)}
                    <small>{t("points")}</small>
                  </span>
                </li>
              );
            })}
          </ol>
          <Link
            href="/#masa-kur"
            className="stock stock-primary mt-5 w-full text-lg"
          >
            {t("footerStart")}
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
