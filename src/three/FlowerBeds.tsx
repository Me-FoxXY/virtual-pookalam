import * as THREE from "three";
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import type { Section, CellState } from "../lib/types";
import { useCarpetStore } from "../lib/carpetStore";
import { hexOf, ghostHexOf, previewHexOf } from "../lib/palette";
import { surfaceOf } from "../lib/surfaces";
import { useFlowerTextures } from "./flowerTexture";
import { buildBoard, surfaces } from "./boardGeometry";

interface Props {
  sections: Section[];
  selectedId: string | null;
  guide: "guide" | "preview" | "gaps";
  reducedMotion: boolean;
  onSelect: (section: Section, screen: { x: number; y: number }) => void;
  onHover: (section: Section | null) => void;
}
const highlight = new THREE.Color("#ffd489");
const flash = new THREE.Color("#fff2a8");

export const FlowerBeds = memo(function FlowerBeds({
  sections,
  selectedId,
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
        cell: undefined as CellState | undefined,
        key: "",
        tone: new THREE.Color(),
        t: 1,
      })),
    [board],
  );
  const active = useMemo(() => new Set<number>(), [board]);
  const start = useRef<{ id: number; time: number } | null>(null);

  useLayoutEffect(() => {
    let resort = false;
    board.tiles.forEach((tile, i) => {
      const { section } = tile;
      const cell = cells.get(section.id);
      const picked = selectedId === section.id;
      const key = (picked ? "selected" : "") + (cell && guide !== "gaps" ? "painted" : guide);
      const state = states[i];
      if (state.key === key && state.cell === cell) return;
      const painted = !!cell && state.key !== "" && cell !== state.cell;
      state.cell = cell;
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
      state.t = painted && !reducedMotion ? 0 : 1;
      if (state.t === 0) active.add(i);
      else active.delete(i);
      board.tint(i, state.tone);
    });
    if (resort) board.regroup();
    invalidate();
  }, [board, states, active, cells, selectedId, guide, reducedMotion, invalidate]);

  // A single frame callback animates just the sections currently blooming.
  const tone = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    if (!active.size) return;
    for (const i of active) {
      const state = states[i];
      state.t = Math.min(1, state.t + Math.min(dt, 0.08) / 0.75);
      const pulse = Math.sin(Math.PI * state.t);
      tone.copy(state.tone).lerp(flash, 0.65 * pulse);
      board.tint(i, tone, 1 + 0.32 * pulse);
      if (state.t === 1) active.delete(i);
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
        onSelect(sections[down.id], { x: e.clientX, y: e.clientY });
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
