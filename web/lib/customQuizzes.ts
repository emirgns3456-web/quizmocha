// Local-first storage and validation for user-created quizzes. Everything here
// is browser-only: tests live in localStorage so the studio works without an
// account or backend, and can be backed up as JSON.

export const QUIZZES_STORAGE_KEY = "quizmocha:custom-quizzes:v1";
export const MAX_CUSTOM_QUESTIONS = 30;
export const MAX_TITLE_LENGTH = 60;
export const MAX_DESCRIPTION_LENGTH = 160;
export const MAX_QUESTION_LENGTH = 280;
export const MAX_CHOICE_LENGTH = 110;
export const MAX_EXPLANATION_LENGTH = 280;
export const QUESTION_SECONDS = 15;

export type Difficulty = "easy" | "medium" | "hard";
export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

export type ChoiceTuple = [string, string, string, string];

export interface CustomQuestion {
  id: string;
  text: string;
  choices: ChoiceTuple;
  correct: number;
  /** Optional note shown with the correct answer after the reveal. */
  explanation?: string;
  /** Optional author estimate; does not change scoring. */
  difficulty?: Difficulty;
  /** Optional image hint: bundled "flag:XX" or an https:// image URL. */
  image?: string;
}

export type QuizVisibility = "private" | "unlisted" | "public";
export type QuizCloudStatus = "draft" | "pending" | "approved" | "rejected";

export interface CustomQuiz {
  id: string;
  title: string;
  description: string;
  questions: CustomQuestion[];
  createdAt: string;
  updatedAt: string;
  /** Studio metadata used by the public quiz library. */
  category?: string;
  difficulty?: Difficulty;
  tags?: string[];
  /** Cloud sync state (set after the quiz has been saved to Supabase). */
  cloudId?: string;
  cloudVisibility?: QuizVisibility;
  cloudStatus?: QuizCloudStatus;
}

export type QuizIssue =
  | { type: "titleRequired" }
  | { type: "questionsEmpty" }
  | { type: "tooManyQuestions"; max: number }
  | { type: "questionText"; index: number }
  | { type: "choice"; index: number; choice: number }
  | { type: "image"; index: number };

export interface ExportFile {
  format: "quizmocha-quiz";
  version: 1;
  exportedAt: string;
  quiz: {
    title: string;
    description: string;
    category?: string;
    difficulty?: Difficulty;
    tags?: string[];
    questions: {
      text: string;
      choices: string[];
      correct: number;
      explanation?: string;
      difficulty?: Difficulty;
      image?: string;
    }[];
  };
}

export interface RoomQuestionPayload {
  text: string;
  choices: string[];
  correct: number;
  explanation?: string;
  image?: string;
}

/** Accepts only bundled flag hints or clean https URLs. */
export function normalizeImageHint(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 500) return undefined;
  const flag = /^flag:([A-Za-z]{2})$/i.exec(trimmed);
  if (flag) return `flag:${flag[1].toUpperCase()}`;
  if (/^https:\/\/[^\s<>"'`]+$/i.test(trimmed)) return trimmed;
  return undefined;
}

export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 20;

export function normalizeTags(value: unknown): string[] {
  const list = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    if (typeof raw !== "string") continue;
    const tag = raw.trim().replace(/^#+/, "").slice(0, MAX_TAG_LENGTH);
    if (!tag) continue;
    const key = tag.toLocaleLowerCase("tr");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= MAX_TAGS) break;
  }
  return out;
}

export function createId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // fall through to the timestamp fallback below
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function newQuestion(): CustomQuestion {
  return {
    id: createId(),
    text: "",
    choices: ["", "", "", ""],
    correct: 0,
    explanation: "",
    difficulty: "medium",
  };
}

export function newQuiz(): CustomQuiz {
  const now = new Date().toISOString();
  return {
    id: createId(),
    title: "",
    description: "",
    questions: [newQuestion()],
    createdAt: now,
    updatedAt: now,
  };
}

function isFourChoices(value: unknown): value is ChoiceTuple {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    value.every((item) => typeof item === "string")
  );
}

function normalizeDifficulty(value: unknown): Difficulty | undefined {
  return value === "easy" || value === "medium" || value === "hard"
    ? value
    : undefined;
}

