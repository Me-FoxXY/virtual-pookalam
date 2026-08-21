import { AnimatePresence, motion } from "framer-motion";
import { useCarpetStore } from "../lib/carpetStore";

interface Props {
  onClose: () => void;
  dismissed: boolean;
}

/** Celebration shown when every petal is coloured. */
export function CompletionOverlay({ onClose, dismissed }: Props) {
  const painted = useCarpetStore((s) => s.painted);
  const total = useCarpetStore((s) => s.total);
  const complete = total > 0 && painted >= total;

  return (
    <AnimatePresence>
      {complete && !dismissed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] grid place-items-center bg-black/70 px-6 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 20 }}
            className="relative max-w-md overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-card)] p-8 text-center shadow-2xl"
          >
            <div className="mb-3 text-6xl">🪔</div>
            <h2 className="font-[var(--font-display)] text-2xl font-bold">Our Pookkalam is complete!</h2>
            <p className="mt-2 text-sm text-[var(--color-text-muted)]">
              All {total} petals coloured by our community, together. Happy Onam! 🌸
            </p>
            <button
              onClick={onClose}
              className="mt-6 rounded-xl bg-[var(--color-blurple)] px-5 py-2.5 font-semibold text-white transition-colors hover:bg-[var(--color-blurple-hover)]"
            >
              Admire the carpet
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
