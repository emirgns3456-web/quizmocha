"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

export const SOLO_LOCAL_KEY = "quizmocha:solo-history:v1";

export type SoloMode = "standard" | "daily" | "speed" | "survival";

export interface SoloResultInput {
  mode: SoloMode;
  quizSlug: string;
  score: number;
  correct: number;
  wrong: number;
  total: number;
  bestStreak: number;
  xp: number;
  dailyDate?: string;
}

export interface LocalSoloResult extends SoloResultInput {
  id: string;
  playedAt: string;
  /** Set once the result is confirmed in the signed-in cloud history. */
  synced?: boolean;
  /** Cloud row id when the result was saved to Supabase. */
  cloudId?: string;
}

export interface CloudSoloRow {
  id: string;
  mode: SoloMode;
  quiz_slug: string;
  score: number;
  correct: number;
  wrong: number;
  total: number;
  best_streak: number;
  xp: number;
  daily_date: string | null;
  played_at: string;
}

export function todayUtcDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function readLocalSoloResults(): LocalSoloResult[] {
  try {
    const raw = localStorage.getItem(SOLO_LOCAL_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is LocalSoloResult =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as LocalSoloResult).id === "string" &&
          typeof (item as LocalSoloResult).score === "number"
      )
      .slice(0, 200);
  } catch {
    return [];
  }
}

export function saveLocalSoloResult(result: SoloResultInput): LocalSoloResult {
  const entry: LocalSoloResult = {
    ...result,
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    playedAt: new Date().toISOString(),
  };
  try {
    const existing = readLocalSoloResults();
    localStorage.setItem(
      SOLO_LOCAL_KEY,
      JSON.stringify([entry, ...existing].slice(0, 200))
    );
  } catch {
    // Storage may be unavailable in private modes; the round still finishes.
  }
  return entry;
}

export interface RecordSoloOutcome {
  local: LocalSoloResult;
  cloud: "saved" | "duplicate" | "skipped" | "failed";
}

/** Flags the local copy of a round as present in the cloud history. */
function markLocalSoloSynced(id: string, cloudId?: string): void {
  try {
    const existing = readLocalSoloResults();
    const next = existing.map((entry) =>
      entry.id === id
        ? { ...entry, synced: true, ...(cloudId ? { cloudId } : {}) }
        : entry
    );
    localStorage.setItem(SOLO_LOCAL_KEY, JSON.stringify(next.slice(0, 200)));
  } catch {
    // Storage may be unavailable in private modes; nothing to update.
  }
}

/**
 * Saves a finished solo round locally and, when signed in, to Supabase.
 * The daily challenge can only be recorded once per user per UTC day; a
 * duplicate insert is treated as already recorded rather than an error.
 */
export async function recordSoloResult(
  supabase: SupabaseClient | null,
  userId: string | null | undefined,
  result: SoloResultInput
): Promise<RecordSoloOutcome> {
  const local = saveLocalSoloResult(result);
  if (!supabase || !userId) return { local, cloud: "skipped" };

  const payload: Record<string, unknown> = {
    user_id: userId,
    mode: result.mode,
    quiz_slug: /^[a-z0-9-]{2,32}$/.test(result.quizSlug) ? result.quizSlug : "mixed",
    score: Math.max(0, Math.min(100000, Math.round(result.score))),
    correct: Math.max(0, Math.min(500, Math.round(result.correct))),
    wrong: Math.max(0, Math.min(500, Math.round(result.wrong))),
    total: Math.max(1, Math.min(500, Math.round(result.total))),
    best_streak: Math.max(0, Math.min(500, Math.round(result.bestStreak))),
    xp: Math.max(0, Math.min(10000, Math.round(result.xp))),
  };
  if (result.mode === "daily" && result.dailyDate) {
    payload.daily_date = result.dailyDate;
  }
  try {
    const { data, error } = await supabase
      .from("solo_results")
      .insert(payload)
      .select("id");
    if (!error) {
      const rawRow: unknown = Array.isArray(data) ? data[0] : data;
      const cloudId =
        rawRow && typeof rawRow === "object" && typeof (rawRow as { id?: unknown }).id === "string"
          ? ((rawRow as { id: string }).id)
          : undefined;
      markLocalSoloSynced(local.id, cloudId);
      return {
        local: { ...local, synced: true, ...(cloudId ? { cloudId } : {}) },
        cloud: "saved",
      };
    }
    if ((error as { code?: string }).code === "23505") {
      // The cloud already holds the daily result; mark the local copy synced so
      // progression does not count the same day twice.
      markLocalSoloSynced(local.id);
      return { local: { ...local, synced: true }, cloud: "duplicate" };
    }
    return { local, cloud: "failed" };
  } catch {
    return { local, cloud: "failed" };
  }
}

export async function fetchMySoloResults(
  supabase: SupabaseClient,
  userId: string
): Promise<{ rows: CloudSoloRow[]; available: boolean; error: string | null }> {
  const { data, error } = await supabase
    .from("solo_results")
    .select("id, mode, quiz_slug, score, correct, wrong, total, best_streak, xp, daily_date, played_at")
    .eq("user_id", userId)
    .order("played_at", { ascending: false })
    .limit(500);
  if (error) {
    const code = (error as { code?: string }).code ?? "";
    const missing = code === "42P01" || code === "PGRST205";
    // Missing table or a failed read: fall back to local history so no
    // progress disappears while the cloud is unavailable.
    return { rows: [], available: false, error: missing ? null : error.message };
  }
  return { rows: (data as unknown as CloudSoloRow[] | null) ?? [], available: true, error: null };
}

