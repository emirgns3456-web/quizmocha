"use client";

import { useEffect, useRef, useState } from "react";
import { COLOR_CHOICES, EMOJI_CHOICES, randomAvatar } from "@/lib/quips";
import { useLocale } from "@/lib/i18n";
import { Avatar } from "./Avatar";
import { DiceIcon, PencilIcon } from "./icons";

export function AvatarPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (avatar: string) => void;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [emoji, color] = value.includes("|") ? value.split("|") : ["🙂", COLOR_CHOICES[0]];

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={t("changeAvatar")}
        title={t("changeAvatar")}
        className={`avatar-trigger ${open ? "is-open" : ""}`}
      >
        <span key={value} className="avatar-pop">
          <Avatar avatar={value} size={50} />
        </span>
        <span className="avatar-edit-badge" aria-hidden="true">
          <PencilIcon size={12} strokeWidth={2.6} />
        </span>
      </button>

      {open && (
        <div className="tray" role="dialog" aria-label={t("pickAvatar")}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">{t("pickAvatar")}</span>
            <button
              type="button"
              className="mini-btn"
              onClick={() => onChange(randomAvatar())}
            >
              <DiceIcon size={14} />
              {t("random")}
            </button>
          </div>

          <div className="grid grid-cols-8 gap-1">
            {EMOJI_CHOICES.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => onChange(`${e}|${color}`)}
                aria-label={e}
                aria-pressed={e === emoji}
                className={`emoji-btn ${e === emoji ? "is-active" : ""}`}
                style={e === emoji ? { backgroundColor: `${color}30` } : undefined}
              >
                {e}
              </button>
            ))}
          </div>

          <div
            className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-dashed pt-3"
            style={{ borderColor: "var(--c-rule)" }}
          >
            {COLOR_CHOICES.map((c, i) => (
              <button
                key={c}
                type="button"
                onClick={() => onChange(`${emoji}|${c}`)}
                aria-label={`${t("pickColor")} ${i + 1}`}
                aria-pressed={c === color}
                className={`swatch ${c === color ? "is-active" : ""}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
