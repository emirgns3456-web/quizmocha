"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckIcon, CrossIcon } from "./icons";
import { readConsent, writeConsent, type AdConsent } from "@/lib/consent";
import { useLocale } from "@/lib/i18n";

/**
 * Footer trigger + accessible dialog for the visitor's advertising-cookie
 * preference. The preference is real (persisted locally and broadcast), but
 * the app loads no ad script; see lib/consent.ts. Vercel Analytics is
 * cookieless and not gated by this choice. Keeping the choice in one place
 * lets a future AdSense integration honour it rather than inventing consent.
 */
export function ConsentPreferences() {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<AdConsent | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const trigger = triggerRef.current;

    const dialog = dialogRef.current;
    const focusFirst = () => {
      const target = dialog?.querySelector<HTMLElement>(
        ".consent-actions button, .modal-head button"
      );
      target?.focus();
    };
    const timer = window.setTimeout(focusFirst, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      const nodes = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((node) => node.getClientRects().length > 0);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKeyDown);
      (trigger ?? returnFocusRef.current)?.focus();
      returnFocusRef.current = null;
    };
  }, [open]);

  function openDialog() {
    setChoice(readConsent()?.ads ?? null);
    setSaved(false);
    setError(null);
    setOpen(true);
  }

  function choose(value: AdConsent) {
    try {
      writeConsent(value);
      setChoice(value);
      setSaved(true);
      setError(null);
    } catch {
      setSaved(false);
      setError(t("consentSaveFailed"));
    }
  }

  const statusLabel =
    choice === "granted"
      ? t("consentStatusGranted")
      : choice === "denied"
        ? t("consentStatusDenied")
        : t("consentStatusNone");

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="site-footer-consent"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={openDialog}
      >
        {t("footerConsent")}
      </button>
      {open && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            ref={dialogRef}
            className="modal-card consent-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="consent-title"
            aria-describedby="consent-desc"
          >
            <div className="modal-head">
              <h2 id="consent-title" className="section-title text-xl">
                {t("consentTitle")}
              </h2>
              <button
                type="button"
                className="stock stock-sm"
                onClick={() => setOpen(false)}
              >
                {t("consentClose")}
              </button>
            </div>
            <p id="consent-desc" className="consent-text">
              {t("consentText")}
            </p>
            <p className="consent-current">
              {t("consentCurrent")}: <strong>{statusLabel}</strong>
            </p>
            <div className="consent-actions">
              <button
                type="button"
                className="stock stock-primary"
                aria-pressed={choice === "granted"}
                onClick={() => choose("granted")}
              >
                {choice === "granted" && <CheckIcon size={15} strokeWidth={3} />}
                {t("consentAccept")}
              </button>
              <button
                type="button"
                className="stock"
                aria-pressed={choice === "denied"}
                onClick={() => choose("denied")}
              >
                {choice === "denied" && <CheckIcon size={15} strokeWidth={3} />}
                {t("consentReject")}
              </button>
            </div>
            {saved && (
              <p className="auth-notice is-ok" role="status">
                <CheckIcon size={16} strokeWidth={3} /> {t("consentSaved")}
              </p>
            )}
            {error && (
              <p role="alert" className="error-note">
                <span className="error-badge" aria-hidden="true">
                  <CrossIcon size={12} strokeWidth={3.2} />
                </span>
                {error}
              </p>
            )}
            <p className="consent-policy">
              <Link
                href="/cookies"
                className="how-more"
                onClick={() => setOpen(false)}
              >
                {t("consentPolicy")} <span aria-hidden="true">→</span>
              </Link>
            </p>
          </div>
        </div>
      )}
    </>
  );
}