/**
 * Cards/progress merge local rounds with cloud rounds (signed-in). When the
 * cloud read succeeded, local copies already confirmed in Supabase are skipped
 * so the same round is never counted twice; unsynced local guest rounds are
 * still included. When the cloud is unavailable every local round counts.
 */
export function mergeSoloResults(
  local: LocalSoloResult[],
  cloud: CloudSoloRow[],
  cloudAvailable = true
): SoloResultInput[] {
  const seen = new Set<string>();
  const out: SoloResultInput[] = [];
  for (const row of cloud) {
    const key = `${row.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      mode: row.mode,
      quizSlug: row.quiz_slug,
      score: row.score,
      correct: row.correct,
      wrong: row.wrong,
      total: row.total,
      bestStreak: row.best_streak,
      xp: row.xp,
      dailyDate: row.daily_date ?? undefined,
    });
  }
  const cloudIds = new Set(cloud.map((row) => row.id));
  for (const row of local) {
    if (cloudAvailable && (row.synced || (row.cloudId && cloudIds.has(row.cloudId)))) {
      continue;
    }
    out.push(row);
  }
  return out;
}

export interface Progression {
  xp: number;
  soloXp: number;
  multiplayerXp: number;
  level: number;
  levelTitleKey: "levelNovice" | "levelRegular" | "levelQuizzer" | "levelExpert" | "levelMaster";
  levelProgressXp: number;
  levelSpanXp: number;
  levelPercent: number;
  nextLevelXp: number;
  soloGames: number;
  dailyStreak: number;
  bestDailyStreak: number;
  todayDailyDone: boolean;
  totalCorrect: number;
  bestSoloScore: number;
  favoriteCategory: string | null;
}

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return (150 * (level - 1) * level) / 2;
}

export function levelForXp(xp: number): number {
  let level = 1;
  while (level < 99 && xpForLevel(level + 1) <= xp) level += 1;
  return level;
}

export function levelTitle(level: number): Progression["levelTitleKey"] {
  if (level >= 20) return "levelMaster";
  if (level >= 12) return "levelExpert";
  if (level >= 7) return "levelQuizzer";
  if (level >= 3) return "levelRegular";
  return "levelNovice";
}

function dateBefore(date: string, days: number): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() - days);
  return parsed.toISOString().slice(0, 10);
}

export function computeDailyStreak(dates: Set<string>, today: string): {
  streak: number;
  best: number;
  todayDone: boolean;
} {
  const sorted = [...dates].sort();
  let best = 0;
  let run = 0;
  let previous: string | null = null;
  for (const date of sorted) {
    if (previous && dateBefore(date, 1) === previous) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    previous = date;
  }
  const todayDone = dates.has(today);
  let streak = 0;
  let cursor = todayDone ? today : dateBefore(today, 1);
  while (dates.has(cursor)) {
    streak += 1;
    cursor = dateBefore(cursor, 1);
  }
  return { streak, best, todayDone };
}

/**
 * Derives XP, level, daily streak and category preference from real saved
 * rounds. Daily results are de-duplicated per day so a replay cannot farm XP.
 * Multiplayer XP is 10% of the player's recorded total points.
 */
export function deriveProgression(
  soloResults: SoloResultInput[],
  multiplayerTotalPoints = 0
): Progression {
  let soloXp = 0;
  let soloGames = 0;
  let totalCorrect = 0;
  let bestSoloScore = 0;
  const categoryCounts = new Map<string, number>();
  const dailyDates = new Set<string>();
  const seenDailyDates = new Set<string>();
  const today = todayUtcDate();

  for (const result of soloResults) {
    if (result.mode === "daily" && result.dailyDate) {
      dailyDates.add(result.dailyDate);
      if (seenDailyDates.has(result.dailyDate)) {
        continue;
      }
      seenDailyDates.add(result.dailyDate);
    }
    soloGames += 1;
    soloXp += Math.max(0, result.xp);
    totalCorrect += Math.max(0, result.correct);
    if (result.score > bestSoloScore) bestSoloScore = result.score;
    if (result.quizSlug && result.quizSlug !== "mixed") {
      categoryCounts.set(result.quizSlug, (categoryCounts.get(result.quizSlug) ?? 0) + 1);
    }
  }

  let favoriteCategory: string | null = null;
  let favoriteCount = 0;
  for (const [slug, count] of categoryCounts) {
    if (count > favoriteCount) {
      favoriteCount = count;
      favoriteCategory = slug;
    }
  }

  const multiplayerXp = Math.floor(Math.max(0, multiplayerTotalPoints) / 10);
  const xp = soloXp + multiplayerXp;
  const level = levelForXp(xp);
  const currentThreshold = xpForLevel(level);
  const nextThreshold = xpForLevel(level + 1);
  const span = Math.max(1, nextThreshold - currentThreshold);
  const inLevel = Math.max(0, xp - currentThreshold);
  const streak = computeDailyStreak(dailyDates, today);

  return {
    xp,
    soloXp,
    multiplayerXp,
    level,
    levelTitleKey: levelTitle(level),
    levelProgressXp: inLevel,
    levelSpanXp: span,
    levelPercent: Math.min(100, Math.round((inLevel / span) * 100)),
    nextLevelXp: nextThreshold,
    soloGames,
    dailyStreak: streak.streak,
    bestDailyStreak: streak.best,
    todayDailyDone: streak.todayDone,
    totalCorrect,
    bestSoloScore,
    favoriteCategory,
  };
}
