import { useCallback, useEffect, useRef, useState } from "react";
import { useCarpetStore } from "../lib/carpetStore";
import type { Section } from "../lib/types";
import type { PaletteColor } from "../lib/palette";
import type { useRoom } from "./useRoom";

export interface PaintPoint {
  x: number;
  y: number;
}
export interface Stroke {
  sectionId: string;
  color: PaletteColor;
  point: PaintPoint;
  expectedVersion: number;
}
interface Replacement extends Stroke {
  painter: string;
}

type Change = ReturnType<typeof useRoom>["change"];

// Keep the brush responsive while the server serializes room writes. Only the
// local renderer sees these strokes until the server confirms the room state.
export function usePainting(change: Change, notify: (message: string) => void) {
  const [brush, setBrush] = useState<PaletteColor | null>(null);
  const [replacement, setReplacement] = useState<Replacement | null>(null);
  const [strokes, setStrokes] = useState(new Map<string, Stroke>());
  const queue = useRef(new Map<string, Stroke>());
  const saving = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      queue.current.clear();
    };
  }, []);
  useEffect(() => {
    if (!replacement) return;
    const cancel = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReplacement(null);
    };
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, [replacement]);

  const paint = useCallback(
    async (stroke: Stroke) => {
      setReplacement(null);
      const waiting = queue.current;
      if (waiting.has(stroke.sectionId)) return;
      if (waiting.size >= 12) {
        notify("Saving your flowers. Try again in a moment.");
        return;
      }
      waiting.set(stroke.sectionId, stroke);
      setStrokes(new Map(waiting));
      if (saving.current) return;
      saving.current = true;
      // The room enforces a 200 ms interval between paints per player.
      while (mounted.current && waiting.size) {
        const next = waiting.values().next().value!;
        const { sectionId, color, expectedVersion } = next;
        const error = await change("paint", { sectionId, color, expectedVersion });
        if (!mounted.current) return;
        waiting.delete(sectionId);
        if (error) notify(error);
        setStrokes(new Map(waiting));
        await new Promise((resolve) => window.setTimeout(resolve, 210));
      }
      saving.current = false;
    },
    [change, notify],
  );

  const select = useCallback(
    (section: Section, point: PaintPoint) => {
      setReplacement(null);
      if (queue.current.has(section.id)) return;
      const { room, cells } = useCarpetStore.getState();
      if (!room) return;
      const cell = cells.get(section.id);
      const color = brush ?? section.correctColor;
      if (cell?.color === color) {
        notify("Already filled by " + (cell.filledByName ?? "a guest"));
        return;
      }
      const stroke = { sectionId: section.id, color, point, expectedVersion: cell?.version ?? 0 };
      if (cell && cell.filledBy !== room.me) {
        setReplacement({ ...stroke, painter: cell.filledByName ?? "a guest" });
        return;
      }
      void paint(stroke);
    },
    [brush, paint, notify],
  );
  function choose(color: PaletteColor | null) {
    setBrush(color);
    setReplacement(null);
  }
  return { brush, choose, select, strokes, replacement, paint, cancel: () => setReplacement(null) };
}
