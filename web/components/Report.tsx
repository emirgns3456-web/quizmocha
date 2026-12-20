"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AuthShell } from "./AuthShell";
import { CheckIcon, CrossIcon } from "./icons";
import { config } from "@/lib/config";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLocale, type TranslationKey } from "@/lib/i18n";

const TOPICS: { id: string; labelKey: TranslationKey }[] = [
  { id: "bug", labelKey: "reportTopicBug" },
  { id: "question", labelKey: "reportTopicQuestion" },
  { id: "account", labelKey: "reportTopicAccount" },
  { id: "other", labelKey: "reportTopicOther" },
];

const MIN_FILL_MS = 3000;
const COOLDOWN_MS = 30_000;
const REPORT_COOLDOWN_KEY = "quizmocha:report:last";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

/**
 * Copies text using the async Clipboard API when allowed and falls back to a
 * temporary textarea + execCommand for browsers/contexts where the async API
 * is unavailable (older Safari, embedded webviews, denied permission).
 */
async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "-9999px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

/**
 * "Hata Bildir" page. When Supabase is configured, the report is inserted
 * into the insert-only `support_reports` table (migration 0004) and success
 * is only claimed after the insert succeeds. Without a configured backend the
 * page says so explicitly and offers the mailto / clipboard fallbacks.
 * Basic spam protection: honeypot field, minimum fill time, per-browser
 * cooldown, and DB length/format checks.
 */
