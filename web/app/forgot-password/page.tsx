"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { CheckIcon, CrossIcon } from "@/components/icons";
import { useAuth } from "@/lib/auth/AuthProvider";
import { authErrorKey, isValidEmail } from "@/lib/auth/errors";
import { useLocale } from "@/lib/i18n";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const { t } = useLocale();
  const { configured } = useAuth();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || busy) return;

    const cleanEmail = email.trim();
    if (!isValidEmail(cleanEmail)) {
      setError(t("invalidEmail"));
      return;
    }

    setBusy(true);
    setError(null);
    const { error: authError } = await supabase.auth.resetPasswordForEmail(
      cleanEmail,
      {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      }
    );
    setBusy(false);
    if (authError) {
      setError(t(authErrorKey(authError)));
      return;
    }
    setSent(true);
  }

  return (
    <AuthShell title={t("forgotTitle")} subtitle={t("forgotSubtitle")}>
      {!configured ? (
        <>
          <p className="auth-notice">{t("authNotConfigured")}</p>
          <p className="auth-switch">
            <Link href="/login">{t("backToLogin")}</Link>
          </p>
        </>
      ) : sent ? (
        <div className="auth-form">
          <p className="auth-notice is-ok" role="status">
            <CheckIcon size={16} strokeWidth={3} /> {t("resetLinkSent")}
          </p>
          <Link href="/login" className="stock stock-primary w-full">
            {t("backToLogin")}
          </Link>
        </div>
      ) : (
        <>
          <form className="auth-form" onSubmit={onSubmit} noValidate>
            <label className="auth-field">
              <span className="label">{t("email")}</span>
              <input
                className="field"
                type="email"
                name="email"
                inputMode="email"
                autoComplete="email"
                placeholder={t("emailPlaceholder")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                maxLength={254}
                required
              />
            </label>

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
                  {t("sendingResetLink")}
                </>
              ) : (
                t("sendResetLink")
              )}
            </button>
          </form>

          <p className="auth-switch">
            <Link href="/login">{t("backToLogin")}</Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
