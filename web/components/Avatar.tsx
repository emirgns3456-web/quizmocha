import { parseAvatar } from "@/lib/quips";

export function Avatar({ avatar, size = 32 }: { avatar?: string; size?: number }) {
  const { emoji, color } = parseAvatar(avatar);
  return (
    <span
      className="inline-flex flex-none select-none items-center justify-center rounded-full"
      style={{
        backgroundColor: color,
        width: size,
        height: size,
        fontSize: Math.round(size * 0.52),
        boxShadow:
          "inset 0 0 0 2px rgba(255,255,255,0.32), inset 0 -3px 0 rgba(28,36,48,0.16)",
      }}
    >
      <span aria-hidden="true" style={{ lineHeight: 1 }}>
        {emoji}
      </span>
    </span>
  );
}
