"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StudioShell } from "./StudioShell";
import {
  CheckIcon,
  CopyIcon,
  CrossIcon,
  DownloadIcon,
  PencilIcon,
  PlayIcon,
  PlusIcon,
  QuestionIcon,
  TrashIcon,
  UploadIcon,
  UsersIcon,
} from "./icons";
import { useLocale } from "@/lib/i18n";
import {
  downloadQuizJson,
  duplicateQuiz,
  loadQuizzes,
  newQuiz,
  parseImportedQuizzes,
  removeQuiz,
  saveQuiz,
  saveQuizzes,
  type CustomQuiz,
} from "@/lib/customQuizzes";

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

export function QuizStudio() {
  const router = useRouter();
  const { locale, t } = useLocale();
  // null means "not read yet" so the empty state never flashes before the
  // client-side storage read finishes.
  const [quizzes, setQuizzes] = useState<CustomQuiz[] | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    // localStorage is client-only, so read after mount (same pattern as the
    // home setup and join pages).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuizzes(loadQuizzes());
    return () => clearTimeout(noticeTimer.current);
  }, []);

  function flashNotice(message: string) {
    setNotice(message);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 2600);
  }

  function formatDate(iso: string) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  }

  function createNew() {
    setActionError(null);
    try {
      const quiz = newQuiz();
      saveQuiz(quiz);
      router.push(`/create/${quiz.id}`);
    } catch {
      setActionError(t("studioActionError"));
    }
  }

  function openImport() {
    setImporting(true);
    setImportError(null);
  }

  function closeImport() {
    setImporting(false);
    setImportError(null);
  }

  async function handleImportFile(file: File | undefined) {
    if (!file) return;
    setImportError(null);
    try {
      setImportText(await file.text());
    } catch {
      setImportError(t("studioImportInvalid"));
    }
  }

  function handleImport() {
    const parsed = parseImportedQuizzes(importText, t("studioUntitled"));
    if (!parsed) {
      setImportError(t("studioImportInvalid"));
      return;
    }
    try {
      const existing = loadQuizzes();
      const merged = [...parsed, ...existing];
      saveQuizzes(merged);
      setQuizzes(merged);
      setImporting(false);
      setImportText("");
      setImportError(null);
      flashNotice(fill(t("studioImportDone"), { n: parsed.length }));
    } catch {
      setActionError(t("studioActionError"));
    }
  }

  function handleDuplicate(id: string) {
    setActionError(null);
    const copy = duplicateQuiz(id, t("studioCopySuffix"), t("studioUntitled"));
    if (copy) {
      setQuizzes(loadQuizzes());
      flashNotice(copy.title);
    }
  }

  function handleDelete(id: string) {
    setActionError(null);
    try {
      setQuizzes(removeQuiz(id));
      setDeletingId(null);
    } catch {
      setActionError(t("studioActionError"));
    }
  }

  function handleExport(quiz: CustomQuiz) {
    try {
      downloadQuizJson(quiz);
    } catch {
      setActionError(t("studioActionError"));
    }
  }

  return (
    <StudioShell>
      <div className="studio-head">
        <div className="min-w-0">
          <p className="eyebrow">
            <PencilIcon size={14} />
            {t("studioTitle")}
          </p>
          <h1 className="section-title mt-3 text-3xl sm:text-4xl">{t("studioHeading")}</h1>
          <p className="mt-2 max-w-2xl text-[0.95rem] font-medium leading-relaxed text-ink-2 sm:text-base">
            {t("studioSubtitle")}
          </p>
        </div>
        <div className="studio-head-actions">
          <button type="button" className="stock stock-sm" onClick={openImport}>
            <UploadIcon size={16} />
            {t("studioImport")}
          </button>
          <button
            type="button"
            className="stock stock-primary stock-sm"
            onClick={createNew}
          >
            <PlusIcon size={17} />
            {t("studioNew")}
          </button>
        </div>
      </div>

      <p className="studio-note">
        <span className="live-dot" aria-hidden="true" />
        {t("studioLocalNote")}
      </p>

      {importing && (
        <section className="card quiz-import" aria-labelledby="studio-import-title">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="studio-import-title" className="section-title text-xl">
                {t("studioImportTitle")}
              </h2>
              <p className="mt-1 text-sm font-medium leading-relaxed text-ink-2">
                {t("studioImportHint")}
              </p>
            </div>
            <button
              type="button"
              className="editor-tool"
              onClick={closeImport}
              aria-label={t("studioCancel")}
              title={t("studioCancel")}
            >
              <CrossIcon size={16} />
            </button>
          </div>

          <label className="stock stock-sm quiz-file-btn">
            <UploadIcon size={15} />
            {t("studioChooseFile")}
            <input
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(event) => {
                void handleImportFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>

          <textarea
            className="field editor-json-area"
            rows={4}
            value={importText}
            onChange={(event) => {
              setImportText(event.target.value);
              if (importError) setImportError(null);
            }}
            placeholder={t("studioImportPlaceholder")}
            aria-label={t("studioImportPlaceholder")}
            spellCheck={false}
          />

          {importError && (
            <p className="error-note" role="alert">
              <span className="error-badge" aria-hidden="true">
                <CrossIcon size={12} strokeWidth={3.2} />
              </span>
              {importError}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2.5">
            <button type="button" className="stock stock-sm" onClick={closeImport}>
              {t("studioCancel")}
            </button>
            <button
              type="button"
              className="stock stock-primary stock-sm"
              onClick={handleImport}
              disabled={!importText.trim()}
            >
              <UploadIcon size={15} />
              {t("studioImportAction")}
            </button>
          </div>
        </section>
      )}

      {notice && (
        <p className="studio-notice" role="status">
          <CheckIcon size={15} strokeWidth={3} />
          {notice}
        </p>
      )}
      {actionError && (
        <p className="error-note" role="alert">
          <span className="error-badge" aria-hidden="true">
            <CrossIcon size={12} strokeWidth={3.2} />
          </span>
          {actionError}
        </p>
      )}

      {quizzes === null ? (
        <div className="quiz-grid" aria-hidden="true">
          <div className="quiz-card quiz-skeleton" />
          <div className="quiz-card quiz-skeleton" />
        </div>
      ) : quizzes.length === 0 ? (
        <section className="card quiz-empty">
          <div className="quiz-empty-art" aria-hidden="true">
            <span className="quiz-empty-sheet">
              <QuestionIcon size={26} />
            </span>
            <span className="quiz-empty-pencil">
              <PencilIcon size={22} />
            </span>
          </div>
          <h2 className="section-title text-2xl">{t("studioEmptyTitle")}</h2>
          <p className="mt-2 max-w-md text-sm font-medium leading-relaxed text-ink-2 sm:text-base">
            {t("studioEmptyText")}
          </p>
          <button
            type="button"
            className="stock stock-primary mt-5"
            onClick={createNew}
          >
            <PlusIcon size={18} />
            {t("studioEmptyCta")}
          </button>
        </section>
      ) : (
        <ul className="quiz-grid">
          {quizzes.map((quiz, index) => {
            const title = quiz.title.trim() || t("studioUntitled");
            const description = quiz.description.trim() || t("studioNoDescription");
            return (
              <li
                key={quiz.id}
                className="quiz-card"
                style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
              >
                <div className="quiz-card-top">
                  <span className="quiz-badge">
                    <QuestionIcon size={14} />
                    {fill(t("studioQuizCount"), { n: quiz.questions.length })}
                  </span>
                  <span className="quiz-date">
                    {fill(t("studioUpdated"), { date: formatDate(quiz.updatedAt) })}
                  </span>
                </div>

                <h2 className="quiz-card-title">{title}</h2>
                <p className="quiz-card-desc">{description}</p>

                {deletingId === quiz.id ? (
                  <div className="editor-confirm" role="alert">
                    <span>{t("studioDeleteConfirm")}</span>
                    <div className="editor-confirm-actions">
                      <button
                        type="button"
                        className="stock stock-sm"
                        onClick={() => setDeletingId(null)}
                      >
                        {t("studioCancel")}
                      </button>
                      <button
                        type="button"
                        className="stock stock-danger stock-sm"
                        onClick={() => handleDelete(quiz.id)}
                      >
                        <TrashIcon size={15} />
                        {t("studioDelete")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="quiz-card-primary">
                      <Link
                        href={`/create/${quiz.id}`}
                        className="stock stock-primary stock-sm"
                      >
                        <PencilIcon size={15} />
                        {t("studioEdit")}
                      </Link>
                      <Link
                        href={`/practice/${quiz.id}`}
                        className="stock stock-sm"
                      >
                        <PlayIcon size={15} />
                        {t("studioPlaySolo")}
                      </Link>
                      <Link href={`/host/${quiz.id}`} className="stock stock-sm">
                        <UsersIcon size={16} />
                        {t("studioHostLive")}
                      </Link>
                    </div>
                    <div className="quiz-card-tools">
                      <button
                        type="button"
                        className="editor-chip-btn"
                        onClick={() => handleDuplicate(quiz.id)}
                      >
                        <CopyIcon size={15} />
                        {t("studioDuplicate")}
                      </button>
                      <button
                        type="button"
                        className="editor-chip-btn"
                        onClick={() => handleExport(quiz)}
                      >
                        <DownloadIcon size={15} />
                        {t("studioExport")}
                      </button>
                      <button
                        type="button"
                        className="editor-chip-btn is-danger"
                        onClick={() => setDeletingId(quiz.id)}
                      >
                        <TrashIcon size={15} />
                        {t("studioDelete")}
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </StudioShell>
  );
}
