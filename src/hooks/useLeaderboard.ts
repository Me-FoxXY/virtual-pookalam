import { useEffect, useRef, useState } from "react";
import { useCarpetStore } from "../lib/carpetStore";
import { fetchLeaderboard, type LeaderRow } from "../lib/api";

export type { LeaderRow };

/**
 * Fetches the leaderboard, refreshing (debounced) whenever the carpet changes.
 */
export function useLeaderboard() {
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const rev = useCarpetStore((s) => s.rev);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setRows(await fetchLeaderboard());
    }, 900);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [rev]);

  return rows;
}
