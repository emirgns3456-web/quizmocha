"use client";

import { useState, type FormEvent } from "react";
import { AuthShell } from "./AuthShell";
import { CheckIcon, CrossIcon } from "./icons";
import { config } from "@/lib/config";
import { useLocale, type TranslationKey } from "@/lib/i18n";

const TOPICS: { id: string; labelKey: TranslationKey }[] = [
  { id: "bug", labelKey: "reportTopicBug" },
  { id: "question", labelKey: "reportTopicQuestion" },
  { id: "account", labelKey: "reportTopicAccount" },
  { id: "other", labelKey: "reportTopicOther" },
];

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
 * "Hata Bildir" page. Works without a backend: the message is either opened
 * in the visitor's mail app with a prefilled subject/body or copied to the
 * clipboard so they can send it from wherever they like.
 */
export function ReportContent() {
  const { t } = useLocale();
  const [topic, setTopic] = useState(TOPICS[0].id);
  const [room, setRoom] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function buildReport(): { subject: string; body: string } | null {
    const clean = message.trim();
    if (clean.length < 10) {
      setError(t("reportNeedMessage"));
      setCopied(false);
      return null;
    }
    const topicLabel = t(
      TOPICS.find((item) => item.id === topic)?.labelKey ?? "reportTopicOther"
    );
    const cleanRoom = room.trim().toUpperCase();
    const subject = `[QuizMocha] ${topicLabel}${cleanRoom ? ` · ${cleanRoom}` : ""}`;
    const body = [
      `${t("reportTopicLabel")}: ${topicLabel}`,
      ...(cleanRoom ? [`${t("reportRoomLabel")}: ${cleanRoom}`] : []),
      "",
      clean,
    ].join("\n");
    return { subject, body };
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const report = buildReport();
    if (!report) return;
    setError(null);
    window.location.href = `mailto:${config.supportEmail}?subject=${encodeURIComponent(
      report.subject
    )}&body=${encodeURIComponent(report.body)}`;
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
                setCopied(false);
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
              setCopied(false);
            }}
            maxLength={6}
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
              setCopied(false);
              if (error) setError(null);
            }}
            placeholder={t("reportMessagePlaceholder")}
            maxLength={2000}
            required
          />
          <span className="auth-hint">{t("reportMessageHint")}</span>
        </label>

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

        <button type="submit" className="stock stock-primary w-full text-lg">
          {t("reportSend")}
        </button>
        <button
          type="button"
          className="stock w-full"
          onClick={() => void onCopy()}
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
