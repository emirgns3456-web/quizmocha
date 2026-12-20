"use client";

// Tiny synthesized sound effects via the Web Audio API — no audio files to
// ship or license. A shared AudioContext is created lazily on first use
// since browsers block audio until a user gesture has happened anyway.
let ctx: AudioContext | null = null;

const MUTE_KEY = "quizmocha:sound-muted";
let mutedCache: boolean | null = null;

/** Whether the player has muted game sounds (persisted per browser). */
export function isSoundMuted(): boolean {
  if (mutedCache === null) {
    try {
      mutedCache = localStorage.getItem(MUTE_KEY) === "1";
    } catch {
      mutedCache = false;
    }
  }
  return mutedCache;
}

export const SOUND_CHANGE_EVENT = "quizmocha:sound";

export function setSoundMuted(next: boolean) {
  mutedCache = next;
  try {
    localStorage.setItem(MUTE_KEY, next ? "1" : "0");
  } catch {
    // Storage can be unavailable in private modes; the in-memory cache still works.
  }
  try {
    window.dispatchEvent(new CustomEvent(SOUND_CHANGE_EVENT, { detail: { muted: next } }));
  } catch {
    // CustomEvent is unavailable only in exotic environments; ignore.
  }
}

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AudioCtx();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq: number, startOffset: number, duration: number, type: OscillatorType = "sine", gain = 0.15) {
  if (isSoundMuted()) return;
  const audio = getContext();
  if (!audio) return;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const startAt = audio.currentTime + startOffset;
  g.gain.setValueAtTime(gain, startAt);
  g.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
  osc.connect(g);
  g.connect(audio.destination);
  osc.start(startAt);
  osc.stop(startAt + duration);
}

/** A bright two-note rising chime for a correct answer. */
export function playCorrect() {
  tone(660, 0, 0.12, "sine", 0.18);
  tone(880, 0.1, 0.18, "sine", 0.18);
}

/** A short low buzz for a wrong answer. */
export function playWrong() {
  tone(180, 0, 0.25, "sawtooth", 0.12);
}

/** A quiet click for UI interactions (e.g. picking an answer). */
export function playTick() {
  tone(440, 0, 0.05, "square", 0.06);
}

/** A rising three-note sparkle when a player reaches a streak milestone. */
export function playStreak() {
  tone(660, 0, 0.1, "sine", 0.13);
  tone(880, 0.09, 0.12, "sine", 0.13);
  tone(1100, 0.19, 0.2, "sine", 0.12);
}

/** A short papery tick during the last five seconds of a question. */
export function playUrgentTick() {
  tone(760, 0, 0.035, "square", 0.05);
}

/** A cheerful little fanfare for the final podium. */
export function playFinish() {
  tone(523.25, 0, 0.13, "sine", 0.14);
  tone(659.25, 0.11, 0.13, "sine", 0.14);
  tone(783.99, 0.22, 0.14, "sine", 0.14);
  tone(1046.5, 0.34, 0.36, "sine", 0.15);
  tone(1318.5, 0.36, 0.3, "triangle", 0.05);
}

/** Light haptic feedback on phones (silent when sounds are muted). */
export function vibrate(pattern: number | number[]) {
  if (isSoundMuted()) return;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch {
    // Haptics are a progressive enhancement; ignore devices without support.
  }
}
