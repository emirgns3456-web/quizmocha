const COLORS = ["#f6d455", "#84d9ac", "#ef8a78", "#4d86c4", "#fcf9f1", "#1c2430"];

// Generated once at module load (not during render) so the "random"-looking
// values stay stable across re-renders without upsetting React's purity
// rules — every mount of <Confetti /> reuses this same precomputed burst,
// which is indistinguishable from fresh randomness for a one-off celebration.
const PIECES = Array.from({ length: 72 }, (_, i) => ({
  left: Math.random() * 100,
  delay: Math.random() * 1.5,
  duration: 2.5 + Math.random() * 2.1,
  color: COLORS[i % COLORS.length],
  size: 7 + Math.random() * 7,
  round: i % 4 === 0,
  drift: (Math.random() - 0.5) * 240,
  spin: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540),
}));

/** A short burst of falling paper confetti — pure CSS, no canvas or library. */
export function Confetti() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {PIECES.map((p, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            left: `${p.left}%`,
            top: 0,
            width: p.size,
            height: p.round ? p.size : p.size * 0.48,
            borderRadius: p.round ? "999px" : 3,
            backgroundColor: p.color,
            boxShadow: "0 1px 0 rgba(28,36,48,0.12)",
            animation: `confettiFall ${p.duration}s cubic-bezier(.25,.55,.5,1) ${p.delay}s 2 both`,
            ["--drift" as string]: `${p.drift}px`,
            ["--spin" as string]: `${p.spin}deg`,
          }}
        />
      ))}
    </div>
  );
}
