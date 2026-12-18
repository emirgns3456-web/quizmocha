import type { CSSProperties } from "react";

/**
 * The QuizMocha mark: a yellow paper tile holding an ink-outlined coffee cup
 * with a question mark on its sleeve and two animated wisps of steam.
 * Hovering the parent `.brand` tilts the cup; `loading-mark` makes it bob.
 */
export function BrandMark({
  size = 36,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`brand-mark ${className}`.trim()}
      style={{ "--mark": `${size}px` } as CSSProperties}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="2" width="60" height="60" rx="17" fill="var(--c-accent)" />
        <g
          className="mark-steam-group"
          stroke="var(--c-ink)"
          strokeWidth="3.2"
          strokeLinecap="round"
        >
          <path className="mark-steam" d="M24 19c-3-3 3-5 0-8" />
          <path className="mark-steam s2" d="M34.5 18.5c-3-3 3-5 0-8" />
        </g>
        <path
          d="M16 29h26v11a11 11 0 0 1-11 11h-4a11 11 0 0 1-11-11V29z"
          fill="var(--c-card)"
          stroke="var(--c-ink)"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M42 32h4.5a6.5 6.5 0 0 1 0 13H42"
          stroke="var(--c-ink)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M25 36c0-2.2 1.8-3.8 4-3.8s4 1.4 4 3.4c0 1.8-1.2 2.4-2.6 3.2-1 .6-1.4 1.2-1.4 2.4"
          stroke="var(--c-ink)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="29" cy="45.2" r="1.7" fill="var(--c-ink)" />
      </svg>
    </span>
  );
}
