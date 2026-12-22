import * as THREE from "three";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { DESIGN_RADIUS } from "../generated/pookkalam.geometry";
import type { Section } from "../lib/types";
import { buildAllGeometries } from "./tileGeometry";
import { useFlowerTextures } from "./flowerTexture";
import { Tile, lastTileTapTimestamp } from "./Tile";

export type ViewPreset = "top" | "tilted" | "angled";

const SCALE = 0.018;

function getPresets(mult: number): Record<ViewPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> {
  return {
    top: { pos: new THREE.Vector3(0, 17 * mult, 0.01), target: new THREE.Vector3(0, 0, 0) },
    tilted: { pos: new THREE.Vector3(0, 12 * mult, 13 * mult), target: new THREE.Vector3(0, 0, 0) },
    angled: { pos: new THREE.Vector3(12 * mult, 8.5 * mult, 12 * mult), target: new THREE.Vector3(0, 0, 0) },
  };
}

interface SceneProps {
  fitRequest: number;
  zoomRequest: { factor: number } | null;
  zoomed: boolean;
  compact: boolean;
  onZoom: (zoom: "fit" | "close" | "max") => void;
  sections: Section[];
  selectedId: string | null;
  view: ViewPreset;
  showTarget: boolean;
  reducedMotion: boolean;
  onSelect: (section: Section, screen: { x: number; y: number }) => void;
  onHover: (section: Section | null) => void;
  onBackgroundClick: () => void;
}

export function PookkalamScene(props: SceneProps) {
  // A second finger cancels the whole tap, including the last finger to lift.
  const pinching = useRef(false);
  const select = useCallback<SceneProps["onSelect"]>(
    (section, screen) => {
      if (!pinching.current) props.onSelect(section, screen);
    },
    [props.onSelect],
  );
  const isMobile = props.compact;

  /**
   * Guard against false onPointerMissed dismissals.
   *
   * On mobile, R3F fires onPointerMissed on the Canvas DOM element for every
   * pointer-up that doesn't hit a mesh with an onPointerDown handler, OR when
   * the raycast "misses" due to touch imprecision. This can fire in the same
   * event loop tick as a valid Tile tap, immediately clearing the pending state.
   *
   * Solution: check the global `lastTileTapTimestamp` exported from Tile.tsx.
   * If a tile was tapped within the last 400ms, suppress the background click.
   */
  const handlePointerMissed = useCallback(() => {
    if (Date.now() - lastTileTapTimestamp < 400) return;
    props.onBackgroundClick();
  }, [props.onBackgroundClick]);

  return (
    <Canvas
      onPointerDownCapture={(e) => {
        pinching.current = e.pointerType === "touch" && !e.isPrimary;
      }}
      frameloop={props.view === "top" ? "demand" : "always"}
      flat
      shadows={!isMobile}
      dpr={[1, isMobile ? 1.75 : 1.6]}
      camera={{
        position: [0, 28, 0.01],
        fov: isMobile ? 50 : 42,
        near: 0.1,
        far: 250,
      }}
      onPointerMissed={handlePointerMissed}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <color attach="background" args={["#15171f"]} />

      <ambientLight intensity={2.05} />
      <hemisphereLight args={["#cfd6ff", "#2a2130", 0.6]} />
      <directionalLight
        position={[9, 17, 7]}
        intensity={2.45}
        castShadow={!isMobile}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0004}
      />
      <pointLight position={[-11, 7, -9]} intensity={0.6} color="#f5a24f" />
      <pointLight position={[9, 5, -10]} intensity={0.3} color="#5865f2" />

      <Suspense fallback={null}>
        <Carpet {...props} onSelect={select} />
        {!isMobile && (
          <ContactShadows
            frames={1}
            position={[0, -0.02, 0]}
            opacity={0.6}
            scale={28}
            blur={2.6}
            far={14}
            resolution={1024}
          />
        )}
      </Suspense>

      <SceneControls {...props} />

      {!isMobile && (
        <EffectComposer enableNormalPass={false}>
          <Bloom
            intensity={0.15}
            luminanceThreshold={0.68}
            luminanceSmoothing={0.9}
            mipmapBlur
            radius={0.65}
          />
          <Vignette offset={0.28} darkness={0.55} eskil={false} />
        </EffectComposer>
      )}
    </Canvas>
  );
}

