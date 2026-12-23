import { surfaceOf, type Surface } from "../lib/flowerImages";
import * as THREE from "three";
import { memo, useEffect, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import type { Section } from "../lib/types";
import { useCarpetStore } from "../lib/carpetStore";
import { hexOf, ghostHexOf, previewHexOf } from "../lib/palette";

interface TileProps {
  section: Section;
  geometry: THREE.BufferGeometry;
  textures: Record<Surface, THREE.Texture>;
  selected: boolean;
  showTarget: boolean;
  reducedMotion: boolean;
  onSelect: (section: Section, screen: { x: number; y: number }) => void;
  onHover: (section: Section | null) => void;
}

const BLOOM_SECONDS = 0.75;
const BLACK = new THREE.Color("#000000");
const SELECT_GLOW = new THREE.Color("#f5a24f");
const GOLD_FLASH = new THREE.Color("#fff2a8");

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/**
 * Global timestamp shared across all Tile instances.
 * Set when ANY tile registers a valid tap, read by the Canvas-level
 * onPointerMissed guard to suppress false dismissals.
 */
export let lastTileTapTimestamp = 0;

/**
 * A single colourable flower-mound. Before painting it shows a faint tint of
 * its correct colour (colour-by-number guide); painting "lights it up" with a
 * vibrant 3D floral bloom bounce and emissive golden sparkle.
 */
export const Tile = memo(function Tile({
  section,
  geometry,
  textures,
  selected,
  showTarget,
  reducedMotion,
  onSelect,
  onHover,
}: TileProps) {
  const cell = useCarpetStore((s) => s.cells.get(section.id));
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  const texture = textures[surfaceOf[cell?.color ?? section.correctColor]];
  const painted = !!cell;
  const targetHex = painted
    ? hexOf(cell!.color)
    : showTarget
      ? previewHexOf(section.correctColor)
      : ghostHexOf(section.correctColor);

  const anim = useRef({
    t: 1,
    playing: false,
    pop: false,
    from: new THREE.Color(targetHex),
    to: new THREE.Color(targetHex),
  });
  const prev = useRef<{ key: string; painted: boolean } | null>(null);

  useEffect(() => {
    const key = `${targetHex}:${cell?.version ?? 0}`;
    if (prev.current?.key === key) return;
    const first = prev.current === null;
    const isPaintEvent = painted && (!prev.current?.painted || (cell?.version ?? 0) > 0);
    prev.current = { key, painted };

    const mat = matRef.current;
    if (!mat) return;
    anim.current.from.copy(mat.color);
    anim.current.to.set(targetHex);
    mat.roughness = painted ? 0.62 : 0.9;

    if (first || reducedMotion) {
      mat.color.set(targetHex);
      anim.current.t = 1;
      anim.current.playing = false;
      return;
    }
    anim.current.t = 0;
    anim.current.playing = true;
    anim.current.pop = isPaintEvent;
  }, [targetHex, painted, cell, reducedMotion]);

  useFrame(({ invalidate }, delta) => {
    const a = anim.current;
    const mesh = meshRef.current;
    const mat = matRef.current;
    if (!mesh || !mat) return;
    const wantGlow = selected ? 0.5 : 0;

    if (a.playing || Math.abs(mat.emissiveIntensity - wantGlow) > 0.01) invalidate();
    if (a.playing) {
      a.t = Math.min(1, a.t + delta / BLOOM_SECONDS);
      easeOutBack(a.t);

      // Smooth color morphing
      mat.color.copy(a.from).lerp(a.to, Math.min(1, a.t * 1.2));

      if (a.pop) {
        // Satisfying 3D Flower Blooming Bounce
        // Local Z is the height of the flower, even when the board is tilted.
        mesh.scale.z = 1 + Math.sin(Math.PI * a.t) * 0.32;

        // Radiant Golden Sparkle Emissive Flash
        mat.emissive.copy(GOLD_FLASH).lerp(a.to, a.t);
        mat.emissiveIntensity = Math.sin(Math.PI * a.t) * 1.5 + wantGlow;
      }

      if (a.t >= 1) {
        a.playing = false;
        mesh.scale.set(1, 1, 1);
        mat.emissiveIntensity = wantGlow;
        mat.emissive.copy(selected ? SELECT_GLOW : BLACK);
      }
    } else {
      const next = mat.emissiveIntensity + (wantGlow - mat.emissiveIntensity) * Math.min(1, delta * 12);
      mat.emissiveIntensity = next;
      if (selected) mat.emissive.copy(SELECT_GLOW);
      else if (next < 0.02) {
        mat.emissiveIntensity = 0;
        mat.emissive.copy(BLACK);
      }
    }
  });

  const pointerDownInfo = useRef<{ x: number; y: number; time: number } | null>(null);

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      castShadow
      receiveShadow
      onPointerDown={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        // Record down position using the R3F-provided clientX/Y which are
        // always reliable (R3F normalises touch events into pointer events).
        pointerDownInfo.current = {
          x: e.clientX,
          y: e.clientY,
          time: e.timeStamp,
        };
      }}
      onPointerUp={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (!pointerDownInfo.current) return;
        const start = pointerDownInfo.current;
        pointerDownInfo.current = null;

        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        const dist = Math.hypot(dx, dy);
        const elapsed = e.timeStamp - start.time;

        // Valid single tap: small movement + short press
        if (dist < (e.pointerType === "touch" ? 10 : 5) && elapsed < 500) {
          // Mark the global timestamp so Canvas onPointerMissed can be suppressed
          lastTileTapTimestamp = Date.now();
          onSelect(section, { x: e.clientX, y: e.clientY });
        }
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onHover(section);
      }}
      onPointerOut={() => onHover(null)}
    >
      <meshStandardMaterial
        ref={matRef}
        color={targetHex}
        vertexColors
        roughness={0.9}
        metalness={0}
        bumpMap={texture}
        map={texture}
        bumpScale={0.018}
      />
    </mesh>
  );
});
