"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { AvatarPicker } from "@/components/AvatarPicker";
import { BrandMark } from "@/components/BrandMark";
import { CheckIcon, CrossIcon, GoogleIcon } from "@/components/icons";
import { useAuth } from "@/lib/auth/AuthProvider";
import { authErrorKey, isValidEmail, isValidUsername } from "@/lib/auth/errors";
import { startGoogleSignIn } from "@/lib/auth/oauth";
import { clearTabOnlySession } from "@/lib/auth/remember";
import { useLocale } from "@/lib/i18n";
import { randomAvatar } from "@/lib/quips";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const { configured, loading, user } = useAuth();
  const { t } = useLocale();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [avatar, setAvatar] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  async function onGoogle() {
    if (busy || googleBusy) return;
    setGoogleBusy(true);
    setError(null);
    setGoogleError(null);
    const failure = await startGoogleSignIn({ next: "/account" });
    if (failure) {
      setGoogleError(t(failure));
      setGoogleBusy(false);
    }
  }

  useEffect(() => {
    // A random starting avatar is only known on the client; picking it after
    // mount avoids a server/client hydration mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAvatar(randomAvatar());
  }, []);

  useEffect(() => {
    if (configured && !loading && user && !busy) router.replace("/account");
  }, [configured, loading, user, busy, router]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || busy) return;

    const cleanUsername = username.trim();
    const cleanEmail = email.trim();

    if (!isValidUsername(cleanUsername)) {
      setError(t("usernameInvalid"));
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setError(t("invalidEmail"));
      return;
    }
    if (password.length < 6) {
      setError(t("passwordTooShort"));
      return;
    }
    if (password !== confirm) {
      setError(t("passwordMismatch"));
      return;
    }
    if (!accepted) {
      setError(t("termsRequired"));
      return;
    }

    setBusy(true);
    setError(null);
    setGoogleError(null);

    // Nicknames are unique case-insensitively. Compare the returned rows in
    // JS because ILIKE treats `_` (allowed in usernames) as a wildcard.
    const { data: matches } = await supabase
      .from("profiles")
      .select("username")
      .ilike("username", cleanUsername);
    const taken = (matches ?? []).some(
      (row) =>
        String((row as { username?: string }).username ?? "").toLowerCase() ===
        cleanUsername.toLowerCase()
    );
    if (taken) {
      setError(t("usernameTaken"));
      setBusy(false);
      return;
    }

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { username: cleanUsername, avatar: avatar || randomAvatar() },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`,
      },
    });

    if (signUpError) {
      setError(t(authErrorKey(signUpError)));
      setBusy(false);
      return;
    }

    // With "Confirm email" turned off, Supabase returns a session right away.
    if (data.session) {
      clearTabOnlySession();
      router.replace("/account");
      router.refresh();
      return;
    }

    setCheckEmail(true);
    setBusy(false);
  }

  return (
    <AuthShell title={t("registerTitle")} subtitle={t("registerSubtitle")}>
      {!configured ? (
        <>
          <p className="auth-notice">{t("authNotConfigured")}</p>
          <p className="auth-switch">
            {t("haveAccount")} <Link href="/login">{t("goLogin")}</Link>
          </p>
        </>
      ) : checkEmail ? (
        <div className="auth-form">
          <p className="auth-notice is-ok" role="status">
            <CheckIcon size={16} strokeWidth={3} /> {t("checkEmail")}
          </p>
          <Link href="/login" className="stock stock-primary w-full">
            {t("goLogin")}
          </Link>
        </div>
      ) : loading || (user && !busy) ? (
        <div className="auth-wait" role="status">
          <BrandMark size={44} className="loading-mark" />
          <span>{t("loading")}</span>
        </div>
      ) : (
        <>
          <form className="auth-form" onSubmit={onSubmit} noValidate>
            <div className="auth-avatar">
              <AvatarPicker value={avatar} onChange={setAvatar} />
              <div className="min-w-0">
                <p className="text-sm font-semibold">{t("pickAvatar")}</p>
                <p className="auth-hint">{t("profileHint")}</p>
              </div>
            </div>

            <label className="auth-field">
              <span className="label">{t("username")}</span>
              <input
                className="field"
                type="text"
                name="username"
                autoComplete="username"
                placeholder={t("usernamePlaceholder")}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={20}
                required
              />
              <span className="auth-hint">{t("usernameHint")}</span>
            </label>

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

            <label className="auth-field">
              <span className="label">{t("password")}</span>
              <span className="relative block">
                <input
                  className="field pr-20"
                  type={showPassword ? "text" : "password"}
                  name="password"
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
              <span className="label">{t("passwordConfirm")}</span>
              <input
                className="field"
                type={showPassword ? "text" : "password"}
                name="password-confirm"
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                maxLength={72}
                required
              />
            </label>

            <div className="auth-check">
              <input
                id="terms-accept"
                type="checkbox"
                name="terms"
                checked={accepted}
                onChange={(e) => {
                  setAccepted(e.target.checked);
                  if (error) setError(null);
                }}
              />
              <label htmlFor="terms-accept">
                {t("termsAgreePrefix")}
                <Link href="/terms" target="_blank" rel="noreferrer">
                  {t("footerTerms")}
                </Link>
                {t("termsAgreeJoin")}
                <Link href="/privacy" target="_blank" rel="noreferrer">
                  {t("footerPrivacy")}
                </Link>
                .
              </label>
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
                  {t("signingUp")}
                </>
              ) : (
                t("signUp")
              )}
            </button>
          </form>

          <p className="auth-switch">
            {t("haveAccount")} <Link href="/login">{t("goLogin")}</Link>
          </p>
        </>
      )}

      <div className="auth-divider">
        <span>{t("or")}</span>
      </div>
      {configured && !checkEmail && !loading && !(user && !busy) && (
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
                {t("googleSignUp")}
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
          <p className="auth-hint auth-google-note">{t("googleTermsNote")}</p>
        </div>
      )}
      <Link href="/" className="stock w-full auth-guest">
        {t("continueAsGuest")}
      </Link>
    </AuthShell>
  );
}
