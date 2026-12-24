"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createId,
  normalizeImageHint,
  normalizeTags,
  validateQuiz,
  type ChoiceTuple,
  type CustomQuestion,
  type CustomQuiz,
  type Difficulty,
  type QuizCloudStatus,
  type QuizVisibility,
} from "./customQuizzes";

export interface CloudQuizRow {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  tags: string[];
  questions: unknown;
  visibility: QuizVisibility;
  status: QuizCloudStatus;
  moderation_note?: string | null;
  play_count: number;
  like_count: number;
  created_at: string;
  updated_at: string;
  published_at?: string | null;
}

const ROW_COLUMNS =
  "id, owner_id, title, description, category, difficulty, tags, questions, visibility, status, moderation_note, play_count, like_count, created_at, updated_at, published_at";

function normalizeCloudQuestions(raw: unknown): CustomQuestion[] {
  if (!Array.isArray(raw)) return [];
  const out: CustomQuestion[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const q = item as Record<string, unknown>;
    if (typeof q.text !== "string") continue;
    if (!Array.isArray(q.choices) || q.choices.length !== 4) continue;
    if (!q.choices.every((choice) => typeof choice === "string")) continue;
    const correct =
      typeof q.correct === "number" && Number.isInteger(q.correct) ? q.correct : 0;
    if (correct < 0 || correct > 3) continue;
    const image = normalizeImageHint(q.image);
    out.push({
      id: typeof q.id === "string" && q.id ? q.id : createId(),
      text: q.text,
      choices: [...q.choices] as ChoiceTuple,
      correct,
      explanation: typeof q.explanation === "string" ? q.explanation : "",
      difficulty:
        q.difficulty === "easy" || q.difficulty === "hard" || q.difficulty === "medium"
          ? q.difficulty
          : "medium",
      ...(image ? { image } : {}),
    });
  }
  return out;
}

export function cloudRowToQuiz(row: CloudQuizRow): CustomQuiz {
  const questions = normalizeCloudQuestions(row.questions);
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    questions,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    category: row.category || "general",
    difficulty: row.difficulty === "easy" || row.difficulty === "hard" ? row.difficulty : "medium",
    tags: Array.isArray(row.tags) ? normalizeTags(row.tags) : [],
    cloudId: row.id,
    cloudVisibility: row.visibility,
    cloudStatus: row.status,
  };
}

export interface CloudPushResult {
  ok: boolean;
  row?: CloudQuizRow;
  error?: "not_configured" | "invalid" | "missing_table" | "failed";
  message?: string;
}

function cloudErrorMessage(error: { code?: string; message?: string }): CloudPushResult["error"] {
  const code = error.code ?? "";
  const message = error.message ?? "";
  if (code === "42P01" || code === "PGRST205" || /quizzes.*does not exist|schema cache/i.test(message)) {
    return "missing_table";
  }
  return "failed";
}

export async function fetchMyCloudQuizzes(
  supabase: SupabaseClient,
  userId: string
): Promise<{ rows: CloudQuizRow[]; error: string | null }> {
  const { data, error } = await supabase
    .from("quizzes")
    .select(ROW_COLUMNS)
    .eq("owner_id", userId)
    .order("updated_at", { ascending: false });
  if (error) {
    const code = error.code ?? "";
    if (code === "42P01" || code === "PGRST205") {
      return { rows: [], error: "missing_table" };
    }
    return { rows: [], error: error.message };
  }
  return { rows: (data as unknown as CloudQuizRow[] | null) ?? [], error: null };
}

/**
 * Saves a local quiz to the cloud. When no visibility change is requested the
 * existing moderation state is preserved; submitting a quiz to the public
 * library (or an unlisted link) sets status to "pending" so a moderator can
 * approve it. Approved content that is edited is moved back to "pending" by
 * the database trigger.
 */
export async function pushQuizToCloud(
  supabase: SupabaseClient,
  userId: string,
  quiz: CustomQuiz,
  options: { visibility?: QuizVisibility } = {}
): Promise<CloudPushResult> {
  const issues = validateQuiz(quiz);
  if (issues.length > 0) return { ok: false, error: "invalid" };
  if (quiz.questions.length < 1 || quiz.questions.length > 30) {
    return { ok: false, error: "invalid" };
  }

  let existing: CloudQuizRow | null = null;
  if (quiz.cloudId) {
    const { data, error } = await supabase
      .from("quizzes")
      .select(ROW_COLUMNS)
      .eq("id", quiz.cloudId)
      .eq("owner_id", userId)
      .maybeSingle();
    if (error) {
      return {
        ok: false,
        error: cloudErrorMessage(error),
        message: error.message,
      };
    }
    existing = (data as unknown as CloudQuizRow | null) ?? null;
  }

  const visibility: QuizVisibility =
    options.visibility ?? existing?.visibility ?? quiz.cloudVisibility ?? "private";
  let status: QuizCloudStatus = existing?.status ?? "draft";
  if (options.visibility) {
    if (visibility === "private") {
      status = "draft";
    } else if (status !== "pending") {
      status = "pending";
    }
  } else if (existing?.status === "rejected") {
    // Editing a rejected quiz does not silently resubmit it.
    status = "rejected";
  } else if (!existing) {
    status = visibility === "private" ? "draft" : "pending";
  }

  const questions = quiz.questions.map((question) => ({
    id: question.id,
    text: question.text.trim(),
    choices: question.choices.map((choice) => choice.trim()),
    correct: question.correct,
    ...(question.explanation?.trim() ? { explanation: question.explanation.trim() } : {}),
    ...(question.difficulty ? { difficulty: question.difficulty } : {}),
    ...(question.image ? { image: question.image } : {}),
  }));

  const payload = {
    title: quiz.title.trim(),
    description: quiz.description.trim(),
    category: quiz.category && /^[a-z0-9-]{2,32}$/.test(quiz.category) ? quiz.category : "general",
    difficulty: quiz.difficulty ?? "medium",
    tags: normalizeTags(quiz.tags),
    questions,
    visibility,
    status,
  };

  const id = existing?.id ?? quiz.cloudId ?? createId();
  const { data, error } = existing
    ? await supabase
        .from("quizzes")
        .update(payload)
        .eq("id", existing.id)
        .eq("owner_id", userId)
        .select(ROW_COLUMNS)
        .single()
    : await supabase
        .from("quizzes")
        .insert({ id, owner_id: userId, ...payload })
        .select(ROW_COLUMNS)
        .single();

  if (error) {
    return { ok: false, error: cloudErrorMessage(error), message: error.message };
  }
  const row = data as unknown as CloudQuizRow;
  return { ok: true, row };
}

export async function deleteCloudQuiz(
  supabase: SupabaseClient,
  userId: string,
  cloudId: string
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from("quizzes")
    .delete()
    .eq("id", cloudId)
    .eq("owner_id", userId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Increments a real public quiz play counter (approved public quizzes only). */
export async function incrementCloudPlay(
  supabase: SupabaseClient,
  cloudId: string
): Promise<void> {
  try {
    await supabase.rpc("increment_quiz_play", { p_quiz_id: cloudId });
  } catch {
    // Missing migration or offline must never block playing the quiz.
  }
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}
