import { swatchStyle } from "../lib/flowerImages";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X, Sparkles } from "lucide-react";
import { PALETTE, type PaletteColor } from "../lib/palette";
import type { Section } from "../lib/types";

export interface PendingPaint {
  section: Section;
  screen: { x: number; y: number };
}

interface Props {
  pending: PendingPaint | null;
  color: PaletteColor;
  onChangeColor: (color: PaletteColor) => void;
  busy: boolean;
  isMobile: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * How long (ms) after the popover appears before buttons become interactive.
 * Prevents the touchend/click from the same tap that opened the popover
 * from accidentally firing on the Confirm button that appeared under the finger.
 */
const INTERACTION_GUARD_MS = 350;

/**
 * Responsive portal confirmation prompt.
 *
 * On compact screens: bottom-anchored sheet at z-99999 with dark backdrop.
 * On desktop: anchored near the selected tile with smart boundary clamping.
 *
 * Rendered via React Portal into document.body to escape ALL stacking contexts.
 */
export function ConfirmPopover({
  isMobile,
  pending,
  color,
  onChangeColor,
  busy,
  onConfirm,
  onCancel,
}: Props) {
  // Track when each new pending value appears so we can gate interactions.
  const appearedAt = useRef(0);
  // Track whether the guard period has elapsed (forces re-render to enable button).
  const [interactive, setInteractive] = useState(false);

  // Every time a new pending value arrives, reset the interaction guard.
  useEffect(() => {
    if (pending) {
      appearedAt.current = Date.now();
      setInteractive(false);
      const timer = setTimeout(() => setInteractive(true), INTERACTION_GUARD_MS);
      return () => clearTimeout(timer);
    } else {
      setInteractive(false);
    }
  }, [pending?.section.id]);

  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
      if (e.key === "Enter" && interactive && !busy && !(e.target instanceof HTMLButtonElement)) onConfirm();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending, onCancel, onConfirm, interactive, busy]);

  if (!pending) return null;

  const flowerInfo = PALETTE[color];

  // Smart Desktop Position Clamping
  const cardWidth = 260;
  const cardHeight = 220;
  const leftPos = Math.max(
    16,
    Math.min(window.innerWidth - cardWidth - 16, pending.screen.x - cardWidth / 2),
  );
  const topPos = Math.max(
    12,
    Math.min(
      window.innerHeight - cardHeight - 12,
      pending.screen.y + 20 + cardHeight > window.innerHeight - 20
        ? pending.screen.y - cardHeight - 16
        : pending.screen.y + 20,
    ),
  );

  /** Guard all action handlers — reject anything during the guard window. */
  const guardedConfirm = () => {
    if (Date.now() - appearedAt.current < INTERACTION_GUARD_MS) return;
    onConfirm();
  };
  const guardedCancel = () => {
    if (Date.now() - appearedAt.current < INTERACTION_GUARD_MS) return;
    onCancel();
  };

  const content = (
    <AnimatePresence>
      {pending && (
        <div className="fixed inset-0 pointer-events-none" style={{ zIndex: 99999 }}>
          {/* Backdrop overlay on mobile/tablet */}
          {isMobile && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={guardedCancel}
              className="fixed inset-0 bg-black/30 pointer-events-auto"
              style={{ zIndex: 99998 }}
            />
          )}

          {/* Confirmation Dialog Card */}
          <motion.div
            key={pending.section.id}
            initial={isMobile ? { opacity: 0, y: 60 } : { opacity: 0, scale: 0.9, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={isMobile ? { opacity: 0, y: 60 } : { opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            onPointerDown={(e) => e.stopPropagation()}
            className={
              isMobile
                ? "fixed bottom-[max(12px,env(safe-area-inset-bottom))] max-h-[92dvh] overflow-y-auto left-3 right-3 mx-auto max-w-sm rounded-3xl border border-white/25 bg-forest-950/95 p-5 shadow-2xl backdrop-blur text-white pointer-events-auto flex flex-col gap-3.5"
                : "fixed w-[260px] rounded-2xl border border-forest-800/40 bg-forest-950/95 p-4 shadow-2xl backdrop-blur text-white pointer-events-auto flex flex-col gap-3"
            }
            style={{
              zIndex: 99999,
              ...(!isMobile
                ? {
                    left: leftPos,
                    top: topPos,
                  }
                : {}),
            }}
          >
            {/* Header / Info */}
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-emerald-300">
                <Sparkles className="size-3 text-amber-400" />
                Petal <strong className="font-mono text-white">{pending.section.code}</strong>
              </span>
              <button
                onClick={guardedCancel}
                className="text-white/60 hover:text-white transition-colors p-2 cursor-pointer"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Selected Flower Preview */}
            <div className="flex items-center gap-3 bg-white/5 rounded-2xl p-2.5 border border-white/10">
              <span
                className="size-10 shrink-0 rounded-xl ring-2 ring-white/30 shadow-inner"
                style={{ backgroundColor: flowerInfo.hex, ...swatchStyle(color) }}
              />
              <div className="leading-tight">
                <p className="text-xs text-white/70">Fill with flower</p>
                <p className="text-sm font-bold text-white">{flowerInfo.flower}</p>
              </div>
            </div>

            {isMobile && pending.section.correctColor !== color && (
              <button
                className="flex items-center justify-center rounded-xl bg-white/10 gap-2 min-h-11 text-sm font-semibold"
                disabled={!interactive || busy}
                onClick={() => onChangeColor(pending.section.correctColor)}
              >
                <span
                  className="rounded-full size-5 ring-1 ring-white/30"
                  style={{ backgroundColor: PALETTE[pending.section.correctColor].hex }}
                />
                Use {PALETTE[pending.section.correctColor].flower}
              </button>
            )}
            {/* Action Buttons */}
            <div className="flex items-center gap-2 mt-1">
              <button
                onClick={guardedConfirm}
                disabled={busy || !interactive}
                className={`flex-1 flex items-center justify-center gap-2 rounded-xl bg-forest-grad px-4 py-3 text-sm font-bold text-white shadow-soft transition-all hover:shadow-glow active:scale-98 disabled:opacity-50 cursor-pointer ${
                  !interactive ? "pointer-events-none" : ""
                }`}
              >
                <Check className="size-4" /> {busy ? "Painting…" : "Confirm Fill"}
              </button>
              <button
                onClick={guardedCancel}
                disabled={!interactive}
                className={`flex items-center justify-center rounded-xl border border-white/20 bg-white/10 px-3.5 py-3 text-sm font-semibold text-white/80 transition-colors hover:bg-white/20 active:scale-95 cursor-pointer ${
                  !interactive ? "pointer-events-none" : ""
                }`}
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === "undefined") return null;
  return createPortal(content, document.body);
}
