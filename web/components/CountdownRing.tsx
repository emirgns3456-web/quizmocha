"use client";

import { useEffect, useRef, useState } from "react";
import { playUrgentTick } from "@/lib/sound";

/** Circular countdown showing whole seconds remaining, filling out as a ring. */
export function CountdownRing({ deadline }: { deadline: string }) {
  const [fraction, setFraction] = useState(1);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    lastTickRef.current = null;
    const deadlineMs = new Date(deadline).getTime();
    const startMs = Date.now();
    const totalMs = Math.max(deadlineMs - startMs, 1);

    let frame: number;
    function tick() {
      const remaining = deadlineMs - Date.now();
      setFraction(Math.max(remaining / totalMs, 0));
      const nextSeconds = Math.max(Math.ceil(remaining / 1000), 0);
      setSecondsLeft(nextSeconds);
      // Soft tick during the final five seconds, once per number shown.
      if (nextSeconds > 0 && nextSeconds <= 5 && lastTickRef.current !== nextSeconds) {
        lastTickRef.current = nextSeconds;
        playUrgentTick();
      }
      if (remaining > 0) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [deadline]);

  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - fraction);
  const low = fraction <= 0.25 || (secondsLeft > 0 && secondsLeft <= 5);
  const stroke = low ? "var(--c-coral)" : "var(--c-ink)";

  return (
    <div
      className={`timer-ring ${low ? "is-low" : ""}`}
      role="timer"
      aria-label={`${secondsLeft}`}
    >
      <svg width="58" height="58" viewBox="0 0 58 58" className="-rotate-90">
        <circle cx="29" cy="29" r={radius} fill="none" stroke="var(--c-paper-3)" strokeWidth="5" />
        <circle
          cx="29"
          cy="29"
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.2s linear, stroke 0.3s" }}
        />
      </svg>
      <span key={secondsLeft} className="timer-num tnum">
        {secondsLeft}
      </span>
    </div>
  );
}
