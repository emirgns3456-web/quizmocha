import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "./config";
import { supabaseAnonKey, supabaseUrl } from "./supabase/client";

export type LibraryDifficulty = "easy" | "medium" | "hard";

/** Answer-free quiz card used by library pages and the home showcase. */
export interface LibraryQuizCard {
  id: string;
  slug: string;
  source: "builtin" | "community";
  title: string;
  description: string;
  category: string;
  difficulty: LibraryDifficulty;
  questionCount: number;
  roundSize: number;
  estimatedMinutes: number;
  tags: string[];
  editorPick: boolean;
  plays: number;
  likes: number;
  visual: boolean;
  author?: string;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string | null;
  cloudStatus?: string;
  visibility?: string;
}

export interface LibraryQuery {
  q?: string;
  category?: string;
  difficulty?: string;
  size?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface BuiltinLibraryResponse {
  quizzes: LibraryQuizCard[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  categories: string[];
}

function apiUrl(path: string): string {
  return `${config.apiBase}${path}`;
}

/** Raw shape of the Go library API (snake_case JSON tags). */
interface RawBuiltinQuiz {
  id?: unknown;
  slug?: unknown;
  title?: unknown;
  description?: unknown;
  category?: unknown;
  difficulty?: unknown;
  question_count?: unknown;
  questionCount?: unknown;
  round_size?: unknown;
  roundSize?: unknown;
  estimated_minutes?: unknown;
  estimatedMinutes?: unknown;
  tags?: unknown;
  editor_pick?: unknown;
  editorPick?: unknown;
  plays?: unknown;
  likes?: unknown;
  visual?: unknown;
}

function toInt(value: unknown, fallback = 0): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)) : fallback;
}

/**
 * Normalizes a built-in quiz payload from the Go API into the camelCase card
 * shape used by the web app. The API speaks snake_case; accepting both keys
 * keeps older/newer server builds compatible with the client.
 */
export function normalizeBuiltinCard(raw: unknown): LibraryQuizCard | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as RawBuiltinQuiz;
  const slug = typeof item.slug === "string" ? item.slug : "";
  if (!slug) return null;
  const questionCount = toInt(item.questionCount ?? item.question_count);
  const difficulty =
    item.difficulty === "easy" || item.difficulty === "hard" || item.difficulty === "medium"
      ? item.difficulty
      : "medium";
  return {
    id: typeof item.id === "string" && item.id ? item.id : `builtin:${slug}`,
    slug,
    source: "builtin",
    title: typeof item.title === "string" ? item.title : slug,
    description: typeof item.description === "string" ? item.description : "",
    category: typeof item.category === "string" && item.category ? item.category : "general",
    difficulty,
    questionCount,
    roundSize: toInt(item.roundSize ?? item.round_size, questionCount || 10),
    estimatedMinutes: toInt(
      item.estimatedMinutes ?? item.estimated_minutes,
      Math.max(1, Math.ceil((questionCount * 15) / 60))
    ),
    tags: Array.isArray(item.tags)
      ? item.tags.filter((tag): tag is string => typeof tag === "string")
      : [],
    editorPick: Boolean(item.editorPick ?? item.editor_pick),
    plays: toInt(item.plays),
    likes: toInt(item.likes),
    visual: Boolean(item.visual),
  };
}