function Carpet({ sections, selectedId, showTarget, reducedMotion, onSelect, onHover }: SceneProps) {
  const floorTap = useRef<{ x: number; y: number; time: number } | null>(null);
  const geometries = useMemo(() => buildAllGeometries(sections), [sections]);
  const textures = useFlowerTextures();
  useEffect(
    () => () => {
      geometries.forEach((g) => g.dispose());
    },
    [geometries],
  );

  return (
    <group rotation-x={-Math.PI / 2} scale={SCALE}>
      {/* dark floor plate under the carpet */}
      <mesh
        position={[0, 0, -8]}
        receiveShadow
        onPointerDown={(e) => {
          floorTap.current = { x: e.clientX, y: e.clientY, time: e.timeStamp };
        }}
        onPointerUp={(e) => {
          // A touch in a narrow seam can miss both meshes. Offer the nearest
          // petal for confirmation, while leaving larger gaps and drags alone.
          const tap = floorTap.current;
          floorTap.current = null;
          if (
            !tap ||
            e.pointerType !== "touch" ||
            e.timeStamp - tap.time > 500 ||
            Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12
          )
            return;
          const local = e.object.worldToLocal(e.point.clone());
          let closest: Section | undefined;
          let distance = 8;
          for (const section of sections) {
            const poly = section.shape;
            for (let i = 0; i < poly.length; i++) {
              const [x, y] = poly[i],
                [x2, y2] = poly[(i + 1) % poly.length];
              const dx = x2 - x,
                dy = y2 - y;
              const t = THREE.MathUtils.clamp(
                ((local.x - x) * dx + (local.y - y) * dy) / (dx * dx + dy * dy || 1),
                0,
                1,
              );
              const d = Math.hypot(local.x - x - t * dx, local.y - y - t * dy);
              if (d < distance) {
                distance = d;
                closest = section;
              }
            }
          }
          if (closest) onSelect(closest, { x: e.clientX, y: e.clientY });
        }}
      >
        <circleGeometry args={[DESIGN_RADIUS + 40, 80]} />
        <meshStandardMaterial color="#101219" roughness={0.95} metalness={0.05} />
      </mesh>
      {sections.map((s) => (
        <Tile
          key={s.id}
          section={s}
          geometry={geometries.get(s.id)!}
          textures={textures}
          selected={selectedId === s.id}
          showTarget={showTarget}
          reducedMotion={reducedMotion}
          onSelect={onSelect}
          onHover={onHover}
        />
      ))}
    </group>
  );
}

function SceneControls({
  compact,
  view,
  reducedMotion,
  fitRequest,
  zoomRequest,
  zoomed,
  onZoom,
}: SceneProps) {
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const tweening = useRef(true);
  const [autoRotate, setAutoRotate] = useState(!reducedMotion);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const size = useThree((state) => state.size);
  const mult =
    (10.4 / (17 * Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2)))) *
    Math.max(1, size.height / size.width);
  const presets = useMemo(() => getPresets(mult), [mult]);

  useEffect(() => {
    tweening.current = true;
    invalidate();
    setAutoRotate(false);
  }, [view, mult, invalidate, fitRequest]);

  useEffect(() => {
    const orbit = controls.current;
    if (!orbit || !zoomRequest) return;
    tweening.current = false;
    const offset = camera.position.clone().sub(orbit.target);
    offset.setLength(
      THREE.MathUtils.clamp(offset.length() * zoomRequest.factor, orbit.minDistance, orbit.maxDistance),
    );
    camera.position.copy(orbit.target).add(offset);
    orbit.update();
    invalidate();
  }, [zoomRequest, camera, invalidate]);

  useFrame((_, dt) => {
    if (!tweening.current) return;
    invalidate();
    const goal = presets[view];
    const k = reducedMotion ? 1 : Math.min(1, dt * 5);
    camera.position.lerp(goal.pos, k);
    controls.current?.target.lerp(goal.target, k);
    controls.current?.update();
    if (camera.position.distanceTo(goal.pos) < 0.06) {
      tweening.current = false;
      if (!reducedMotion) armIdle();
    }
  });

  const armIdle = () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setAutoRotate(true), 4500);
  };

  useEffect(
    () => () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
    },
    [],
  );

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.17}
      enablePan={zoomed}
      screenSpacePanning={false}
      mouseButtons={{
        LEFT: zoomed ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE,
      }}
      minDistance={mult * (compact ? 2.1 : 2.65)}
      onChange={() => {
        const orbit = controls.current;
        if (!orbit) return;
        const distance = camera.position.distanceTo(orbit.target);
        // Keep the centre of a close-up inside the carpet. Re-centre when zooming out.
        const maxOffset = Math.min(9, Math.max(0, (presets[view].pos.length() - distance) * 0.78));
        if (orbit.target.length() > maxOffset) {
          camera.position.sub(orbit.target);
          orbit.target.clampLength(0, maxOffset);
          camera.position.add(orbit.target);
        }
        const close = distance < presets[view].pos.length() * 0.98 || orbit.target.length() > 0.1;
        onZoom(distance <= orbit.minDistance + 0.01 ? "max" : close ? "close" : "fit");
      }}
      maxDistance={presets[view].pos.length()}
      maxPolarAngle={Math.PI / 2.05}
      touches={{ ONE: zoomed ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
      autoRotate={!zoomed && view !== "top" && autoRotate && !reducedMotion}
      autoRotateSpeed={0.45}
      onStart={() => {
        tweening.current = false;
        setAutoRotate(false);
        if (idleTimer.current) clearTimeout(idleTimer.current);
      }}
      onEnd={() => {
        if (!reducedMotion) armIdle();
      }}
    />
  );
}
