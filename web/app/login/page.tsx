"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { BrandMark } from "@/components/BrandMark";
import { CrossIcon, GoogleIcon } from "@/components/icons";
import { useAuth } from "@/lib/auth/AuthProvider";
import { authErrorKey, isValidEmail } from "@/lib/auth/errors";
import { startGoogleSignIn } from "@/lib/auth/oauth";
import {
  clearTabOnlySession,
  markTabOnlySession,
} from "@/lib/auth/remember";
import { useLocale } from "@/lib/i18n";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { configured, loading, user } = useAuth();
  const { t } = useLocale();
  const next = safeNext(searchParams.get("next"));
  const callbackFailed = searchParams.get("error") === "callback";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    callbackFailed ? t("authGenericError") : null
  );
  const [googleError, setGoogleError] = useState<string | null>(null);

  // Already signed in (or just signed in): continue into the app.
  useEffect(() => {
    if (configured && !loading && user) router.replace(next);
  }, [configured, loading, user, next, router]);

  async function onGoogle() {
    if (busy || googleBusy) return;
    setGoogleBusy(true);
    setError(null);
    setGoogleError(null);
    const failure = await startGoogleSignIn({ next, remember });
    if (failure) {
      setGoogleError(t(failure));
      setGoogleBusy(false);
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || busy) return;

    const cleanEmail = email.trim();
    if (!isValidEmail(cleanEmail)) {
      setError(t("invalidEmail"));
      return;
    }
    if (password.length < 6) {
      setError(t("passwordTooShort"));
      return;
    }

    setBusy(true);
    setError(null);
    setGoogleError(null);
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (authError) {
      setError(t(authErrorKey(authError)));
      setBusy(false);
      return;
    }
    if (remember) clearTabOnlySession();
    else markTabOnlySession();
    router.replace(next);
    router.refresh();
  }

  return (
    <AuthShell title={t("loginTitle")} subtitle={t("loginSubtitle")}>
      {!configured ? (
        <>
          <p className="auth-notice">{t("authNotConfigured")}</p>
          <p className="auth-switch">
            {t("noAccount")} <Link href="/register">{t("goRegister")}</Link>
          </p>
        </>
      ) : loading || user ? (
        <div className="auth-wait" role="status">
          <BrandMark size={44} className="loading-mark" />
          <span>{t("loading")}</span>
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

            <div className="auth-field">
              <div className="label-row">
                <label className="label" htmlFor="login-password">
                  {t("password")}
                </label>
                <Link href="/forgot-password" className="auth-forgot">
                  {t("forgotPassword")}
                </Link>
              </div>
              <span className="relative block">
                <input
                  id="login-password"
                  className="field pr-20"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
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
            </div>

            <label className="auth-check" htmlFor="login-remember">
              <input
                id="login-remember"
                type="checkbox"
                name="remember"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>{t("rememberMe")}</span>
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
                  {t("signingIn")}
                </>
              ) : (
                t("signIn")
              )}
            </button>
          </form>

          <p className="auth-switch">
            {t("noAccount")}{" "}
            <Link href="/register">{t("goRegister")}</Link>
          </p>
        </>
      )}

      <div className="auth-divider">
        <span>{t("or")}</span>
      </div>
      {configured && !loading && !user && (
        <div className="auth-google-block">
          <button
            type="button"
            className="stock auth-google w-full"
            onClick={() => void onGoogle()}
            disabled={busy || googleBusy}
          >
            {googleBusy ? (
              <>
                <span className="spinner" aria-hidden="true" />
                {t("googleConnecting")}
              </>
            ) : (
              <>
                <GoogleIcon size={18} />
                {t("googleSignIn")}
              </>
            )}
          </button>
          {googleError && (
            <p key={googleError} role="alert" className="error-note">
              <span className="error-badge" aria-hidden="true">
                <CrossIcon size={12} strokeWidth={3.2} />
              </span>
              {googleError}
            </p>
          )}
        </div>
      )}
      <Link href="/" className="stock w-full auth-guest">
        {t("continueAsGuest")}
      </Link>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
