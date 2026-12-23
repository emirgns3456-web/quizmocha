"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StudioShell } from "./StudioShell";
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ClockIcon,
  CopyIcon,
  CrossIcon,
  DownloadIcon,
  PlayIcon,
  PlusIcon,
  QuestionIcon,
  TrashIcon,
  UsersIcon,
} from "./icons";
import { useLocale, type TranslationKey } from "@/lib/i18n";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { pushQuizToCloud } from "@/lib/cloudQuizzes";
import { CATEGORY_META, MIXED } from "@/lib/categories";
import {
  DIFFICULTIES,
  MAX_CHOICE_LENGTH,
  MAX_CUSTOM_QUESTIONS,
  MAX_DESCRIPTION_LENGTH,
  MAX_EXPLANATION_LENGTH,
  MAX_QUESTION_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_TAG_LENGTH,
  MAX_TAGS,
  QUESTION_SECONDS,
  createId,
  downloadQuizJson,
  getQuiz,
  newQuestion,
  normalizeImageHint,
  normalizeTags,
  removeQuiz,
  saveQuiz,
  validateQuiz,
  type ChoiceTuple,
  type CustomQuestion,
  type CustomQuiz,
  type QuizIssue,
  type QuizVisibility,
} from "@/lib/customQuizzes";

const LETTERS = ["A", "B", "C", "D"];

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