export function ReportContent() {
  const { t } = useLocale();
  const { user } = useAuth();
  const mountedAt = useRef(0);
  const [topic, setTopic] = useState(TOPICS[0].id);
  const [room, setRoom] = useState("");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    mountedAt.current = Date.now();
  }, []);

  function clearFeedback() {
    setCopied(false);
    setSubmitted(false);
  }

  function validate(): { clean: string; cleanRoom: string; cleanContact: string } | null {
    const clean = message.trim();
    if (clean.length < 10) {
      setError(t("reportNeedMessage"));
      clearFeedback();
      return null;
    }
    const cleanContact = contact.trim();
    if (cleanContact && !EMAIL_PATTERN.test(cleanContact)) {
      setError(t("reportInvalidContact"));
      clearFeedback();
      return null;
    }
    const cleanRoom = room.trim().toUpperCase();
    return { clean, cleanRoom, cleanContact };
  }

  function buildReport(): { subject: string; body: string } | null {
    const valid = validate();
    if (!valid) return null;
    const topicLabel = t(
      TOPICS.find((item) => item.id === topic)?.labelKey ?? "reportTopicOther"
    );
    const subject = `[QuizMocha] ${topicLabel}${valid.cleanRoom ? ` · ${valid.cleanRoom}` : ""}`;
    const body = [
      `${t("reportTopicLabel")}: ${topicLabel}`,
      ...(valid.cleanRoom ? [`${t("reportRoomLabel")}: ${valid.cleanRoom}`] : []),
      ...(valid.cleanContact
        ? [`${t("reportContactLabel")}: ${valid.cleanContact}`]
        : []),
      "",
      valid.clean,
    ].join("\n");
    return { subject, body };
  }

  function openMailto(report: { subject: string; body: string }) {
    window.location.href = `mailto:${config.supportEmail}?subject=${encodeURIComponent(
      report.subject
    )}&body=${encodeURIComponent(report.body)}`;
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setSubmitted(false);
    setCopied(false);

    // Honeypot: real users never see or fill this field. Reject silently
    // without claiming the report was stored.
    if (honeypot.trim()) {
      setError(t("reportSubmitFailed"));
      return;
    }

    const valid = validate();
    if (!valid) return;

    const now = Date.now();
    if (now - mountedAt.current < MIN_FILL_MS) {
      setError(t("reportTooFast"));
      return;
    }
    try {
      const last = Number(localStorage.getItem(REPORT_COOLDOWN_KEY) ?? "0");
      if (Number.isFinite(last) && now - last < COOLDOWN_MS) {
        const seconds = Math.ceil((COOLDOWN_MS - (now - last)) / 1000);
        setError(fill(t("reportCooldown"), { s: seconds }));
        return;
      }
    } catch {
      // Storage may be unavailable in private modes; the DB still applies
      // its own checks, and the other client guards still run.
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError(t("reportNotConfigured"));
      return;
    }

    setSubmitting(true);
    setError(null);
    const { error: insertError } = await supabase.from("support_reports").insert({
      topic,
      room_code: valid.cleanRoom || null,
      message: valid.clean,
      contact: valid.cleanContact || null,
      user_id: user?.id ?? null,
    });
    setSubmitting(false);

    if (insertError) {
      console.warn("QuizMocha: report could not be recorded", insertError.message);
      const code = (insertError as { code?: string }).code;
      setError(
        t(
          code === "42P01" || code === "PGRST205"
            ? "reportNotConfigured"
            : "reportSubmitFailed"
        )
      );
      return;
    }

    try {
      localStorage.setItem(REPORT_COOLDOWN_KEY, String(now));
    } catch {
      // ignore: storage is optional
    }
    setSubmitted(true);
    setMessage("");
    setRoom("");
    setContact("");
  }

  function onEmail() {
    setSubmitted(false);
    setCopied(false);
    const report = buildReport();
    if (!report) return;
    setError(null);
    openMailto(report);
  }

  async function onCopy() {
    const report = buildReport();
    if (!report) return;
    setError(null);
    const text = `${t("reportTitle")} — ${config.supportEmail}\n${report.subject}\n\n${report.body}`;
    const ok = await writeClipboard(text);
    if (ok) {
      setCopied(true);
    } else {
      setError(t("reportCopyFailed"));
      setCopied(false);
    }
  }

  return (
    <AuthShell title={t("reportTitle")} subtitle={t("reportSubtitle")}>
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <label className="auth-field">
          <span className="label">{t("reportTopicLabel")}</span>
          <span className="select-wrap">
            <select
              className="field"
              name="topic"
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                clearFeedback();
              }}
            >
              {TOPICS.map((item) => (
                <option key={item.id} value={item.id}>
                  {t(item.labelKey)}
                </option>
              ))}
            </select>
          </span>
        </label>

        <label className="auth-field">
          <span className="label">{t("reportRoomLabel")}</span>
          <input
            className="field uppercase tracking-[0.18em] placeholder:normal-case placeholder:tracking-normal"
            name="room"
            value={room}
            onChange={(e) => {
              setRoom(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
              clearFeedback();
            }}
            maxLength={8}
            placeholder={t("roomCodePlaceholder")}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </label>

        <label className="auth-field">
          <span className="label">{t("reportMessageLabel")}</span>
          <textarea
            className="field"
            name="message"
            rows={6}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              clearFeedback();
              if (error) setError(null);
            }}
            placeholder={t("reportMessagePlaceholder")}
            maxLength={2000}
            required
            aria-describedby="report-message-hint"
          />
          <span id="report-message-hint" className="auth-hint">
            {t("reportMessageHint")}
          </span>
        </label>

        <label className="auth-field">
          <span className="label">{t("reportContactLabel")}</span>
          <input
            className="field"
            type="email"
            name="contact"
            value={contact}
            onChange={(e) => {
              setContact(e.target.value);
              clearFeedback();
            }}
            placeholder={t("reportContactLabelPlaceholder")}
            maxLength={200}
            autoComplete="email"
          />
        </label>

        {/* Honeypot — hidden from sighted users and assistive tech. */}
        <div className="report-hp" aria-hidden="true">
          <label>
            {t("reportHoneypot")}
            <input
              type="text"
              name="website"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
            />
          </label>
        </div>

        <p className="auth-hint">{t("reportSubmitHint")}</p>

        {submitted && (
          <p className="auth-notice is-ok" role="status">
            <CheckIcon size={16} strokeWidth={3} /> {t("reportSubmitted")}
          </p>
        )}
        {copied && (
          <p className="auth-notice is-ok" role="status">
            <CheckIcon size={16} strokeWidth={3} /> {t("reportCopied")}
          </p>
        )}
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
          disabled={submitting}
        >
          {submitting ? (
            <>
              <span className="spinner" aria-hidden="true" />
              {t("reportSending")}
            </>
          ) : (
            t("reportSubmit")
          )}
        </button>
        <button
          type="button"
          className="stock w-full"
          onClick={onEmail}
          disabled={submitting}
        >
          {t("reportSend")}
        </button>
        <button
          type="button"
          className="stock w-full"
          onClick={() => void onCopy()}
          disabled={submitting}
        >
          {t("reportCopy")}
        </button>
      </form>

      <div className="auth-divider">
        <span>{t("or")}</span>
      </div>

      <div className="report-direct">
        <span className="label">{t("reportDirectTitle")}</span>
        <p className="auth-hint m-0">{t("reportDirectText")}</p>
        <a className="report-mail" href={`mailto:${config.supportEmail}`}>
          {config.supportEmail}
        </a>
      </div>
      <p className="auth-hint mt-3 text-center">{t("reportHint")}</p>
    </AuthShell>
  );
}
