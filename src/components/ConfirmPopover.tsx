import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { PALETTE, type PaletteColor } from "../lib/palette";
import type { Section } from "../lib/types";

export interface PendingPaint {
  section: Section;
  screen: { x: number; y: number };
}

interface Props {
  pending: PendingPaint | null;
  color: PaletteColor;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Small confirmation prompt anchored to the clicked tile. Colour is applied
 * ONLY after the member presses Confirm (per requirement).
 */
export function ConfirmPopover({ pending, color, busy, onConfirm, onCancel }: Props) {
  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
      if (e.key === "Enter") onConfirm();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending, onCancel, onConfirm]);

  return (
    <AnimatePresence>
      {pending && (
        <motion.div
          key={pending.section.id}
          initial={{ opacity: 0, scale: 0.9, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="pointer-events-auto fixed z-50 w-60 -translate-x-1/2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]/95 p-3.5 shadow-2xl backdrop-blur"
          style={{
            left: clamp(pending.screen.x, 130, window.innerWidth - 130),
            top: clamp(pending.screen.y + 18, 12, window.innerHeight - 150),
          }}
        >
          <p className="text-xs text-[var(--color-text-dim)]">
            Petal <span className="font-mono">{pending.section.code}</span>
          </p>
          <div className="mt-1.5 flex items-center gap-2.5">
            <span
              className="size-8 shrink-0 rounded-lg ring-1 ring-white/20"
              style={{ backgroundColor: PALETTE[color].hex }}
            />
            <p className="text-sm leading-tight">
              Fill with <span className="font-semibold">{PALETTE[color].flower}</span>?
            </p>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              onClick={onConfirm}
              disabled={busy}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--color-blurple)] px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-blurple-hover)] disabled:opacity-60"
            >
              <Check className="size-4" /> {busy ? "Painting…" : "Confirm"}
            </button>
            <button
              onClick={onCancel}
              className="flex items-center justify-center rounded-lg border border-white/10 px-3 py-2 text-sm text-[var(--color-text-muted)] transition-colors hover:bg-white/5"
            >
              <X className="size-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}
