"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { Avatar } from "@/components/Avatar";
import { AvatarPicker } from "@/components/AvatarPicker";
import { BrandMark } from "@/components/BrandMark";
import { ProgressionPanel } from "@/components/ProgressionPanel";
import { CheckIcon, CrossIcon, TrashIcon } from "@/components/icons";
import { useAuth } from "@/lib/auth/AuthProvider";
import { isValidUsername } from "@/lib/auth/errors";
import { useLocale } from "@/lib/i18n";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  deriveGameStats,
  fetchGameHistory,
  type GameHistoryRow,
} from "@/lib/gameHistory";

const NAME_KEY = "quizmocha:profile:name";
const AVATAR_KEY = "quizmocha:profile:avatar";

export default function AccountPage() {
  const router = useRouter();
  const { configured, loading, user, profile, signOut, refreshProfile } = useAuth();
  const { locale, t } = useLocale();

  const [results, setResults] = useState<GameHistoryRow[]>([]);
  const [rich, setRich] = useState(false);
  const [resultsLoading, setResultsLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // While a deliberate sign-out is in flight, let handleSignOut send the
    // player home instead of bouncing them to the login screen.
    if (configured && !loading && !user && !signingOut) {
      router.replace("/login?next=%2Faccount");
    }
  }, [configured, loading, user, signingOut, router]);

  useEffect(() => {
    if (!profile) return;
    // Mirror the account profile into the edit form once it arrives.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUsername(profile.username);
    setAvatar(profile.avatar);
  }, [profile]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    let active = true;

    void fetchGameHistory(supabase, user.id).then((result) => {
      if (!active) return;
      if (result.error) {
        console.warn("QuizMocha: game history could not be loaded", result.error);
      }
      setResults(result.rows.slice(0, 500));
      setRich(result.rich);
      setResultsLoading(false);
    });

    return () => {
      active = false;
    };
  }, [user]);

  const stats = useMemo(() => deriveGameStats(results), [results]);

  const percentFormatter = useMemo(
    () =>
      new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US", {
        style: "percent",
        maximumFractionDigits: 0,
      }),
    [locale]
  );

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    [locale]
  );

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user || saving) return;

    const clean = username.trim();
    if (!isValidUsername(clean)) {
      setError(t("usernameInvalid"));
      return;
    }

    setSaving(true);
    setError(null);
    setSaved(false);
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ username: clean, avatar })
      .eq("id", user.id);

    if (updateError) {
      const code = (updateError as { code?: string }).code;
      setError(t(code === "23505" ? "usernameTaken" : "profileSaveFailed"));
      setSaving(false);
      return;
    }

    await refreshProfile();
    try {
      localStorage.setItem(NAME_KEY, clean);
      localStorage.setItem(AVATAR_KEY, avatar);
    } catch {
      // Storage can be unavailable in private modes; the profile is the source of truth.
    }
    setSaved(true);
    setEditing(false);
    setSaving(false);
  }

  async function handleSignOut() {
    setSigningOut(true);
    setError(null);
    try {
      await signOut();
      router.replace("/");
      router.refresh();
    } catch {
      setError(t("signOutFailed"));
      setSigningOut(false);
    }
  }

  async function handleDeleteAccount() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    const { error: rpcError } = await supabase.rpc("delete_own_account");
    if (rpcError) {
      console.warn("QuizMocha: account deletion failed", rpcError.message);
      setDeleteError(t("deleteFailed"));
      setDeleting(false);
      return;
    }
    // The account is gone; clear the local session and return home.
    setSigningOut(true);
    await signOut();
    router.replace("/");
    router.refresh();
  }

  if (!configured) {
    return (
      <AuthShell title={t("accountTitle")}>
        <p className="auth-notice">{t("authNotConfigured")}</p>
      </AuthShell>
    );
  }

  if (loading || !user) {
    return (
      <AuthShell title={t("accountTitle")}>
        <div className="auth-wait" role="status">
          <BrandMark size={44} className="loading-mark" />
          <span>{t("loading")}</span>
        </div>
      </AuthShell>
    );
  }

  if (!profile) {
    return (
      <AuthShell title={t("accountTitle")}>
        <div className="flex flex-col gap-4">
          <p className="auth-notice" role="alert">
            {t("profileMissing")}
          </p>
          <button
            type="button"
            className="stock w-full"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
          >
            {t("logout")}
          </button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t("accountTitle")}>
      <div className="flex flex-col gap-5">
        {/* Profile */}
        <div className="account-hero">
          <Avatar avatar={profile.avatar} size={64} />
          <div className="min-w-0 flex-1">
            <p className="account-eyebrow">{t("accountWelcome")}</p>
            <p className="account-hero-name">{profile.username}</p>
            <p className="account-hero-meta truncate">{user.email}</p>
            <p className="account-hero-meta">
              {t("memberSince")}:{" "}
              {dateFormatter.format(new Date(profile.created_at))}
            </p>
          </div>
        </div>

        {!editing ? (
          <button
            type="button"
            className="stock stock-sm self-start"
            onClick={() => {
              setEditing(true);
              setSaved(false);
              setError(null);
            }}
          >
            {t("editProfile")}
          </button>
        ) : (
          <form className="account-edit" onSubmit={handleSave} noValidate>
            <div className="flex items-center gap-3">
              <AvatarPicker value={avatar} onChange={setAvatar} />
              <p className="auth-hint">{t("profileHint")}</p>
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
            <div className="flex flex-wrap gap-2.5">
              <button
                type="submit"
                className="stock stock-primary stock-sm"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <span className="spinner spinner-sm" aria-hidden="true" />
                    {t("saving")}
                  </>
                ) : (
                  t("save")
                )}
              </button>
              <button
                type="button"
                className="stock stock-sm"
                onClick={() => {
                  setEditing(false);
                  setError(null);
                  setUsername(profile.username);
                  setAvatar(profile.avatar);
                }}
                disabled={saving}
              >
                {t("cancel")}
              </button>
            </div>
          </form>
        )}

        {saved && !error && (
          <p className="auth-notice is-ok" role="status">
            <CheckIcon size={16} strokeWidth={3} /> {t("saved")}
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

        {/* Stats */}
        <div className="account-stats">
          <div className="stat-tile">
            <b className="tnum">{stats.games}</b>
            <span>{t("gamesPlayed")}</span>
          </div>
          <div className="stat-tile">
            <b className="tnum">{stats.best}</b>
            <span>{t("bestScore")}</span>
          </div>
          <div className="stat-tile">
            <b className="tnum">{stats.total}</b>
            <span>{t("totalPoints")}</span>
          </div>
          <div className="stat-tile">
            <b className="tnum">
              {rich && stats.rankedGames > 0 ? stats.wins : "—"}
            </b>
            <span>{t("wins")}</span>
          </div>
          <div className="stat-tile">
            <b className="tnum">
              {rich && stats.winRate !== null
                ? percentFormatter.format(stats.winRate)
                : "—"}
            </b>
            <span>{t("winRate")}</span>
          </div>
          <div className="stat-tile">
            <b className="tnum">
              {rich && stats.accuracy !== null
                ? percentFormatter.format(stats.accuracy)
                : "—"}
            </b>
            <span>{t("accuracy")}</span>
          </div>
        </div>

        <ProgressionPanel
          multiplayerPoints={stats.total}
          multiplayerGames={stats.games}
        />

        {/* Recent games */}
        <div>
          <div className="history-section-head">
            <h2 className="section-title">{t("recentGames")}</h2>
            <Link href="/history" className="stock stock-sm">
              {t("historyViewAll")}
            </Link>
          </div>
          {resultsLoading ? (
            <p className="auth-hint mt-3">{t("loading")}</p>
          ) : results.length === 0 ? (
            <p className="auth-notice mt-3">{t("noGamesYet")}</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {results.slice(0, 10).map((row) => (
                <li key={row.id} className="game-row">
                  <span className="game-row-code tnum">{row.room_code}</span>
                  <span className="min-w-0 flex-1">
                    <span className="game-row-score tnum">
                      {row.score} {t("points")}
                    </span>
                    <span className="game-row-date">
                      {dateFormatter.format(new Date(row.played_at))} · {row.questions}{" "}
                      {t("questions")}
                      {rich && typeof row.rank === "number"
                        ? ` · #${row.rank}`
                        : ""}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="auth-divider">
          <span>{t("or")}</span>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            className="stock w-full"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
          >
            {signingOut ? (
              <span className="spinner" aria-hidden="true" />
            ) : null}
            {t("logout")}
          </button>
          <Link href="/" className="stock stock-primary w-full">
            {t("backToHome")}
          </Link>
        </div>

        <div className="account-danger">
          {!confirmDelete ? (
            <button
              type="button"
              className="account-danger-link"
              onClick={() => {
                setConfirmDelete(true);
                setDeleteError(null);
              }}
            >
              <TrashIcon size={15} /> {t("deleteAccount")}
            </button>
          ) : (
            <div
              className="account-danger-box"
              role="alertdialog"
              aria-labelledby="delete-account-title"
            >
              <p id="delete-account-title" className="account-danger-title">
                <TrashIcon size={16} /> {t("deleteConfirmTitle")}
              </p>
              <p className="auth-hint">{t("deleteConfirmText")}</p>
              {deleteError && (
                <p role="alert" className="error-note">
                  <span className="error-badge" aria-hidden="true">
                    <CrossIcon size={12} strokeWidth={3.2} />
                  </span>
                  {deleteError}
                </p>
              )}
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  className="stock stock-danger stock-sm"
                  onClick={() => void handleDeleteAccount()}
                  disabled={deleting}
                >
                  {deleting ? (
                    <>
                      <span className="spinner spinner-sm" aria-hidden="true" />
                      {t("deletingAccount")}
                    </>
                  ) : (
                    t("deleteConfirmYes")
                  )}
                </button>
                <button
                  type="button"
                  className="stock stock-sm"
                  onClick={() => {
                    setConfirmDelete(false);
                    setDeleteError(null);
                  }}
                  disabled={deleting}
                >
                  {t("cancel")}
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="auth-hint text-center">{t("accountGuestNote")}</p>
      </div>
    </AuthShell>
  );
}
