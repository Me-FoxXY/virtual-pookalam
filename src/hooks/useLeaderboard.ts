import { useCarpetStore } from "../lib/carpetStore";

export function useLeaderboard() {
  const room = useCarpetStore((s) => s.room);
  if (!room) return [];
  const counts = new Map<string, number>();
  for (const cell of room.cells) counts.set(cell.filledBy, (counts.get(cell.filledBy) ?? 0) + 1);
  return room.members
    .map((m) => ({ filled_by: m.id, filled_by_name: m.name, sections: counts.get(m.id) ?? 0 }))
    .filter((row) => row.sections > 0)
    .sort((a, b) => b.sections - a.sections);
}
