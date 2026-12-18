"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { AvatarPicker } from "@/components/AvatarPicker";
import { BrandMark } from "@/components/BrandMark";
import { CrossIcon, DiceIcon } from "@/components/icons";
import { useAuth } from "@/lib/auth/AuthProvider";
import { config } from "@/lib/config";
import { randomAvatar, randomNickname } from "@/lib/quips";
import { readStoredLocale, useLocale } from "@/lib/i18n";

const NAME_KEY = "quizmocha:profile:name";
const AVATAR_KEY = "quizmocha:profile:avatar";

type RoomStatus = "checking" | "ok" | "missing";

/**
 * Landing page for invite links (/join/CODE). Friends pick their name and
 * avatar here and then enter the room with those details, instead of opening
 * a room URL as an anonymous default player.
 */
export function JoinRoom({ code }: { code: string }) {
  const router = useRouter();
  const { t } = useLocale();
  const { profile } = useAuth();
  const [status, setStatus] = useState<RoomStatus>("checking");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatus("missing");
      return;
    }
    let cancelled = false;
    fetch(`${config.apiBase}/rooms/${code}`)
      .then((res) => {
        if (cancelled) return;
        // A network hiccup shouldn't block joining: only an explicit 404 means
        // the room is gone. Anything else lets the player try.
        setStatus(res.status === 404 ? "missing" : "ok");
      })
      .catch(() => {
        if (!cancelled) setStatus("ok");
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  useEffect(() => {
    // stored profile is client-only, so read it after mount
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(localStorage.getItem(NAME_KEY) ?? randomNickname(readStoredLocale()));
    setAvatar(localStorage.getItem(AVATAR_KEY) ?? randomAvatar());
  }, []);

  useEffect(() => {
    if (!profile) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(profile.username);
    setAvatar(profile.avatar || randomAvatar());
  }, [profile]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) {
      setError(t("needName"));
      return;
    }
    try {
      localStorage.setItem(NAME_KEY, clean);
      localStorage.setItem(AVATAR_KEY, avatar);
    } catch {
      // private mode — still fine for this game
    }
    const params = new URLSearchParams({ name: clean, avatar });
    router.push(`/room/${code}?${params.toString()}`);
  }

  return (
    <AuthShell title={t("joinTitle")} subtitle={t("joinSubtitle")}>
      {status === "checking" ? (
        <div className="auth-wait" role="status">
          <BrandMark size={44} className="loading-mark" />
          <span>{t("joinChecking")}</span>
        </div>
      ) : status === "missing" ? (
        <div className="auth-form">
          <p className="auth-notice" role="alert">
            {t("joinMissing")}
          </p>
          <button
            type="button"
            className="stock stock-primary w-full"
            onClick={() => router.push("/")}
          >
            {t("backToHome")}
          </button>
        </div>
      ) : (
        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <div className="text-center">
            <p className="label justify-center">{t("roomCode")}</p>
            <p className="join-code tnum">{code}</p>
          </div>

          <div className="auth-avatar">
            <AvatarPicker value={avatar} onChange={setAvatar} />
            <div className="min-w-0">
              <p className="text-sm font-semibold">{t("pickAvatar")}</p>
              <p className="auth-hint">{t("profileHint")}</p>
            </div>
          </div>

          <label className="auth-field">
            <span className="label">{t("namePlaceholder")}</span>
            <span className="relative block">
              <input
                className="field pr-12"
                name="name"
                placeholder={t("namePlaceholder")}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                maxLength={20}
                autoComplete="nickname"
                required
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
            </span>
          </label>

          {error && (
            <p key={error} role="alert" className="error-note">
              <span className="error-badge" aria-hidden="true">
                <CrossIcon size={12} strokeWidth={3.2} />
              </span>
              {error}
            </p>
          )}

          <button type="submit" className="stock stock-primary w-full text-lg">
            {t("joinStart")}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
