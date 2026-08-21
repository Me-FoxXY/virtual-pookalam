import { useCallback, useState } from "react";
import { useCarpetStore } from "../lib/carpetStore";
import { paintSection } from "../lib/api";
import type { PaletteColor } from "../lib/palette";

interface PaintResult {
  ok: boolean;
  error?: string;
}

/**
 * Confirmed paint: optimistic write + bloom (via the store) -> /api/paint ->
 * reconcile the authoritative version, or roll back on error.
 */
export function usePaint(userName: string | null) {
  const [busy, setBusy] = useState(false);

  const paint = useCallback(
    async (sectionId: string, color: PaletteColor): Promise<PaintResult> => {
      const store = useCarpetStore.getState();
      const prev = store.applyOptimistic(sectionId, color, userName);
      setBusy(true);
      try {
        const res = await paintSection(sectionId, color);
        if (!res.ok) {
          store.rollback(sectionId, prev);
          return { ok: false, error: friendlyError(res.status, res.error) };
        }
        if (res.row) {
          store.applyUpdate(sectionId, res.row.color, res.row.version, res.row.filled_by_name);
        }
        return { ok: true };
      } finally {
        setBusy(false);
      }
    },
    [userName],
  );

  return { paint, busy };
}

function friendlyError(status: number, code?: string): string {
  if (status === 429 || code === "slow down") return "Slow down — too many petals at once 🌼";
  if (status === 401) return "Please sign in again to keep painting.";
  if (code === "unknown section") return "That petal doesn't exist anymore.";
  return "Couldn't apply that colour — try again.";
}
