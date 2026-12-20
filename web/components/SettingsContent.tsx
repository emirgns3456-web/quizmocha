"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AuthShell } from "./AuthShell";
import { CheckIcon, DownloadIcon, MuteIcon, VolumeIcon } from "./icons";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useLocale, type TranslationKey } from "@/lib/i18n";
import { useSettings, type MotionPref, type ThemePref } from "@/lib/settings";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const THEMES: { id: ThemePref; key: TranslationKey }[] = [
  { id: "system", key: "themeSystem" },
  { id: "light", key: "themeLight" },
  { id: "dark", key: "themeDark" },
];

const MOTIONS: { id: MotionPref; key: TranslationKey }[] = [
  { id: "system", key: "motionSystem" },
  { id: "reduce", key: "motionReduce" },
  { id: "full", key: "motionFull" },
];

function Segmented({
  label,
  hint,
  value,
  options,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
}) {
  return (
    <div className="settings-group">
      <p className="label settings-label">{label}</p>
      <p className="auth-hint settings-hint">{hint}</p>
      <div className="settings-seg" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`settings-seg-btn${value === option.id ? " is-active" : ""}`}
            aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
          >
            {value === option.id && <CheckIcon size={14} strokeWidth={3} />}
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SettingsContent() {
  const { locale, setLocale, t } = useLocale();
  const { settings, update } = useSettings();
  const { configured, user } = useAuth();
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } catch {
      // The prompt can be dismissed or unsupported; the button simply stays hidden next time.
    }
    setInstallPrompt(null);
  }

  return (
    <AuthShell title={t("settingsTitle")} subtitle={t("settingsSubtitle")}>
      <div className="settings-list">
        <Segmented
          label={t("settingsLanguage")}
          hint={t("settingsLanguageHint")}
          value={locale}
          options={[
            { id: "tr", label: "Türkçe" },
            { id: "en", label: "English" },
          ]}
          onChange={(id) => setLocale(id === "en" ? "en" : "tr")}
        />

        <Segmented
          label={t("settingsTheme")}
          hint={t("settingsThemeHint")}
          value={settings.theme}
          options={THEMES.map((item) => ({ id: item.id, label: t(item.key) }))}
          onChange={(id) => update({ theme: id as ThemePref })}
        />

        <Segmented
          label={t("settingsMotion")}
          hint={t("settingsMotionHint")}
          value={settings.motion}
          options={MOTIONS.map((item) => ({ id: item.id, label: t(item.key) }))}
          onChange={(id) => update({ motion: id as MotionPref })}
        />

        <div className="settings-group">
          <p className="label settings-label">{t("settingsSound")}</p>
          <p className="auth-hint settings-hint">{t("settingsSoundHint")}</p>
          <button
            type="button"
            role="switch"
            aria-checked={settings.sound}
            className={`settings-switch${settings.sound ? " is-on" : ""}`}
            onClick={() => update({ sound: !settings.sound })}
          >
            {settings.sound ? <VolumeIcon size={17} /> : <MuteIcon size={17} />}
            <span>{settings.sound ? t("soundOn") : t("soundOff")}</span>
            <span className="settings-switch-track" aria-hidden="true">
              <span className="settings-switch-thumb" />
            </span>
          </button>
        </div>

        <div className="settings-group">
          <p className="label settings-label">{t("settingsInstall")}</p>
          <p className="auth-hint settings-hint">{t("settingsInstallHint")}</p>
          {installPrompt ? (
            <button type="button" className="stock stock-sm self-start" onClick={() => void install()}>
              <DownloadIcon size={16} />
              {t("settingsInstall")}
            </button>
          ) : (
            <p className="auth-hint settings-hint">{t("settingsInstallUnavailable")}</p>
          )}
        </div>

        <div className="settings-links">
          {configured && user && (
            <Link href="/account" className="stock stock-sm">
              {t("settingsAccount")}
            </Link>
          )}
          {configured && user && (
            <Link href="/history" className="stock stock-sm">
              {t("settingsHistory")}
            </Link>
          )}
          <Link href="/create" className="stock stock-sm">
            {t("quickStudio")}
          </Link>
          <Link href="/top100" className="stock stock-sm">
            {t("quickLeaderboard")}
          </Link>
        </div>

        <p className="auth-hint text-center">{t("settingsSavedLocally")}</p>
      </div>
    </AuthShell>
  );
}
