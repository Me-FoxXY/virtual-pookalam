import { AnimatePresence, motion } from "framer-motion";

interface Props {
  message: string | null;
}

export function Toast({ message }: Props) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          className="pointer-events-none fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-full border border-[var(--color-border)] bg-white/95 text-forest-950 px-4 py-2 text-sm shadow-xl backdrop-blur"
        >
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