function normalizeQuestion(raw: unknown): CustomQuestion | null {
  if (!raw || typeof raw !== "object") return null;
  const q = raw as Record<string, unknown>;
  if (typeof q.text !== "string" || !isFourChoices(q.choices)) return null;
  const correct =
    typeof q.correct === "number" && Number.isInteger(q.correct)
      ? q.correct
      : 0;
  if (correct < 0 || correct > 3) return null;
  const explanation =
    typeof q.explanation === "string"
      ? q.explanation.slice(0, MAX_EXPLANATION_LENGTH)
      : "";
  const difficulty = normalizeDifficulty(q.difficulty) ?? "medium";
  const image = normalizeImageHint(q.image);
  return {
    id: typeof q.id === "string" && q.id ? q.id : createId(),
    text: q.text,
    choices: [...q.choices] as ChoiceTuple,
    correct,
    explanation,
    difficulty,
    ...(image ? { image } : {}),
  };
}

function normalizeQuiz(raw: unknown): CustomQuiz | null {
  if (!raw || typeof raw !== "object") return null;
  const q = raw as Record<string, unknown>;
  if (!Array.isArray(q.questions)) return null;
  const questions = q.questions
    .map(normalizeQuestion)
    .filter((item): item is CustomQuestion => item !== null);
  if (questions.length !== q.questions.length) return null;
  const now = new Date().toISOString();
  const visibility =
    q.cloudVisibility === "private" || q.cloudVisibility === "unlisted" || q.cloudVisibility === "public"
      ? q.cloudVisibility
      : undefined;
  const status =
    q.cloudStatus === "draft" || q.cloudStatus === "pending" || q.cloudStatus === "approved" || q.cloudStatus === "rejected"
      ? q.cloudStatus
      : undefined;
  return {
    id: typeof q.id === "string" && q.id ? q.id : createId(),
    title: typeof q.title === "string" ? q.title : "",
    description: typeof q.description === "string" ? q.description : "",
    questions,
    createdAt: typeof q.createdAt === "string" ? q.createdAt : now,
    updatedAt: typeof q.updatedAt === "string" ? q.updatedAt : now,
    ...(typeof q.category === "string" && /^[a-z0-9-]{2,32}$/.test(q.category)
      ? { category: q.category }
      : {}),
    ...(normalizeDifficulty(q.difficulty) ? { difficulty: normalizeDifficulty(q.difficulty) } : {}),
    ...(Array.isArray(q.tags) ? { tags: normalizeTags(q.tags) } : {}),
    ...(typeof q.cloudId === "string" && q.cloudId ? { cloudId: q.cloudId } : {}),
    ...(visibility ? { cloudVisibility: visibility } : {}),
    ...(status ? { cloudStatus: status } : {}),
  };
}

function writeQuizzes(quizzes: CustomQuiz[]): void {
  localStorage.setItem(QUIZZES_STORAGE_KEY, JSON.stringify(quizzes));
}

export function loadQuizzes(): CustomQuiz[] {
  try {
    const raw = localStorage.getItem(QUIZZES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeQuiz)
      .filter((item): item is CustomQuiz => item !== null);
  } catch {
    return [];
  }
}

export function getQuiz(id: string): CustomQuiz | null {
  return loadQuizzes().find((quiz) => quiz.id === id) ?? null;
}

/** Persists a quiz, stamping its updated time. Throws if storage is full. */
export function saveQuiz(quiz: CustomQuiz): CustomQuiz {
  const all = loadQuizzes();
  const stamped: CustomQuiz = { ...quiz, updatedAt: new Date().toISOString() };
  const index = all.findIndex((item) => item.id === stamped.id);
  if (index >= 0) {
    all[index] = stamped;
  } else {
    all.unshift(stamped);
  }
  writeQuizzes(all);
  return stamped;
}

export function saveQuizzes(quizzes: CustomQuiz[]): void {
  writeQuizzes(quizzes);
}

export function removeQuiz(id: string): CustomQuiz[] {
  const all = loadQuizzes().filter((quiz) => quiz.id !== id);
  writeQuizzes(all);
  return all;
}

