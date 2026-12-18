"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { BrandMark } from "@/components/BrandMark";
import { CheckIcon, CrossIcon } from "@/components/icons";
import { useAuth } from "@/lib/auth/AuthProvider";
import { authErrorKey } from "@/lib/auth/errors";
import { useLocale } from "@/lib/i18n";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const { configured, loading, user } = useAuth();
  const { t } = useLocale();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The recovery link lands on /auth/callback, which exchanges the code for a
  // session and redirects here. That session is what authorises the password
  // change; without one the link is stale or was opened in another browser.
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || busy) return;

    if (password.length < 6) {
      setError(t("passwordTooShort"));
      return;
    }
    if (password !== confirm) {
      setError(t("passwordMismatch"));
      return;
    }

    setBusy(true);
    setError(null);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      setError(t(authErrorKey(updateError)));
      return;
    }
    setPassword("");
    setConfirm("");
    setDone(true);
  }

  return (
    <AuthShell title={t("resetTitle")} subtitle={t("resetSubtitle")}>
      {!configured ? (
        <>
          <p className="auth-notice">{t("authNotConfigured")}</p>
          <p className="auth-switch">
            <Link href="/login">{t("backToLogin")}</Link>
          </p>
        </>
      ) : loading ? (
        <div className="auth-wait" role="status">
          <BrandMark size={44} className="loading-mark" />
          <span>{t("loading")}</span>
        </div>
      ) : !user ? (
        <div className="auth-form">
          <p className="auth-notice" role="alert">
            {t("resetLinkInvalid")}
          </p>
          <Link href="/forgot-password" className="stock stock-primary w-full">
            {t("sendResetLink")}
          </Link>
          <Link href="/login" className="stock w-full">
            {t("backToLogin")}
          </Link>
        </div>
      ) : done ? (
        <div className="auth-form">
          <p className="auth-notice is-ok" role="status">
            <CheckIcon size={16} strokeWidth={3} /> {t("passwordUpdated")}
          </p>
          <Link href="/" className="stock stock-primary w-full">
            {t("backToHome")}
          </Link>
        </div>
      ) : (
        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <label className="auth-field">
            <span className="label">{t("newPassword")}</span>
            <span className="relative block">
              <input
                className="field pr-20"
                type={showPassword ? "text" : "password"}
                name="new-password"
                autoComplete="new-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                maxLength={72}
                required
              />
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShowPassword((v) => !v)}
                aria-pressed={showPassword}
              >
                {showPassword ? t("hidePassword") : t("showPassword")}
              </button>
            </span>
            <span className="auth-hint">{t("passwordHint")}</span>
          </label>

          <label className="auth-field">
            <span className="label">{t("newPasswordConfirm")}</span>
            <input
              className="field"
              type={showPassword ? "text" : "password"}
              name="new-password-confirm"
              autoComplete="new-password"
              placeholder="••••••••"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              maxLength={72}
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
                {t("updatingPassword")}
              </>
            ) : (
              t("updatePassword")
            )}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