export function QuizEditor({ id }: { id: string }) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const { user } = useAuth();
  const [quiz, setQuiz] = useState<CustomQuiz | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [tagsText, setTagsText] = useState("");
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudMessage, setCloudMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [showErrors, setShowErrors] = useState(false);
  const [confirmDeleteQuestion, setConfirmDeleteQuestion] = useState<string | null>(null);
  const [confirmDeleteQuiz, setConfirmDeleteQuiz] = useState(false);
  const [focusQuestionId, setFocusQuestionId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const previewCloseRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!previewOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreviewOpen(false);
    };
    window.addEventListener("keydown", onKey);
    previewCloseRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [previewOpen]);

  const quizRef = useRef<CustomQuiz | null>(null);
  const skipNextSave = useRef(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const found = getQuiz(id);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuiz(found);
    quizRef.current = found;
    setTagsText((found?.tags ?? []).join(", "));
    setCloudBusy(false);
    setCloudError(null);
    setCloudMessage(null);
    setCopiedLink(false);
    setLoaded(true);
    skipNextSave.current = true;
    setSaveState("saved");
    setShowErrors(false);
    setConfirmDeleteQuestion(null);
    setConfirmDeleteQuiz(false);
    setFocusQuestionId(null);
  }, [id]);

  useEffect(() => {
    if (!quiz || !loaded) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    setSaveState("saving");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const current = quizRef.current;
      if (!current) return;
      try {
        const stamped = saveQuiz(current);
        quizRef.current = { ...current, updatedAt: stamped.updatedAt };
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    }, 360);
    return () => clearTimeout(saveTimer.current);
  }, [quiz, loaded]);

  useEffect(() => {
    const flush = () => {
      const current = quizRef.current;
      if (!current) return;
      try {
        saveQuiz(current);
      } catch {
        // The save-status indicator already surfaces storage failures.
      }
    };
    const onPageHide = () => flush();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      clearTimeout(saveTimer.current);
      flush();
    };
  }, [id]);

  useEffect(() => {
    if (!focusQuestionId) return;
    const timer = window.setTimeout(() => {
      const element = document.getElementById(
        `q-text-${focusQuestionId}`
      ) as HTMLTextAreaElement | null;
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
        element.focus({ preventScroll: true });
      }
      setFocusQuestionId(null);
    }, 70);
    return () => clearTimeout(timer);
  }, [focusQuestionId]);

  const issues = useMemo(() => (quiz ? validateQuiz(quiz) : []), [quiz]);

  function commit(updater: (previous: CustomQuiz) => CustomQuiz) {
    setQuiz((previous) => {
      if (!previous) return previous;
      const next = updater(previous);
      quizRef.current = next;
      return next;
    });
  }

  function updateQuestion(questionId: string, patch: Partial<CustomQuestion>) {
    commit((previous) => ({
      ...previous,
      questions: previous.questions.map((question) =>
        question.id === questionId ? { ...question, ...patch } : question
      ),
    }));
  }

  function updateChoice(questionId: string, choiceIndex: number, value: string) {
    commit((previous) => ({
      ...previous,
      questions: previous.questions.map((question) => {
        if (question.id !== questionId) return question;
        const choices = [...question.choices] as ChoiceTuple;
        choices[choiceIndex] = value;
        return { ...question, choices };
      }),
    }));
  }

  function moveQuestion(index: number, direction: -1 | 1) {
    const target = index + direction;
    commit((previous) => {
      if (target < 0 || target >= previous.questions.length) return previous;
      const questions = [...previous.questions];
      [questions[index], questions[target]] = [questions[target], questions[index]];
      return { ...previous, questions };
    });
  }

  function duplicateQuestion(questionId: string) {
    const source = quizRef.current?.questions.find((question) => question.id === questionId);
    if (!source) return;
    const copy: CustomQuestion = {
      ...source,
      id: createId(),
      choices: [...source.choices] as ChoiceTuple,
    };
    commit((previous) => {
      if (previous.questions.length >= MAX_CUSTOM_QUESTIONS) return previous;
      const index = previous.questions.findIndex((question) => question.id === questionId);
      const questions = [...previous.questions];
      questions.splice(index + 1, 0, copy);
      return { ...previous, questions };
    });
    setFocusQuestionId(copy.id);
  }

  function addQuestion() {
    if (!quizRef.current || quizRef.current.questions.length >= MAX_CUSTOM_QUESTIONS) return;
    const question = newQuestion();
    commit((previous) => ({ ...previous, questions: [...previous.questions, question] }));
    setFocusQuestionId(question.id);
  }

  function deleteQuestion(questionId: string) {
    commit((previous) => {
      if (previous.questions.length <= 1) return previous;
      return {
        ...previous,
        questions: previous.questions.filter((question) => question.id !== questionId),
      };
    });
    setConfirmDeleteQuestion(null);
  }

  function describeIssue(issue: QuizIssue): string {
    switch (issue.type) {
      case "titleRequired":
        return t("editorErrorTitle");
      case "questionsEmpty":
        return t("editorErrorQuestionsEmpty");
      case "tooManyQuestions":
        return fill(t("editorErrorTooMany"), { n: issue.max });
      case "questionText":
        return fill(t("editorErrorQuestionText"), { n: issue.index + 1 });
      case "choice":
        return fill(t("editorErrorChoice"), {
          n: issue.index + 1,
          letter: LETTERS[issue.choice] ?? "A",
        });
      case "image":
        return fill(t("editorErrorImage"), { n: issue.index + 1 });
    }
  }

  async function saveToCloud(visibility: QuizVisibility) {
    const supabase = getSupabaseBrowserClient();
    const current = quizRef.current;
    if (!user || !supabase || !current || cloudBusy) return;
    const currentIssues = validateQuiz(current);
    if (currentIssues.length > 0) {
      setShowErrors(true);
      setCloudError(null);
      return;
    }
    clearTimeout(saveTimer.current);
    if (!persistNow()) return;
    setCloudBusy(true);
    setCloudError(null);
    setCloudMessage(null);
    try {
      const result = await pushQuizToCloud(supabase, user.id, current, { visibility });
      if (!result.ok || !result.row) {
        setCloudError(
          result.error === "missing_table"
            ? t("studioCloudMigration")
            : t("editorCloudErrorGeneric")
        );
        return;
      }
      const row = result.row;
      const updated: CustomQuiz = {
        ...current,
        cloudId: row.id,
        cloudVisibility: row.visibility,
        cloudStatus: row.status,
      };
      skipNextSave.current = true;
      quizRef.current = updated;
      setQuiz(updated);
      try {
        const stamped = saveQuiz(updated);
        quizRef.current = { ...updated, updatedAt: stamped.updatedAt };
      } catch {
        // The cloud copy is already saved; local storage failure only affects
        // this device and is surfaced by the regular save indicator.
      }
      setCloudMessage(
        row.status === "pending"
          ? t("editorCloudPendingNote")
          : row.status === "rejected"
            ? t("editorCloudRejectedNote")
            : row.status === "approved"
              ? t("editorCloudApprovedNote")
              : t("editorCloudSaved")
      );
    } catch {
      setCloudError(t("editorCloudErrorGeneric"));
    } finally {
      setCloudBusy(false);
    }
  }

  async function copyPublicLink() {
    const current = quizRef.current;
    if (!current?.cloudId) return;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/quizzes/${current.cloudId}`
      );
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
    }
  }

  function persistNow(): boolean {
    const current = quizRef.current;
    if (!current) return false;
    try {
      const stamped = saveQuiz(current);
      quizRef.current = { ...current, updatedAt: stamped.updatedAt };
      setSaveState("saved");
      return true;
    } catch {
      setSaveState("error");
      return false;
    }
  }

  function goTo(path: string) {
    const current = quizRef.current;
    if (!current) return;
    const currentIssues = validateQuiz(current);
    if (currentIssues.length > 0) {
      setShowErrors(true);
      window.requestAnimationFrame(() => {
        document
          .getElementById("editor-issues")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }
    clearTimeout(saveTimer.current);
    if (!persistNow()) return;
    router.push(path);
  }

  function handleExport() {
    const current = quizRef.current;
    if (!current) return;
    try {
      downloadQuizJson(current);
    } catch {
      setSaveState("error");
    }
  }

  function deleteThisQuiz() {
    const current = quizRef.current;
    if (!current) return;
    clearTimeout(saveTimer.current);
    try {
      removeQuiz(current.id);
      quizRef.current = null;
      setQuiz(null);
      router.push("/create");
    } catch {
      setSaveState("error");
    }
  }

  if (!loaded) {
    return (
      <StudioShell narrow>
        <section className="card quiz-empty" aria-busy="true">
          <p className="connecting-text">{t("loading")}</p>
        </section>
      </StudioShell>
    );
  }

  if (!quiz) {
    return (
      <StudioShell narrow>
        <section className="card quiz-empty">
          <span className="quiz-empty-art" aria-hidden="true">
            <span className="quiz-empty-sheet">
              <QuestionIcon size={26} />
            </span>
          </span>
          <h1 className="section-title text-2xl">{t("editorNotFoundTitle")}</h1>
          <p className="mt-2 max-w-md text-sm font-medium leading-relaxed text-ink-2 sm:text-base">
            {t("editorNotFoundText")}
          </p>
          <Link href="/create" className="stock stock-primary mt-5">
            <ArrowLeftIcon size={17} />
            {t("editorBack")}
          </Link>
        </section>
      </StudioShell>
    );
  }

  const saveLabel =
    saveState === "saved"
      ? t("editorSaved")
      : saveState === "saving"
        ? t("editorSaving")
        : t("editorSaveError");

  return (
    <StudioShell>
      <div className="studio-topline">
        <Link href="/create" className="auth-back">
          <ArrowLeftIcon size={15} />
          {t("editorBack")}
        </Link>
        <span className={`save-status is-${saveState}`} role="status" aria-live="polite">
          {saveState === "saved" ? (
            <CheckIcon size={14} strokeWidth={3} />
          ) : saveState === "saving" ? (
            <span className="spinner spinner-sm" aria-hidden="true" />
          ) : (
            <CrossIcon size={14} strokeWidth={3} />
          )}
          {saveLabel}
        </span>
      </div>

      <section className="card editor-meta">
        <label className="sr-only" htmlFor="quiz-title">
          {t("editorTitlePlaceholder")}
        </label>
        <input
          id="quiz-title"
          className={`editor-title-input${showErrors && !quiz.title.trim() ? " is-invalid" : ""}`}
          value={quiz.title}
          onChange={(event) =>
            commit((previous) => ({ ...previous, title: event.target.value }))
          }
          placeholder={t("editorTitlePlaceholder")}
          maxLength={MAX_TITLE_LENGTH}
          autoComplete="off"
        />
        <label className="sr-only" htmlFor="quiz-description">
          {t("editorDescPlaceholder")}
        </label>
        <textarea
          id="quiz-description"
          className="field editor-desc-input"
          rows={2}
          value={quiz.description}
          onChange={(event) =>
            commit((previous) => ({ ...previous, description: event.target.value }))
          }
          placeholder={t("editorDescPlaceholder")}
          maxLength={MAX_DESCRIPTION_LENGTH}
          autoComplete="off"
        />

        <div className="editor-taxonomy">
          <label className="editor-tax-field">
            <span className="label">{t("editorCategoryLabel")}</span>
            <select
              className="field"
              value={quiz.category ?? "general"}
              onChange={(event) =>
                commit((previous) => ({ ...previous, category: event.target.value }))
              }
            >
              {Object.entries(CATEGORY_META)
                .filter(([slug]) => slug !== MIXED)
                .map(([slug, meta]) => (
                  <option key={slug} value={slug}>
                    {meta[locale]}
                  </option>
                ))}
            </select>
          </label>
          <div className="editor-tax-field">
            <span className="label">{t("editorQuizDifficultyLabel")}</span>
            <div
              className="editor-diff"
              role="group"
              aria-label={t("editorQuizDifficultyLabel")}
            >
              {DIFFICULTIES.map((level) => {
                const active = (quiz.difficulty ?? "medium") === level;
                return (
                  <button
                    key={level}
                    type="button"
                    className={`editor-chip-btn${active ? " is-active" : ""}`}
                    aria-pressed={active}
                    onClick={() =>
                      commit((previous) => ({ ...previous, difficulty: level }))
                    }
                  >
                    {t(`editorDifficulty_${level}` as TranslationKey)}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="editor-tax-field">
            <span className="label">{t("editorTagsLabel")}</span>
            <input
              className="field"
              value={tagsText}
              onChange={(event) => {
                const value = event.target.value;
                setTagsText(value);
                commit((previous) => ({ ...previous, tags: normalizeTags(value) }));
              }}
              onBlur={() => {
                const current = quizRef.current;
                if (!current) return;
                const normalized = normalizeTags(tagsText);
                setTagsText(normalized.join(", "));
                commit((previous) => ({ ...previous, tags: normalized }));
              }}
              placeholder={t("editorTagsPlaceholder")}
              maxLength={MAX_TAGS * (MAX_TAG_LENGTH + 2)}
              autoComplete="off"
            />
          </label>
        </div>

        <div className="editor-meta-row">
          <div className="flex flex-wrap items-center gap-2">
            <span className="editor-chip">
              <QuestionIcon size={14} />
              {fill(t("studioQuizCount"), { n: quiz.questions.length })}
            </span>
            <span className="editor-chip">
              <ClockIcon size={14} />
              {fill(t("editorEstTime"), { n: quiz.questions.length * QUESTION_SECONDS })}
            </span>
          </div>
          <button
            type="button"
            className="editor-chip-btn"
            onClick={() => setPreviewOpen(true)}
          >
            <PlayIcon size={14} />
            {t("editorPreview")}
          </button>
          <button type="button" className="editor-chip-btn" onClick={handleExport}>
            <DownloadIcon size={14} />
            {t("editorExportJson")}
          </button>
        </div>
      </section>

      {showErrors && issues.length > 0 && (
        <ul id="editor-issues" className="editor-issues" role="alert">
          {issues.map((issue, index) => (
            <li key={`${issue.type}-${index}`}>
              <span className="error-badge" aria-hidden="true">
                <CrossIcon size={12} strokeWidth={3.2} />
              </span>
              <span>{describeIssue(issue)}</span>
            </li>
          ))}
        </ul>
      )}

      <ol className="editor-questions">
        {quiz.questions.map((question, questionIndex) => {
          const textInvalid = showErrors && !question.text.trim();
          const label = fill(t("editorQuestionLabel"), { n: questionIndex + 1 });
          return (
            <li
              key={question.id}
              id={`question-${question.id}`}
              className="card question-edit"
            >
              <div className="question-edit-head">
                <span className="question-num tnum" aria-hidden="true">
                  {String(questionIndex + 1).padStart(2, "0")}
                </span>
                <h2 className="section-title min-w-0 flex-1 text-lg sm:text-xl">{label}</h2>
                <div className="editor-tools">
                  <button
                    type="button"
                    className="editor-tool"
                    onClick={() => moveQuestion(questionIndex, -1)}
                    disabled={questionIndex === 0}
                    aria-label={t("editorMoveUp")}
                    title={t("editorMoveUp")}
                  >
                    <ChevronUpIcon size={17} />
                  </button>
                  <button
                    type="button"
                    className="editor-tool"
                    onClick={() => moveQuestion(questionIndex, 1)}
                    disabled={questionIndex === quiz.questions.length - 1}
                    aria-label={t("editorMoveDown")}
                    title={t("editorMoveDown")}
                  >
                    <ChevronDownIcon size={17} />
                  </button>
                  <button
                    type="button"
                    className="editor-tool"
                    onClick={() => duplicateQuestion(question.id)}
                    disabled={quiz.questions.length >= MAX_CUSTOM_QUESTIONS}
                    aria-label={t("editorDuplicateQuestion")}
                    title={t("editorDuplicateQuestion")}
                  >
                    <CopyIcon size={16} />
                  </button>
                  <button
                    type="button"
                    className="editor-tool is-danger"
                    onClick={() => setConfirmDeleteQuestion(question.id)}
                    disabled={quiz.questions.length <= 1}
                    aria-label={t("editorDeleteQuestion")}
                    title={t("editorDeleteQuestion")}
                  >
                    <TrashIcon size={16} />
                  </button>
                </div>
              </div>

              <label className="label editor-q-label" htmlFor={`q-text-${question.id}`}>
                {t("editorQuestionPlaceholder")}
              </label>
              <textarea
                id={`q-text-${question.id}`}
                className={`field editor-textarea${textInvalid ? " is-invalid" : ""}`}
                rows={2}
                value={question.text}
                onChange={(event) =>
                  updateQuestion(question.id, { text: event.target.value })
                }
                placeholder={t("editorQuestionPlaceholder")}
                maxLength={MAX_QUESTION_LENGTH}
                aria-invalid={textInvalid || undefined}
              />
              <p className="editor-counter tnum" aria-hidden="true">
                {question.text.length}/{MAX_QUESTION_LENGTH}
              </p>

              <p className="editor-correct-hint">{t("editorCorrectHint")}</p>
              <div className="editor-options" role="radiogroup" aria-label={label}>
                {question.choices.map((choice, choiceIndex) => {
                  const isCorrect = question.correct === choiceIndex;
                  const choiceInvalid = showErrors && !choice.trim();
                  const letter = LETTERS[choiceIndex];
                  return (
                    <div
                      key={choiceIndex}
                      className={`editor-option${isCorrect ? " is-correct" : ""}${
                        choiceInvalid ? " is-invalid" : ""
                      }`}
                    >
                      <input
                        type="radio"
                        className="correct-radio"
                        name={`correct-${question.id}`}
                        checked={isCorrect}
                        onChange={() =>
                          updateQuestion(question.id, { correct: choiceIndex })
                        }
                        aria-label={fill(t("editorCorrectLabel"), { letter })}
                      />
                      <span className="editor-letter tnum" aria-hidden="true">
                        {letter}
                      </span>
                      <input
                        className={`field editor-option-field${
                          choiceInvalid ? " is-invalid" : ""
                        }`}
                        value={choice}
                        onChange={(event) =>
                          updateChoice(question.id, choiceIndex, event.target.value)
                        }
                        placeholder={fill(t("editorChoicePlaceholder"), { letter })}
                        maxLength={MAX_CHOICE_LENGTH}
                        aria-label={fill(t("editorChoicePlaceholder"), { letter })}
                        aria-invalid={choiceInvalid || undefined}
                        autoComplete="off"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="editor-q-extra">
                <span className="label editor-q-label">{t("editorDifficultyLabel")}</span>
                <div className="editor-diff" role="group" aria-label={t("editorDifficultyLabel")}>
                  {DIFFICULTIES.map((level) => (
                    <button
                      key={level}
                      type="button"
                      className={`editor-chip-btn${
                        (question.difficulty ?? "medium") === level ? " is-active" : ""
                      }`}
                      aria-pressed={(question.difficulty ?? "medium") === level}
                      onClick={() => updateQuestion(question.id, { difficulty: level })}
                    >
                      {t(`editorDifficulty_${level}` as TranslationKey)}
                    </button>
                  ))}
                </div>
                <label
                  className="label editor-q-label"
                  htmlFor={`q-expl-${question.id}`}
                >
                  {t("editorExplanationLabel")}
                </label>
                <textarea
                  id={`q-expl-${question.id}`}
                  className="field editor-textarea"
                  rows={2}
                  value={question.explanation ?? ""}
                  onChange={(event) =>
                    updateQuestion(question.id, { explanation: event.target.value })
                  }
                  placeholder={t("editorExplanationPlaceholder")}
                  maxLength={MAX_EXPLANATION_LENGTH}
                />
                <p className="editor-counter tnum" aria-hidden="true">
                  {(question.explanation ?? "").length}/{MAX_EXPLANATION_LENGTH}
                </p>
                <label
                  className="label editor-q-label"
                  htmlFor={`q-image-${question.id}`}
                >
                  {t("editorImageLabel")}
                </label>
                <input
                  id={`q-image-${question.id}`}
                  className={`field${
                    showErrors && question.image && !normalizeImageHint(question.image)
                      ? " is-invalid"
                      : ""
                  }`}
                  value={question.image ?? ""}
                  onChange={(event) =>
                    updateQuestion(question.id, {
                      image: event.target.value || undefined,
                    })
                  }
                  onBlur={(event) => {
                    const clean = normalizeImageHint(event.target.value);
                    updateQuestion(question.id, { image: clean });
                  }}
                  placeholder={t("editorImagePlaceholder")}
                  maxLength={500}
                  autoComplete="off"
                  spellCheck={false}
                />
                <p className="editor-counter">{t("editorImageHint")}</p>
              </div>

              {confirmDeleteQuestion === question.id && (
                <div className="editor-confirm mt-4" role="alert">
                  <span>{t("editorDeleteQuestionConfirm")}</span>
                  <div className="editor-confirm-actions">
                    <button
                      type="button"
                      className="stock stock-sm"
                      onClick={() => setConfirmDeleteQuestion(null)}
                    >
                      {t("studioCancel")}
                    </button>
                    <button
                      type="button"
                      className="stock stock-danger stock-sm"
                      onClick={() => deleteQuestion(question.id)}
                    >
                      <TrashIcon size={14} />
                      {t("editorDeleteQuestion")}
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        className="editor-add"
        onClick={addQuestion}
        disabled={quiz.questions.length >= MAX_CUSTOM_QUESTIONS}
      >
        <PlusIcon size={18} />
        {t("editorAddQuestion")}
      </button>

      <section className="card editor-cloud">
        <div className="min-w-0">
          <h2 className="section-title text-xl">{t("editorCloudTitle")}</h2>
          {!user ? (
            <>
              <p className="editor-cloud-note">{t("editorCloudSignInNote")}</p>
              <Link href={`/login?next=${encodeURIComponent(`/create/${quiz.id}`)}`} className="stock stock-sm">
                {t("studioCloudSignInCta")}
              </Link>
            </>
          ) : (
            <>
              <p className="editor-cloud-note">{t("editorVisibilityHint")}</p>
              <div
                className="editor-cloud-visibility"
                role="radiogroup"
                aria-label={t("editorCloudVisibilityLabel")}
              >
                {(["private", "unlisted", "public"] as QuizVisibility[]).map((visibility) => {
                  const active = (quiz.cloudVisibility ?? "private") === visibility;
                  return (
                    <button
                      key={visibility}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`editor-chip-btn${active ? " is-active" : ""}`}
                      onClick={() =>
                        commit((previous) => ({
                          ...previous,
                          cloudVisibility: visibility,
                        }))
                      }
                      disabled={cloudBusy}
                    >
                      {visibility === "private"
                        ? t("editorVisibilityPrivate")
                        : visibility === "unlisted"
                          ? t("editorVisibilityUnlisted")
                          : t("editorVisibilityPublic")}
                    </button>
                  );
                })}
              </div>

              {quiz.cloudId && quiz.cloudStatus && (
                <div className="editor-cloud-state" role="status">
                  <span className={`lib-source${quiz.cloudStatus === "approved" ? "" : " is-community"}`}>
                    {quiz.cloudStatus === "approved"
                      ? t("studioCloudStatusApproved")
                      : quiz.cloudStatus === "pending"
                        ? t("studioCloudStatusPending")
                        : quiz.cloudStatus === "rejected"
                          ? t("studioCloudStatusRejected")
                          : t("studioCloudStatusDraft")}
                  </span>
                  {quiz.cloudStatus === "pending" && (
                    <p>{t("editorCloudPendingNote")}</p>
                  )}
                  {quiz.cloudStatus === "approved" && (
                    <p>{t("editorCloudApprovedNote")}</p>
                  )}
                  {quiz.cloudStatus === "rejected" && (
                    <p>{t("editorCloudRejectedNote")}</p>
                  )}
                </div>
              )}

              <div className="editor-cloud-actions">
                <button
                  type="button"
                  className="stock stock-primary stock-sm"
                  onClick={() => void saveToCloud(quiz.cloudVisibility ?? "private")}
                  disabled={cloudBusy}
                >
                  {cloudBusy ? (
                    <>
                      <span className="spinner spinner-sm" aria-hidden="true" />
                      {t("editorCloudSaving")}
                    </>
                  ) : (
                    (quiz.cloudVisibility ?? "private") === "private"
                      ? t("editorCloudSave")
                      : t("editorCloudPublish")
                  )}
                </button>
                {quiz.cloudId && (quiz.cloudVisibility ?? "private") !== "private" && (
                  <button
                    type="button"
                    className="stock stock-sm"
                    onClick={() => void saveToCloud("private")}
                    disabled={cloudBusy}
                  >
                    {t("editorCloudMakePrivate")}
                  </button>
                )}
                {quiz.cloudId && quiz.cloudStatus === "approved" && (
                  <>
                    <Link href={`/quizzes/${quiz.cloudId}`} className="stock stock-sm">
                      {t("editorCloudViewPublic")}
                    </Link>
                    <button type="button" className="stock stock-sm" onClick={() => void copyPublicLink()}>
                      {copiedLink ? <CheckIcon size={15} strokeWidth={3} /> : <CopyIcon size={15} />}
                      {copiedLink ? t("editorCloudCopied") : t("editorCloudCopyLink")}
                    </button>
                  </>
                )}
              </div>
              {cloudMessage && (
                <p className="auth-notice is-ok" role="status">
                  <CheckIcon size={15} strokeWidth={3} /> {cloudMessage}
                </p>
              )}
              {cloudError && (
                <p className="error-note" role="alert">
                  <span className="error-badge" aria-hidden="true">
                    <CrossIcon size={12} strokeWidth={3.2} />
                  </span>
                  {cloudError}
                </p>
              )}
            </>
          )}
        </div>
      </section>

      <section className="editor-danger">
        <div className="min-w-0">
          <h2 className="section-title text-lg">{t("editorDeleteQuiz")}</h2>
          <p>{t("editorDeleteQuizConfirm")}</p>
        </div>
        {confirmDeleteQuiz ? (
          <div className="editor-confirm-actions">
            <button
              type="button"
              className="stock stock-sm"
              onClick={() => setConfirmDeleteQuiz(false)}
            >
              {t("studioCancel")}
            </button>
            <button
              type="button"
              className="stock stock-danger stock-sm"
              onClick={deleteThisQuiz}
            >
              <TrashIcon size={14} />
              {t("studioDelete")}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="stock stock-sm"
            onClick={() => setConfirmDeleteQuiz(true)}
          >
            <TrashIcon size={15} />
            {t("editorDeleteQuiz")}
          </button>
        )}
      </section>

      <div className="editor-bar">
        <p className="editor-bar-status" role="status">
          <span
            className={`ready-dot${issues.length > 0 ? " is-warn" : ""}`}
            aria-hidden="true"
          />
          {issues.length > 0 ? t("editorNotReady") : t("editorReady")}
        </p>
        <div className="editor-bar-actions">
          <button
            type="button"
            className="stock stock-sm"
            onClick={() => goTo(`/practice/${quiz.id}`)}
          >
            <PlayIcon size={15} />
            {t("editorPlaySolo")}
          </button>
          <button
            type="button"
            className="stock stock-primary stock-sm"
            onClick={() => goTo(`/host/${quiz.id}`)}
          >
            <UsersIcon size={16} />
            {t("editorHostLive")}
          </button>
        </div>
      </div>

      {previewOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setPreviewOpen(false);
          }}
        >
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-title"
          >
            <div className="modal-head">
              <h2 id="preview-title" className="section-title text-xl">
                {t("editorPreviewTitle")}
              </h2>
              <button
                ref={previewCloseRef}
                type="button"
                className="stock stock-sm"
                onClick={() => setPreviewOpen(false)}
              >
                {t("studioCancel")}
              </button>
            </div>
            <p className="auth-hint">
              {quiz.title.trim() || t("studioUntitled")} ·{" "}
              {fill(t("studioQuizCount"), { n: quiz.questions.length })}
            </p>
            {quiz.description.trim() && (
              <p className="preview-desc">{quiz.description.trim()}</p>
            )}
            <ol className="preview-list">
              {quiz.questions.map((question, questionIndex) => (
                <li key={question.id} className="preview-question">
                  <div className="preview-q-head">
                    <span className="question-num tnum" aria-hidden="true">
                      {String(questionIndex + 1).padStart(2, "0")}
                    </span>
                    <span className="preview-q-text">
                      {question.text.trim() || t("editorQuestionPlaceholder")}
                    </span>
                    <span className="difficulty-badge">
                      {t(`editorDifficulty_${question.difficulty ?? "medium"}` as TranslationKey)}
                    </span>
                  </div>
                  <ul className="preview-options">
                    {question.choices.map((choice, choiceIndex) => (
                      <li
                        key={choiceIndex}
                        className={choiceIndex === question.correct ? "is-correct" : ""}
                      >
                        <span className="option-letter">{LETTERS[choiceIndex]}</span>
                        <span className="min-w-0 flex-1">
                          {choice.trim() || fill(t("editorChoicePlaceholder"), { letter: LETTERS[choiceIndex] })}
                        </span>
                        {choiceIndex === question.correct && (
                          <CheckIcon size={15} strokeWidth={3} aria-label={t("correctAnswer")} />
                        )}
                      </li>
                    ))}
                  </ul>
                  {question.explanation?.trim() && (
                    <p className="preview-explanation">
                      <b>{t("editorExplanationLabel")}:</b> {question.explanation.trim()}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </StudioShell>
  );
}