export function duplicateQuiz(
  id: string,
  copySuffix: string,
  untitledTitle: string
): CustomQuiz | null {
  const all = loadQuizzes();
  const source = all.find((quiz) => quiz.id === id);
  if (!source) return null;
  const now = new Date().toISOString();
  const baseTitle = source.title.trim() || untitledTitle;
  const copy: CustomQuiz = {
    id: createId(),
    title: `${baseTitle}${copySuffix}`.slice(0, MAX_TITLE_LENGTH).trim(),
    description: source.description,
    questions: source.questions.map((question) => ({
      ...question,
      id: createId(),
      choices: [...question.choices] as ChoiceTuple,
    })),
    createdAt: now,
    updatedAt: now,
    ...(source.category ? { category: source.category } : {}),
    ...(source.difficulty ? { difficulty: source.difficulty } : {}),
    ...(source.tags ? { tags: [...source.tags] } : {}),
  };
  const index = all.findIndex((quiz) => quiz.id === id);
  all.splice(index + 1, 0, copy);
  writeQuizzes(all);
  return copy;
}

export function validateQuiz(quiz: CustomQuiz): QuizIssue[] {
  const issues: QuizIssue[] = [];
  if (!quiz.title.trim()) issues.push({ type: "titleRequired" });
  if (quiz.questions.length === 0) {
    issues.push({ type: "questionsEmpty" });
    return issues;
  }
  if (quiz.questions.length > MAX_CUSTOM_QUESTIONS) {
    issues.push({ type: "tooManyQuestions", max: MAX_CUSTOM_QUESTIONS });
  }
  quiz.questions.forEach((question, index) => {
    if (!question.text.trim()) issues.push({ type: "questionText", index });
    if (question.image && !normalizeImageHint(question.image)) {
      issues.push({ type: "image", index });
    }
    question.choices.forEach((choice, choiceIndex) => {
      if (!choice.trim()) issues.push({ type: "choice", index, choice: choiceIndex });
    });
    if (
      !Number.isInteger(question.correct) ||
      question.correct < 0 ||
      question.correct > 3
    ) {
      issues.push({ type: "choice", index, choice: 0 });
    }
  });
  return issues;
}

export function toRoomQuestions(quiz: CustomQuiz): RoomQuestionPayload[] {
  return quiz.questions.map((question) => {
    const payload: RoomQuestionPayload = {
      text: question.text.trim(),
      choices: question.choices.map((choice) => choice.trim()),
      correct: question.correct,
    };
    const explanation = question.explanation?.trim();
    if (explanation) payload.explanation = explanation;
    if (question.image) payload.image = question.image;
    return payload;
  });
}

export function exportFileFor(quiz: CustomQuiz): ExportFile {
  return {
    format: "quizmocha-quiz",
    version: 1,
    exportedAt: new Date().toISOString(),
    quiz: {
      title: quiz.title.trim(),
      description: quiz.description.trim(),
      ...(quiz.category ? { category: quiz.category } : {}),
      ...(quiz.difficulty ? { difficulty: quiz.difficulty } : {}),
      ...(quiz.tags && quiz.tags.length ? { tags: [...quiz.tags] } : {}),
      questions: quiz.questions.map((question) => {
        const exported: ExportFile["quiz"]["questions"][number] = {
          text: question.text.trim(),
          choices: question.choices.map((choice) => choice.trim()),
          correct: question.correct,
        };
        const explanation = question.explanation?.trim();
        if (explanation) exported.explanation = explanation;
        if (question.difficulty) exported.difficulty = question.difficulty;
        if (question.image) exported.image = question.image;
        return exported;
      }),
    },
  };
}

function fileSlug(title: string): string {
  const ascii = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[ıİ]/g, "i")
    .replace(/[şŞ]/g, "s")
    .replace(/[ğĞ]/g, "g")
    .replace(/[üÜ]/g, "u")
    .replace(/[öÖ]/g, "o")
    .replace(/[çÇ]/g, "c")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return ascii || "test";
}

