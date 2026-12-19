"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StudioShell } from "./StudioShell";
import { AvatarPicker } from "./AvatarPicker";
import {
  ArrowLeftIcon,
  BoltIcon,
  ClockIcon,
  CrossIcon,
  DiceIcon,
  QuestionIcon,
  UsersIcon,
} from "./icons";
import { useAuth } from "@/lib/auth/AuthProvider";
import { config } from "@/lib/config";
import {
  QUESTION_SECONDS,
  getQuiz,
  toRoomQuestions,
  validateQuiz,
  type CustomQuiz,
} from "@/lib/customQuizzes";
import { storeHostToken } from "@/lib/host";
import { readStoredLocale, useLocale } from "@/lib/i18n";
import { randomAvatar, randomNickname } from "@/lib/quips";

const NAME_KEY = "quizmocha:profile:name";
const AVATAR_KEY = "quizmocha:profile:avatar";
const LETTERS = ["A", "B", "C", "D"];

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

/**
 * Room setup for a saved custom quiz. The quiz lives in this browser's
 * localStorage, so the host page reads it, lets the player confirm their
 * table name and avatar, then posts the questions to POST /rooms.
 */
export function HostQuiz({ id }: { id: string }) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const { profile } = useAuth();
  const [loaded, setLoaded] = useState(false);
  const [quiz, setQuiz] = useState<CustomQuiz | null>(null);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // localStorage is client-only, so read after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuiz(getQuiz(id));
    setName(localStorage.getItem(NAME_KEY) ?? randomNickname(readStoredLocale()));
    setAvatar(localStorage.getItem(AVATAR_KEY) ?? randomAvatar());
    setLoaded(true);
  }, [id]);

  useEffect(() => {
    if (!profile) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(profile.username);
    setAvatar(profile.avatar || randomAvatar());
  }, [profile]);

  async function openRoom(e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    if (!quiz || busy) return;
    const cleanName = name.trim();
    if (!cleanName) {
      setError(t("needName"));
      return;
    }
    const issues = validateQuiz(quiz);
    if (issues.length > 0) {
      const first = issues[0];
      let message: string = t("hostInvalid");
      if (first.type === "titleRequired") message = t("editorErrorTitle");
      else if (first.type === "questionsEmpty") message = t("editorErrorQuestionsEmpty");
      else if (first.type === "tooManyQuestions")
        message = fill(t("editorErrorTooMany"), { n: first.max });
      else if (first.type === "questionText")
        message = fill(t("editorErrorQuestionText"), { n: first.index + 1 });
      else if (first.type === "choice")
        message = fill(t("editorErrorChoice"), {
          n: first.index + 1,
          letter: LETTERS[first.choice] ?? "A",
        });
      setError(message);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      localStorage.setItem(NAME_KEY, cleanName);
      localStorage.setItem(AVATAR_KEY, avatar);
    } catch {
      // Private mode — the room still works for this tab.
    }

    try {
      const res = await fetch(`${config.apiBase}/rooms?lang=${locale}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: toRoomQuestions(quiz) }),
      });
      if (!res.ok) throw new Error(`create failed: ${res.status}`);
      const data = (await res.json()) as { code: string; host_token?: string };
      if (data.host_token) storeHostToken(data.code, data.host_token);
      const params = new URLSearchParams({
        name: cleanName,
        avatar,
      });
      router.push(`/room/${data.code}?${params.toString()}`);
    } catch {
      setError(t("hostFailed"));
      setBusy(false);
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

  const title = quiz.title.trim() || t("studioUntitled");
  const description = quiz.description.trim();
  const questionCount = quiz.questions.length;

  return (
    <StudioShell narrow>
      <div className="studio-topline">
        <Link href={`/create/${quiz.id}`} className="auth-back">
          <ArrowLeftIcon size={15} />
          {t("hostBackEditor")}
        </Link>
        <Link href={`/practice/${quiz.id}`} className="auth-back">
          {t("studioPlaySolo")}
        </Link>
      </div>

      <section className="card host-card rise-in">
        <p className="eyebrow">
          <span className="live-dot" aria-hidden="true" />
          {t("hostEyebrow")}
        </p>
        <h1 className="host-title">{title}</h1>
        {description && <p className="host-desc">{description}</p>}

        <ul className="lobby-facts host-facts" aria-label={t("lobbyFactsLabel")}>
          <li className="lobby-fact">
            <QuestionIcon size={14} />
            {fill(t("factQuestions"), { n: questionCount })}
          </li>
          <li className="lobby-fact">
            <ClockIcon size={14} />
            {fill(t("factSeconds"), { n: QUESTION_SECONDS })}
          </li>
          <li className="lobby-fact">
            <BoltIcon size={14} />
            {t("factSpeed")}
          </li>
        </ul>

        <div className="perforation my-5" aria-hidden="true" />

        <p className="host-subtitle">{t("hostSubtitle")}</p>

        <form className="mt-4 flex flex-col gap-4" onSubmit={(e) => void openRoom(e)} noValidate>
          <div className="flex items-center gap-2.5">
            <AvatarPicker value={avatar} onChange={setAvatar} />
            <div className="relative min-w-0 flex-1">
              <input
                className="field pr-12"
                placeholder={t("namePlaceholder")}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                maxLength={20}
                aria-label={t("namePlaceholder")}
                autoComplete="nickname"
              />
              <button
                type="button"
                title={t("randomName")}
                aria-label={t("randomName")}
                className="field-icon-btn"
                onClick={() => setName(randomNickname(readStoredLocale()))}
              >
                <DiceIcon size={19} />
              </button>
            </div>
          </div>

          {error && (
            <p key={error} role="alert" className="error-note">
              <span className="error-badge" aria-hidden="true">
                <CrossIcon size={12} strokeWidth={3.2} />
              </span>
              {error}
            </p>
          )}

          <button
            type="submit"
            className="stock stock-primary w-full text-lg"
            disabled={busy}
          >
            {busy ? (
              <>
                <span className="spinner" aria-hidden="true" />
                {t("hostOpening")}
              </>
            ) : (
              <>
                <UsersIcon size={18} />
                {t("hostOpenRoom")}
              </>
            )}
          </button>
          <p className="host-hint">{t("hostTipShare")}</p>
        </form>
      </section>
    </StudioShell>
  );
}
