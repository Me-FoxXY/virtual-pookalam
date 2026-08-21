import { useCarpetStore } from "./carpetStore";
import { fetchCarpet } from "./api";

const POLL_MS = 2000;

/**
 * Realtime-by-polling: fetch the full carpet snapshot on start (bootstrap),
 * then every ~2s apply any changed cells. The version-dedup in the store means
 * unchanged cells are ignored and only genuinely new fills trigger a bloom.
 */
export function startCarpet(): () => void {
  let disposed = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let bootstrapped = false;

  const tick = async () => {
    const rows = await fetchCarpet();
    if (disposed) return;
    const store = useCarpetStore.getState();
    if (!bootstrapped) {
      store.bootstrap(rows);
      bootstrapped = true;
    } else {
      for (const r of rows) store.applyUpdate(r.section_id, r.color, r.version, r.filled_by_name);
    }
    if (!disposed) timer = setTimeout(tick, POLL_MS);
  };

  void tick();

  return () => {
    disposed = true;
    if (timer) clearTimeout(timer);
  };
}
