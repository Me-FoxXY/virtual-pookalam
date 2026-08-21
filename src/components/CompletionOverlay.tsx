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
            className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-white/20 bg-forest-950 p-6 sm:p-8 text-center text-white shadow-2xl backdrop-blur"
          >
            <div className="mb-3 text-5xl sm:text-6xl">🪔</div>
            <h2 className="font-display text-xl sm:text-2xl font-bold">Our Pookkalam is complete!</h2>
            <p className="mt-2 text-xs sm:text-sm text-white/80 leading-relaxed">
              All {total} petals coloured by our community, together. Happy Onam! 🌸
            </p>
            <button
              onClick={onClose}
              className="mt-6 w-full rounded-2xl bg-forest-grad px-5 py-3 font-semibold text-white shadow-soft transition-all hover:shadow-glow active:scale-98 cursor-pointer"
            >
              Admire the carpet
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
