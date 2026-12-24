"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, type TranslationKey } from "@/lib/i18n";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { categoryLabel } from "@/lib/categories";
import {
  deriveProgression,
  fetchMySoloResults,
  mergeSoloResults,
  readLocalSoloResults,
  type CloudSoloRow,
  type SoloResultInput,
} from "@/lib/progression";
import { CheckIcon, ClockIcon, FlameIcon, PlayIcon, StarIcon, TrophyIcon } from "./icons";

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

interface AchievementDef {
  id: string;
  titleKey: TranslationKey;
  descKey: TranslationKey;
  current: number;
  target: number;
}

export function ProgressionPanel({
  multiplayerPoints,
  multiplayerGames,
}: {
  multiplayerPoints: number;
  multiplayerGames: number;
}) {
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const [solo, setSolo] = useState<SoloResultInput[] | null>(null);

  useEffect(() => {
    let active = true;
    const local = readLocalSoloResults();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSolo(local);
      return;
    }
    void fetchMySoloResults(supabase, user.id).then((result) => {
      if (!active) return;
      setSolo(mergeSoloResults(local, result.rows as CloudSoloRow[], result.available));
    });
    return () => {
      active = false;
    };
  }, [user]);

  const progression = useMemo(
    () => deriveProgression(solo ?? [], multiplayerPoints),
    [solo, multiplayerPoints]
  );

  const achievements = useMemo<AchievementDef[]>(() => {
    const results = solo ?? [];
    const perfect = results.some((r) => r.total > 0 && r.correct >= r.total && r.wrong === 0);
    const bestStreak = results.reduce((max, r) => Math.max(max, r.bestStreak), 0);
    return [
      {
        id: "soloFirst",
        titleKey: "achSoloFirst",
        descKey: "achSoloFirstDesc",
        current: Math.min(progression.soloGames, 1),
        target: 1,
      },
      {
        id: "solo10",
        titleKey: "achSolo10",
        descKey: "achSolo10Desc",
        current: Math.min(progression.soloGames, 10),
        target: 10,
      },
      {
        id: "daily3",
        titleKey: "achDaily3",
        descKey: "achDaily3Desc",
        current: Math.min(progression.bestDailyStreak, 3),
        target: 3,
      },
      {
        id: "daily7",
        titleKey: "achDaily7",
        descKey: "achDaily7Desc",
        current: Math.min(progression.bestDailyStreak, 7),
        target: 7,
      },
      {
        id: "solo100",
        titleKey: "achSolo100",
        descKey: "achSolo100Desc",
        current: Math.min(progression.totalCorrect, 100),
        target: 100,
      },
      {
        id: "multi10",
        titleKey: "achMulti10",
        descKey: "achMulti10Desc",
        current: Math.min(multiplayerGames, 10),
        target: 10,
      },
      {
        id: "perfect",
        titleKey: "achPerfect",
        descKey: "achPerfectDesc",
        current: perfect ? 1 : 0,
        target: 1,
      },
      {
        id: "streak10",
        titleKey: "achStreak10",
        descKey: "achStreak10Desc",
        current: Math.min(bestStreak, 10),
        target: 10,
      },
    ];
  }, [multiplayerGames, progression, solo]);

  const earned = achievements.filter((item) => item.current >= item.target).length;
  const numberFormatter = useMemo(
    () => new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US"),
    [locale]
  );

  if (solo === null) {
    return (
      <section className="card prog-panel" aria-busy="true">
        <p className="auth-hint">{t("loading")}</p>
      </section>
    );
  }

  return (
    <section className="card prog-panel" aria-labelledby="progression-title">
      <div className="prog-head">
        <div className="min-w-0">
          <p className="eyebrow">
            <StarIcon size={14} />
            {t("profileProgressTitle")}
          </p>
          <h2 id="progression-title" className="section-title mt-2 text-2xl">
            {fill(t("levelLabel"), { n: progression.level })} ·{" "}
            {t(progression.levelTitleKey)}
          </h2>
        </div>
        <span className="prog-xp-badge tnum">
          <b>{numberFormatter.format(progression.xp)}</b> {t("profileXp")}
        </span>
      </div>

      <div
        className="prog-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progression.levelPercent}
        aria-label={t("profileProgressTitle")}
      >
        <span style={{ width: `${progression.levelPercent}%` }} />
      </div>
      <p className="prog-next tnum">
        {fill(t("profileNextLevel"), {
          n: Math.max(0, progression.nextLevelXp - progression.xp),
        })}
      </p>
      <p className="prog-breakdown tnum">
        {fill(t("profileXpBreakdown"), {
          solo: progression.soloXp,
          multi: progression.multiplayerXp,
        })}
      </p>

      <div className="prog-stats">
        <div>
          <b className="tnum">{numberFormatter.format(progression.soloGames)}</b>
          <span>{t("profileSoloGames")}</span>
        </div>
        <div>
          <b className="tnum">
            <FlameIcon size={15} /> {progression.dailyStreak}
          </b>
          <span>{t("profileDailyStreak")}</span>
        </div>
        <div>
          <b className="tnum">{progression.bestDailyStreak}</b>
          <span>{t("profileBestDailyStreak")}</span>
        </div>
        <div>
          <b>{progression.favoriteCategory ? categoryLabel(progression.favoriteCategory, locale) : "—"}</b>
          <span>{t("profileFavoriteCategory")}</span>
        </div>
      </div>

      <div className="prog-daily">
        {progression.todayDailyDone ? (
          <p className="auth-notice is-ok" role="status">
            <CheckIcon size={15} strokeWidth={3} />
            {t("profileTodayDailyDone")}
          </p>
        ) : (
          <Link href="/daily" className="stock stock-primary stock-sm">
            <ClockIcon size={15} />
            {t("profileTodayDailyOpen")}
          </Link>
        )}
        <Link href="/quizzes" className="stock stock-sm">
          <PlayIcon size={15} />
          {t("libraryTitle")}
        </Link>
      </div>

      <div className="prog-ach-head">
        <h3 className="section-title text-lg">{t("achievementsTitle")}</h3>
        <span className="history-count tnum">
          {earned}/{achievements.length}
        </span>
      </div>
      <ul className="achievement-grid">
        {achievements.map((item) => {
          const unlocked = item.current >= item.target;
          return (
            <li
              key={item.id}
              className={`achievement-card${unlocked ? " is-earned" : ""}`}
            >
              <span className="achievement-mark" aria-hidden="true">
                {unlocked ? (
                  <TrophyIcon size={15} />
                ) : (
                  <span className="achievement-lock-dot" />
                )}
              </span>
              <span className="achievement-body">
                <b className="achievement-name">{t(item.titleKey)}</b>
                <span className="achievement-desc">{t(item.descKey)}</span>
                <span className="achievement-progress tnum">
                  {unlocked
                    ? t("achievementsUnlocked")
                    : `${t("achievementsLocked")} · ${item.current}/${item.target}`}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
