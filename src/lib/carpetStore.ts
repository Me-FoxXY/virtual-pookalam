import { create } from "zustand";
import type { CellState } from "./types";
import type { Snapshot } from "./room";
import { getDesign } from "./designs";

interface CarpetStore {
  cells: Map<string, CellState>;
  painted: number;
  total: number;
  room: Snapshot | null;
  receive: (room: Snapshot) => void;
}

export const useCarpetStore = create<CarpetStore>((set, get) => ({
  cells: new Map(),
  painted: 0,
  total: 0,
  room: null,
  receive(room) {
    const current = get().room;
    if (current?.code === room.code && current.revision >= room.revision) return;
    const names = new Map(room.members.map((m) => [m.id, m.name]));
    const cells = new Map<string, CellState>();
    for (const c of room.cells) {
      const old = get().cells.get(c.sectionId);
      const unchanged =
        current?.code === room.code && current.generation === room.generation && old?.version === c.version;
      cells.set(
        c.sectionId,
        unchanged
          ? old
          : {
              color: c.color,
              version: c.version,
              filledBy: c.filledBy,
              filledByName: names.get(c.filledBy) ?? null,
            },
      );
    }
    set({ room, cells, painted: cells.size, total: getDesign(room.designId)!.sections.length });
  },
}));
