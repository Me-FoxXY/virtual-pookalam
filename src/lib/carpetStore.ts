import { create } from "zustand";
import type { PaletteColor } from "./palette";
import type { CellState } from "./types";
import { SECTION_COUNT } from "../generated/pookkalam.geometry";

/**
 * Central truth for painted cells. The 3D scene reads `cells` imperatively
 * (in its render loop) and diffs to drive bloom animations, so this store
 * intentionally avoids per-cell React subscriptions. React components only
 * subscribe to cheap aggregates (`painted`, `rev`, `hydrated`).
 *
 * One reconciliation rule everywhere: apply an update only if its version is
 * newer than what we hold. This makes optimistic / local / remote converge.
 */
interface CarpetStore {
  cells: Map<string, CellState>;
  painted: number;
  total: number;
  hydrated: boolean;
  /** Bumped on every mutation so imperative readers can cheaply detect change. */
  rev: number;

  bootstrap: (
    rows: { section_id: string; color: PaletteColor; version: number; filled_by_name: string | null }[],
  ) => void;
  applyUpdate: (id: string, color: PaletteColor, version: number, filledByName: string | null) => void;
  applyOptimistic: (id: string, color: PaletteColor, name: string | null) => CellState | undefined;
  rollback: (id: string, prev: CellState | undefined) => void;
}

export const useCarpetStore = create<CarpetStore>((set, get) => ({
  cells: new Map(),
  painted: 0,
  total: SECTION_COUNT,
  hydrated: false,
  rev: 0,

  bootstrap: (rows) => {
    const cells = new Map<string, CellState>();
    for (const r of rows) {
      cells.set(r.section_id, {
        color: r.color,
        version: r.version,
        filledByName: r.filled_by_name,
      });
    }
    set({ cells, painted: cells.size, hydrated: true, rev: get().rev + 1 });
  },

  applyUpdate: (id, color, version, filledByName) => {
    const cells = get().cells;
    const existing = cells.get(id);
    if (existing && version <= existing.version) return; // stale — ignore
    const wasEmpty = !existing;
    cells.set(id, { color, version, filledByName, pending: false });
    set({
      painted: get().painted + (wasEmpty ? 1 : 0),
      rev: get().rev + 1,
    });
  },

  applyOptimistic: (id, color, name) => {
    const cells = get().cells;
    const prev = existingClone(cells.get(id));
    const nextVersion = (cells.get(id)?.version ?? 0) + 1;
    const wasEmpty = !cells.get(id);
    cells.set(id, { color, version: nextVersion, filledByName: name, pending: true });
    set({ painted: get().painted + (wasEmpty ? 1 : 0), rev: get().rev + 1 });
    return prev;
  },

  rollback: (id, prev) => {
    const cells = get().cells;
    const had = cells.get(id);
    if (prev) {
      cells.set(id, prev);
    } else {
      cells.delete(id);
    }
    set({
      painted: get().painted - (had && !prev ? 1 : 0),
      rev: get().rev + 1,
    });
  },
}));

function existingClone(c: CellState | undefined): CellState | undefined {
  return c ? { ...c } : undefined;
}
