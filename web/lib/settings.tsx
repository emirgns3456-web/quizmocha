"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { SOUND_CHANGE_EVENT, isSoundMuted, setSoundMuted } from "./sound";

export type ThemePref = "system" | "light" | "dark";
export type MotionPref = "system" | "reduce" | "full";
export type ResolvedTheme = "light" | "dark";

export interface AppSettings {
  theme: ThemePref;
  motion: MotionPref;
  /** Mirrors sound.ts (the mute toggle in rooms and this setting share one key). */
  sound: boolean;
}

export const SETTINGS_STORAGE_KEY = "quizmocha:settings:v1";

const DEFAULTS: AppSettings = { theme: "system", motion: "system", sound: true };

interface SettingsContextValue {
  settings: AppSettings;
  resolvedTheme: ResolvedTheme;
  update: (patch: Partial<AppSettings>) => void;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULTS,
  resolvedTheme: "light",
  update: () => {},
});

function isTheme(value: unknown): value is ThemePref {
  return value === "system" || value === "light" || value === "dark";
}

function isMotion(value: unknown): value is MotionPref {
  return value === "system" || value === "reduce" || value === "full";
}

function loadStored(): Pick<AppSettings, "theme" | "motion"> {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { theme: "system", motion: "system" };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      theme: isTheme(parsed.theme) ? parsed.theme : "system",
      motion: isMotion(parsed.motion) ? parsed.motion : "system",
    };
  } catch {
    return { theme: "system", motion: "system" };
  }
}

export function resolveTheme(pref: ThemePref): ResolvedTheme {
  if (pref !== "system") return pref;
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function shouldReduceMotion(pref: MotionPref): boolean {
  if (pref === "reduce") return true;
  if (pref === "full") return false;
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export function applyAppearance(settings: Pick<AppSettings, "theme" | "motion">): ResolvedTheme {
  const resolved = resolveTheme(settings.theme);
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  root.dataset.motion = shouldReduceMotion(settings.motion) ? "reduce" : "full";
  return resolved;
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULTS);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");

  useEffect(() => {
    const stored = loadStored();
    const next: AppSettings = { ...stored, sound: !isSoundMuted() };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(next);
    setResolvedTheme(applyAppearance(next));
  }, []);

  useEffect(() => {
    const themeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reapply = () => setResolvedTheme(applyAppearance(settings));
    themeQuery.addEventListener("change", reapply);
    motionQuery.addEventListener("change", reapply);
    return () => {
      themeQuery.removeEventListener("change", reapply);
      motionQuery.removeEventListener("change", reapply);
    };
  }, [settings]);

  useEffect(() => {
    const onSound = (event: Event) => {
      const detail = (event as CustomEvent<{ muted?: boolean }>).detail;
      if (typeof detail?.muted !== "boolean") return;
      setSettings((previous) => ({ ...previous, sound: !detail.muted }));
    };
    window.addEventListener(SOUND_CHANGE_EVENT, onSound);
    return () => window.removeEventListener(SOUND_CHANGE_EVENT, onSound);
  }, []);

  const update = useCallback((patch: Partial<AppSettings>) => {
    setSettings((previous) => {
      const next = { ...previous, ...patch };
      if (typeof patch.sound === "boolean" && patch.sound !== previous.sound) {
        setSoundMuted(!patch.sound);
      }
      try {
        localStorage.setItem(
          SETTINGS_STORAGE_KEY,
          JSON.stringify({ theme: next.theme, motion: next.motion })
        );
      } catch {
        // Storage unavailable (private mode): the choice still applies for this tab.
      }
      setResolvedTheme(applyAppearance(next));
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ settings, resolvedTheme, update }),
    [settings, resolvedTheme, update]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  return useContext(SettingsContext);
}
