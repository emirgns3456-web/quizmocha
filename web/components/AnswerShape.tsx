/**
 * Kahoot-style answer glyphs: triangle, diamond, circle and square. They give
 * every option a shape cue that works alongside the A–D letter badge and the
 * existing paper palette (no extra colours needed; the glyph inherits its
 * parent's text colour).
 */
export function AnswerShape({ index, size = 18 }: { index: number; size?: number }) {
  const shape = ((index % 4) + 4) % 4;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ display: "block", flex: "none" }}
    >
      {shape === 0 && <path d="M12 3.2 21 19.8H3L12 3.2z" />}
      {shape === 1 && <path d="M12 2.8 21.2 12 12 21.2 2.8 12 12 2.8z" />}
      {shape === 2 && <circle cx="12" cy="12" r="9" />}
      {shape === 3 && <rect x="3.6" y="3.6" width="16.8" height="16.8" rx="2.6" />}
    </svg>
  );
}