export function downloadQuizJson(quiz: CustomQuiz): void {
  const data = JSON.stringify(exportFileFor(quiz), null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `quizmocha-${fileSlug(quiz.title)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 500);
}

function parseImportedQuiz(raw: unknown, fallbackTitle: string): CustomQuiz | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const source = raw as Record<string, unknown>;
  const wrapped =
    source.format === "quizmocha-quiz" && source.quiz ? source.quiz : raw;
  if (!wrapped || typeof wrapped !== "object" || Array.isArray(wrapped)) return null;
  const quiz = wrapped as Record<string, unknown>;
  if (!Array.isArray(quiz.questions)) return null;
  if (quiz.questions.length === 0 || quiz.questions.length > MAX_CUSTOM_QUESTIONS) {
    return null;
  }
  if (quiz.title !== undefined && typeof quiz.title !== "string") return null;
  if (quiz.description !== undefined && typeof quiz.description !== "string") {
    return null;
  }
  const title = (typeof quiz.title === "string" ? quiz.title.trim() : "").slice(
    0,
    MAX_TITLE_LENGTH
  );
  const description = (typeof quiz.description === "string" ? quiz.description.trim() : "").slice(
    0,
    MAX_DESCRIPTION_LENGTH
  );
  if (quiz.category !== undefined && (typeof quiz.category !== "string" || !/^[a-z0-9-]{2,32}$/.test(quiz.category))) {
    return null;
  }
  if (quiz.difficulty !== undefined && normalizeDifficulty(quiz.difficulty) === undefined) {
    return null;
  }
  if (quiz.tags !== undefined && !Array.isArray(quiz.tags)) return null;

  const questions: CustomQuestion[] = [];
  for (const rawQuestion of quiz.questions) {
    if (!rawQuestion || typeof rawQuestion !== "object") return null;
    const q = rawQuestion as Record<string, unknown>;
    if (typeof q.text !== "string") return null;
    if (!isFourChoices(q.choices)) return null;
    if (typeof q.correct !== "number" || !Number.isInteger(q.correct)) return null;
    if (q.correct < 0 || q.correct > 3) return null;
    const text = q.text.trim();
    const choices = q.choices.map((choice) => choice.trim()) as ChoiceTuple;
    if (
      !text ||
      text.length > MAX_QUESTION_LENGTH ||
      choices.some((choice) => !choice || choice.length > MAX_CHOICE_LENGTH)
    ) {
      return null;
    }
    if (q.explanation !== undefined && typeof q.explanation !== "string") return null;
    if (q.difficulty !== undefined && normalizeDifficulty(q.difficulty) === undefined) {
      return null;
    }
    const explanation =
      typeof q.explanation === "string" ? q.explanation.trim() : "";
    if (explanation.length > MAX_EXPLANATION_LENGTH) return null;
    if (q.image !== undefined && typeof q.image !== "string") return null;
    const image = normalizeImageHint(q.image);
    questions.push({
      id: createId(),
      text,
      choices,
      correct: q.correct,
      explanation,
      difficulty: normalizeDifficulty(q.difficulty) ?? "medium",
      ...(image ? { image } : {}),
    });
  }

  const now = new Date().toISOString();
  let finalTitle = title || fallbackTitle;
  if (title) {
    // Keep repeated imports distinguishable without overflowing the limit.
    finalTitle = title.slice(0, MAX_TITLE_LENGTH);
  }
  return {
    id: createId(),
    title: finalTitle,
    description,
    questions,
    createdAt: now,
    updatedAt: now,
    ...(typeof quiz.category === "string" ? { category: quiz.category } : {}),
    ...(normalizeDifficulty(quiz.difficulty) ? { difficulty: normalizeDifficulty(quiz.difficulty) } : {}),
    ...(Array.isArray(quiz.tags) ? { tags: normalizeTags(quiz.tags) } : {}),
  };
}

/**
 * Parses an exported file, a bare quiz object, or an array of either. Returns
 * null when any entry is malformed so a bad file never overwrites good data.
 */
export function parseImportedQuizzes(
  text: string,
  fallbackTitle: string
): CustomQuiz[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  const entries = Array.isArray(parsed) ? parsed : [parsed];
  if (entries.length === 0 || entries.length > 50) return null;
  const quizzes: CustomQuiz[] = [];
  for (const entry of entries) {
    const quiz = parseImportedQuiz(entry, fallbackTitle);
    if (!quiz) return null;
    quizzes.push(quiz);
  }
  return quizzes;
}
