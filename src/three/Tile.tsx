import * as THREE from "three";
import { useEffect, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import type { Section } from "../lib/types";
import { useCarpetStore } from "../lib/carpetStore";
import { hexOf, ghostHexOf, previewHexOf } from "../lib/palette";

interface TileProps {
  section: Section;
  geometry: THREE.ExtrudeGeometry;
  bumpMap: THREE.Texture;
  selected: boolean;
  showTarget: boolean;
  reducedMotion: boolean;
  onSelect: (section: Section, screen: { x: number; y: number }) => void;
  onHover: (section: Section | null) => void;
}

const BLOOM_SECONDS = 0.6;
const BLACK = new THREE.Color("#000000");
const SELECT_GLOW = new THREE.Color("#5865f2");

/**
 * A single colourable flower-mound. Before painting it shows a faint tint of
 * its correct colour (colour-by-number guide); painting "lights it up" to the
 * vivid colour with a bloom pop. Only its own cell drives re-renders.
 */
export function Tile({ section, geometry, bumpMap, selected, showTarget, reducedMotion, onSelect, onHover }: TileProps) {
  const cell = useCarpetStore((s) => s.cells.get(section.id));
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  const painted = !!cell;
  const targetHex = painted
    ? hexOf(cell!.color)
    : showTarget
      ? previewHexOf(section.correctColor)
      : ghostHexOf(section.correctColor);

  const anim = useRef({ t: 1, playing: false, pop: false, from: new THREE.Color(targetHex), to: new THREE.Color(targetHex) });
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
    // matte for guide, richer for painted flowers
    mat.roughness = painted ? 0.62 : 0.9;

    if (first || reducedMotion) {
      mat.color.set(targetHex);
      anim.current.t = 1;
      anim.current.playing = false;
      return;
    }
    anim.current.t = 0;
    anim.current.playing = true;
    anim.current.pop = isPaintEvent; // pop + glow only on a real paint, not on preview toggles
  }, [targetHex, painted, cell, reducedMotion]);

  useFrame((_, delta) => {
    const a = anim.current;
    const mesh = meshRef.current;
    const mat = matRef.current;
    if (!mesh || !mat) return;
    const wantGlow = selected ? 0.4 : 0;

    if (a.playing) {
      a.t = Math.min(1, a.t + delta / BLOOM_SECONDS);
      const e = easeOutExpo(a.t);
      mat.color.copy(a.from).lerp(a.to, e);
      if (a.pop) {
        mesh.scale.setY(1 + Math.sin(Math.PI * a.t) * 0.5);
        mat.emissive.copy(a.to);
        mat.emissiveIntensity = (1 - a.t) * 0.6 + wantGlow;
      }
      if (a.t >= 1) {
        a.playing = false;
        mesh.scale.setY(1);
        mat.emissiveIntensity = wantGlow;
        if (!selected) mat.emissive.copy(BLACK);
      }
    } else {
      const next = mat.emissiveIntensity + (wantGlow - mat.emissiveIntensity) * Math.min(1, delta * 12);
      mat.emissiveIntensity = next;
      if (selected) mat.emissive.copy(painted ? a.to : SELECT_GLOW);
      else if (next < 0.02) {
        mat.emissiveIntensity = 0;
        mat.emissive.copy(BLACK);
      }
    }
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      castShadow
      receiveShadow
      onPointerDown={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onSelect(section, { x: e.clientX, y: e.clientY });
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
        roughness={0.9}
        metalness={0}
        bumpMap={bumpMap}
        bumpScale={1.4}
      />
    </mesh>
  );
}

function easeOutExpo(x: number) {
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}
