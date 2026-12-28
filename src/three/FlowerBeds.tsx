import * as THREE from "three";
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import type { Stroke, PaintPoint } from "../hooks/usePainting";
import type { Section } from "../lib/types";
import { useCarpetStore } from "../lib/carpetStore";
import { hexOf, ghostHexOf, previewHexOf } from "../lib/palette";
import { surfaceOf } from "../lib/surfaces";
import { useFlowerTextures } from "./flowerTexture";
import { buildBoard, surfaces } from "./boardGeometry";

interface Props {
  sections: Section[];
  strokes: ReadonlyMap<string, Stroke>;
  selectedId: string | null;
  guide: "guide" | "preview" | "gaps";
  reducedMotion: boolean;
  onSelect: (section: Section, point: PaintPoint) => void;
  onHover: (section: Section | null) => void;
}
const highlight = new THREE.Color("#ffd489");
const flash = new THREE.Color("#fff2a8");

export const FlowerBeds = memo(function FlowerBeds({
  sections,
  selectedId,
  strokes,
  guide,
  reducedMotion,
  onSelect,
  onHover,
}: Props) {
  const textures = useFlowerTextures();
  const cells = useCarpetStore((s) => s.cells);
  const invalidate = useThree((s) => s.invalidate);
  const board = useMemo(() => buildBoard(sections), [sections]);
  useEffect(() => () => board.geometry.dispose(), [board]);
  const states = useMemo(
    () =>
      board.tiles.map(() => ({
        fill: "",
        key: "",
        tone: new THREE.Color(),
        t: 1,
        animate: null as ReturnType<typeof board.startFill> | null,
      })),
    [board],
  );
  const active = useMemo(() => new Set<number>(), [board]);
  const start = useRef<{ id: number; time: number } | null>(null);

  useLayoutEffect(() => {
    let resort = false;
    board.tiles.forEach((tile, i) => {
      const { section } = tile;
      const stroke = strokes.get(section.id);
      const cell = stroke ?? cells.get(section.id);
      const picked = selectedId === section.id;
      const key = (picked ? "selected" : "") + (cell && guide !== "gaps" ? "painted" : guide);
      const state = states[i];
      const fill = cell?.color ?? "";
      // When the server echoes our stroke, keep the same animation running.
      if (state.key === key && state.fill === fill && !(reducedMotion && state.animate)) return;
      const painted = !!cell && state.key !== "" && state.fill !== fill;
      state.animate?.(1);
      state.animate = null;
      active.delete(i);
      const previous = painted && !reducedMotion ? state.tone.clone() : null;
      state.fill = fill;
      state.key = key;
      const surface = surfaceOf[cell?.color ?? section.correctColor];
      if (surface !== tile.surface) {
        tile.surface = surface;
        resort = true;
      }
      if (guide === "gaps") {
        if (cell) state.tone.set(hexOf(cell.color)).multiplyScalar(0.045);
        else state.tone.set(hexOf(section.correctColor)).lerp(flash, 0.23);
      } else {
        state.tone.set(
          cell
            ? hexOf(cell.color)
            : guide === "preview"
              ? previewHexOf(section.correctColor)
              : ghostHexOf(section.correctColor),
        );
      }
      if (picked) state.tone.lerp(highlight, 0.56);
      if (previous) {
        const [x, y] = section.centroid;
        state.animate = board.startFill(i, stroke?.point ?? { x, y }, previous, state.tone);
        state.t = 0;
        active.add(i);
      } else board.tint(i, state.tone);
    });
    if (resort) board.regroup();
    invalidate();
  }, [board, states, active, cells, strokes, selectedId, guide, reducedMotion, invalidate]);

  // A single frame callback animates just the sections currently blooming.
  useFrame((_, dt) => {
    if (!active.size) return;
    for (const i of active) {
      const state = states[i];
      state.t = Math.min(1, state.t + Math.min(dt, 0.07) / 0.54);
      state.animate?.(state.t);
      if (state.t === 1) {
        active.delete(i);
        state.animate = null;
      }
    }
    invalidate();
  });
  return (
    <mesh
      geometry={board.geometry}
      raycast={board.raycast}
      castShadow
      receiveShadow
      onPointerDown={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        start.current = { id: e.instanceId!, time: e.timeStamp };
      }}
      onPointerUp={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        const down = start.current;
        start.current = null;
        if (!down || e.instanceId !== down.id || e.timeStamp - down.time > 500) return;
        const local = e.object.worldToLocal(e.point.clone());
        onSelect(sections[down.id], { x: local.x, y: local.y });
      }}
      onPointerMove={(e) => {
        e.stopPropagation();
        if (e.pointerType !== "touch" && !e.buttons) onHover(sections[e.instanceId!]);
      }}
      onPointerOut={() => onHover(null)}
    >
      {surfaces.map((s, i) => (
        <meshStandardMaterial
          key={s}
          attach={"material-" + i}
          vertexColors
          roughness={0.84}
          map={textures[s]}
          bumpMap={textures[s]}
          bumpScale={0.018}
        />
      ))}
    </mesh>
  );
});
