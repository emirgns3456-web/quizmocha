import type { SupabaseClient } from "@supabase/supabase-js";
import type { TranslationKey } from "./i18n";

export interface GameHistoryRow {
  id: string;
  room_code: string;
  score: number;
  questions: number;
  played_at: string;
  /** Added by migration 0004; absent on older databases / legacy rows. */
  correct?: number | null;
  wrong?: number | null;
  unanswered?: number | null;
  best_streak?: number | null;
  avg_ms?: number | null;
  players?: number | null;
  rank?: number | null;
}

export interface HistoryLoadResult {
  rows: GameHistoryRow[];
  /** True when the enriched columns from migration 0004 were readable. */
  rich: boolean;
  error: string | null;
}

const BASE_COLUMNS = "id, room_code, score, questions, played_at";
const FULL_COLUMNS = `${BASE_COLUMNS}, correct, wrong, unanswered, best_streak, avg_ms, players, rank`;
const PAGE_SIZE = 500;
const MAX_PAGES = 10;

async function fetchAll(
  supabase: SupabaseClient,
  userId: string,
  columns: string
): Promise<{ rows: GameHistoryRow[]; error: string | null }> {
  const rows: GameHistoryRow[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const from = page * PAGE_SIZE;
    const { data, error } = await supabase
      .from("game_results")
      .select(columns)
      .eq("user_id", userId)
      .order("played_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);
    if (error) return { rows, error: error.message };
    const batch =
      (data as unknown as GameHistoryRow[] | null) ?? [];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
  }
  return { rows, error: null };
}

/**
 * Loads every saved game for the signed-in user. Tries the enriched columns
 * from migration 0004 first and transparently falls back to the original
 * columns when the migration has not been applied yet (the UI then shows "—"
 * for stats that were never recorded rather than guessing).
 */
export async function fetchGameHistory(
  supabase: SupabaseClient,
  userId: string
): Promise<HistoryLoadResult> {
  const full = await fetchAll(supabase, userId, FULL_COLUMNS);
  // Error code 42703 = undefined column (Postgres), PGRST204/400 from PostgREST.
  if (full.error) {
    const fallback = await fetchAll(supabase, userId, BASE_COLUMNS);
    if (fallback.error) {
      return { rows: fallback.rows, rich: false, error: fallback.error };
    }
    return { rows: fallback.rows, rich: false, error: null };
  }
  return { rows: full.rows, rich: true, error: null };
}

export interface DerivedGameStats {
  games: number;
  best: number;
  total: number;
  /** Saved games that have a recorded final rank (migration 0004+). */
  rankedGames: number;
  wins: number;
  winRate: number | null;
  totalCorrect: number;
  totalWrong: number;
  totalUnanswered: number;
  answered: number;
  accuracy: number | null;
  bestStreak: number;
  fastestAvgMs: number | null;
}

/**
 * Pure derivation from saved rows. Nothing here is fabricated: a value that
 * needs a migration-0004 column stays null/0 when that column was not present.
 */
export function deriveGameStats(rows: GameHistoryRow[]): DerivedGameStats {
  let best = 0;
  let total = 0;
  let rankedGames = 0;
  let wins = 0;
  let totalCorrect = 0;
  let totalWrong = 0;
  let totalUnanswered = 0;
  let answered = 0;
  let bestStreak = 0;
  let fastestAvgMs: number | null = null;

  for (const row of rows) {
    total += row.score;
    if (row.score > best) best = row.score;
    if (typeof row.rank === "number" && row.rank >= 1) {
      rankedGames += 1;
      if (row.rank === 1) wins += 1;
    }
    if (typeof row.correct === "number") totalCorrect += row.correct;
    if (typeof row.wrong === "number") totalWrong += row.wrong;
    if (typeof row.unanswered === "number") totalUnanswered += row.unanswered;
    if (typeof row.correct === "number" || typeof row.wrong === "number") {
      answered += (row.correct ?? 0) + (row.wrong ?? 0);
    }
    if (typeof row.best_streak === "number" && row.best_streak > bestStreak) {
      bestStreak = row.best_streak;
    }
    if (typeof row.avg_ms === "number" && row.avg_ms > 0) {
      if (fastestAvgMs === null || row.avg_ms < fastestAvgMs) {
        fastestAvgMs = row.avg_ms;
      }
    }
  }

  return {
    games: rows.length,
    best,
    total,
    rankedGames,
    wins,
    winRate: rankedGames > 0 ? wins / rankedGames : null,
    totalCorrect,
    totalWrong,
    totalUnanswered,
    answered,
    accuracy: answered > 0 ? totalCorrect / answered : null,
    bestStreak,
    fastestAvgMs,
  };
}

export interface AchievementView {
  id: string;
  titleKey: TranslationKey;
  descKey: TranslationKey;
  earned: boolean;
  current: number;
  target: number;
}

/**
 * Achievements are computed strictly from saved result rows; an empty history
 * shows every achievement locked at 0 progress.
 */
export function deriveAchievements(
  stats: DerivedGameStats,
  rows: GameHistoryRow[]
): AchievementView[] {
  const hasFastGame = rows.some(
    (row) => typeof row.avg_ms === "number" && row.avg_ms > 0 && row.avg_ms < 5000
  );
  return [
    {
      id: "first-game",
      titleKey: "achFirstGame",
      descKey: "achFirstGameDesc",
      earned: stats.games >= 1,
      current: Math.min(stats.games, 1),
      target: 1,
    },
    {
      id: "first-victory",
      titleKey: "achFirstVictory",
      descKey: "achFirstVictoryDesc",
      earned: stats.wins >= 1,
      current: Math.min(stats.wins, 1),
      target: 1,
    },
    {
      id: "ten-games",
      titleKey: "achTenGames",
      descKey: "achTenGamesDesc",
      earned: stats.games >= 10,
      current: Math.min(stats.games, 10),
      target: 10,
    },
    {
      id: "streak-master",
      titleKey: "achStreakMaster",
      descKey: "achStreakMasterDesc",
      earned: stats.bestStreak >= 5,
      current: Math.min(stats.bestStreak, 5),
      target: 5,
    },
    {
      id: "speed-expert",
      titleKey: "achSpeedExpert",
      descKey: "achSpeedExpertDesc",
      earned: hasFastGame,
      current: hasFastGame ? 1 : 0,
      target: 1,
    },
    {
      id: "high-scorer",
      titleKey: "achHighScorer",
      descKey: "achHighScorerDesc",
      earned: stats.best >= 1000,
      current: Math.min(stats.best, 1000),
      target: 1000,
    },
  ];
}