/** Server-side fetch of the built-in library (real question-bank metadata). */
export async function fetchBuiltinLibrary(
  lang: "tr" | "en",
  query: LibraryQuery = {}
): Promise<BuiltinLibraryResponse | null> {
  const params = new URLSearchParams({ lang });
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.difficulty) params.set("difficulty", query.difficulty);
  if (query.size) params.set("size", query.size);
  if (query.sort) params.set("sort", query.sort);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  try {
    const res = await fetch(apiUrl(`/library/quizzes?${params}`), {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Omit<BuiltinLibraryResponse, "quizzes"> & {
      quizzes?: unknown;
    };
    if (!Array.isArray(data.quizzes)) return null;
    const quizzes = data.quizzes
      .map((quiz) => normalizeBuiltinCard(quiz))
      .filter((quiz): quiz is LibraryQuizCard => Boolean(quiz));
    return {
      ...data,
      quizzes,
    };
  } catch {
    return null;
  }
}

/** Server-side fetch of one built-in quiz description (no questions). */
export async function fetchBuiltinQuiz(
  slug: string,
  lang: "tr" | "en"
): Promise<LibraryQuizCard | null> {
  try {
    const res = await fetch(
      apiUrl(`/library/quizzes/${encodeURIComponent(slug)}?lang=${lang}`),
      { next: { revalidate: 60 } }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { quiz?: unknown };
    if (!data.quiz) return null;
    return normalizeBuiltinCard(data.quiz);
  } catch {
    return null;
  }
}

/** Anonymous server Supabase client for reading approved public quizzes. */
export function getPublicSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) return null;
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface CloudQuizRow {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  category: string;
  difficulty: LibraryDifficulty;
  tags: string[];
  questions: unknown;
  visibility: "private" | "unlisted" | "public";
  status: "draft" | "pending" | "approved" | "rejected";
  moderation_note?: string | null;
  play_count: number;
  like_count: number;
  created_at: string;
  updated_at: string;
  published_at?: string | null;
  profiles?: { username?: string } | null;
}

export function rowToLibraryCard(row: CloudQuizRow): LibraryQuizCard {
  const questions = Array.isArray(row.questions) ? row.questions.length : 0;
  const difficulty: LibraryDifficulty =
    row.difficulty === "easy" || row.difficulty === "hard" ? row.difficulty : "medium";
  const hasVisual =
    Array.isArray(row.questions) &&
    row.questions.some(
      (question) =>
        Boolean(question) &&
        typeof question === "object" &&
        typeof (question as { image?: unknown }).image === "string" &&
        (question as { image: string }).image.trim().length > 0
    );
  return {
    id: `community:${row.id}`,
    slug: row.id,
    source: "community",
    title: row.title,
    description: row.description ?? "",
    category: row.category || "general",
    difficulty,
    questionCount: questions,
    roundSize: questions,
    estimatedMinutes: Math.max(1, Math.ceil((questions * 15) / 60)),
    tags: Array.isArray(row.tags) ? row.tags : [],
    editorPick: false,
    plays: row.play_count ?? 0,
    likes: row.like_count ?? 0,
    visual: hasVisual,
    author: row.profiles?.username ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at ?? null,
    cloudStatus: row.status,
    visibility: row.visibility,
  };
}

const PUBLIC_COLUMNS =
  "id, owner_id, title, description, category, difficulty, tags, questions, visibility, status, play_count, like_count, created_at, updated_at, published_at";

/** Approved public community quizzes. Returns [] before migration 0006. */
export async function fetchPublicCloudQuizzes(limit = 60): Promise<LibraryQuizCard[]> {
  const supabase = getPublicSupabaseClient();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("quizzes")
      .select(`${PUBLIC_COLUMNS}, profiles(username)`)
      .eq("status", "approved")
      .eq("visibility", "public")
      .order("published_at", { ascending: false })
      .limit(limit);
    if (error || !Array.isArray(data)) return [];
    return (data as unknown as CloudQuizRow[]).map(rowToLibraryCard);
  } catch {
    return [];
  }
}

/** Approved community quiz by id (public or unlisted). */
export async function fetchCloudQuizById(id: string): Promise<LibraryQuizCard | null> {
  const supabase = getPublicSupabaseClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("quizzes")
      .select(`${PUBLIC_COLUMNS}, profiles(username)`)
      .eq("id", id)
      .eq("status", "approved")
      .maybeSingle();
    if (error || !data) return null;
    return rowToLibraryCard(data as unknown as CloudQuizRow);
  } catch {
    return null;
  }
}

/** Full approved community quiz questions for the play screen (never excerpted into cards). */
export async function fetchCloudQuizQuestions(id: string): Promise<CloudQuizRow | null> {
  const supabase = getPublicSupabaseClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("quizzes")
      .select(`${PUBLIC_COLUMNS}, profiles(username)`)
      .eq("id", id)
      .eq("status", "approved")
      .maybeSingle();
    if (error || !data) return null;
    return data as unknown as CloudQuizRow;
  } catch {
    return null;
  }
}

/** Deterministic editorial "date" is never invented; helper for sorting mixes. */
export function sortLibraryCards(
  cards: LibraryQuizCard[],
  sort: string | undefined
): LibraryQuizCard[] {
  const out = [...cards];
  switch (sort) {
    case "popular":
      out.sort((a, b) => b.likes - a.likes || b.plays - a.plays || b.questionCount - a.questionCount);
      break;
    case "most_played":
      out.sort((a, b) => b.plays - a.plays || b.likes - a.likes);
      break;
    case "newest":
      out.sort((a, b) => {
        const da = a.createdAt ? Date.parse(a.createdAt) : 0;
        const db = b.createdAt ? Date.parse(b.createdAt) : 0;
        if (da !== db) return db - da;
        return Number(b.source === "community") - Number(a.source === "community");
      });
      break;
    case "editor":
      out.sort(
        (a, b) =>
          Number(b.editorPick) - Number(a.editorPick) ||
          Number(b.source === "builtin") - Number(a.source === "builtin") ||
          b.questionCount - a.questionCount
      );
      break;
    default:
      out.sort(
        (a, b) =>
          Number(b.editorPick) - Number(a.editorPick) ||
          Number(b.source === "builtin") - Number(a.source === "builtin") ||
          b.plays - a.plays ||
          b.questionCount - a.questionCount
      );
  }
  return out;
}
