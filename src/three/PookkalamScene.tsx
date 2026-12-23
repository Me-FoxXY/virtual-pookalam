import * as THREE from "three";
import { Suspense, useCallback, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  BOARD_CENTRE,
  boardZoom,
  cameraGoal,
  moveCamera,
  setBoardDrag,
  type DragMode,
  type ViewPreset,
  type BoardZoom,
} from "./boardCamera";
import { DESIGN_RADIUS } from "../generated/pookkalam.geometry";
import type { Section } from "../lib/types";
import { buildAllGeometries } from "./tileGeometry";
import { useFlowerTextures } from "./flowerTexture";
import { Tile, lastTileTapTimestamp } from "./Tile";

const SCALE = 0.018;

interface SceneProps {
  dragMode: DragMode;
  zoomRequest: { factor: number } | null;
  zoomed: boolean;
  compact: boolean;
  onZoom: (zoom: BoardZoom) => void;
  sections: Section[];
  selectedId: string | null;
  view: { preset: ViewPreset; fit: boolean };
  showTarget: boolean;
  reducedMotion: boolean;
  onSelect: (section: Section, screen: { x: number; y: number }) => void;
  onHover: (section: Section | null) => void;
  onBackgroundClick: () => void;
}

export function PookkalamScene(props: SceneProps) {
  // Reject drags that return to the starting tile, secondary clicks and pinch releases.
  const tap = useRef<{ x: number; y: number } | null>(null);
  const select = useCallback<SceneProps["onSelect"]>(
    (section, screen) => {
      if (tap.current) props.onSelect(section, screen);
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
        tap.current = e.button === 0 && e.isPrimary ? { x: e.clientX, y: e.clientY } : null;
      }}
      onPointerMoveCapture={(e) => {
        const start = tap.current;
        if (
          start &&
          Math.hypot(e.clientX - start.x, e.clientY - start.y) > (e.pointerType === "touch" ? 10 : 5)
        )
          tap.current = null;
      }}
      onPointerCancelCapture={() => {
        tap.current = null;
      }}
      frameloop={props.view.preset !== "angled" || props.zoomed || props.reducedMotion ? "demand" : "always"}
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

      <ambientLight intensity={1.65} />
      <hemisphereLight args={["#cfd6ff", "#2a2130", 0.6]} />
      <directionalLight
        position={[-12, 16, 8]}
        intensity={3.15}
        castShadow={!isMobile}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0004}
        shadow-normalBias={0.016}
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
      {/* The top of the tray also catches taps in narrow seams. */}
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
        <circleGeometry args={[DESIGN_RADIUS + 17, 160]} />
        <meshStandardMaterial color="#52331f" roughness={0.68} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0, -13]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[DESIGN_RADIUS + 17, DESIGN_RADIUS + 10, 10, 160, 1, true]} />
        <meshStandardMaterial color="#81502b" roughness={0.54} metalness={0.52} />
      </mesh>
      <mesh position={[0, 0, -4]}>
        <torusGeometry args={[DESIGN_RADIUS + 12, 5, 10, 160]} />
        <meshStandardMaterial color="#edb762" roughness={0.4} metalness={0.54} />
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

function SceneControls({ compact, view, reducedMotion, zoomRequest, zoomed, dragMode, onZoom }: SceneProps) {
  const camera = useThree((s) => s.camera);
  const canvas = useThree((s) => s.gl.domElement);
  const invalidate = useThree((s) => s.invalidate);
  const size = useThree((s) => s.size);
  // The native controller resumes one-finger drags when a pinch ends.
  const orbit = useMemo(() => new OrbitControls(camera), [camera]);
  const goal = useRef<ReturnType<typeof cameraGoal> | null>(null);
  const previousView = useRef<typeof view | null>(null);
  const idleUntil = useRef(0);
  const mult =
    (10.4 / (17 * Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2)))) *
    Math.max(1, size.height / size.width);

  useEffect(() => {
    orbit.connect(canvas);
    orbit.enableDamping = !reducedMotion;
    orbit.dampingFactor = 0.17;
    orbit.screenSpacePanning = false;
    orbit.maxPolarAngle = THREE.MathUtils.degToRad(70);
    orbit.autoRotateSpeed = 0.45;
    orbit.cursor.copy(BOARD_CENTRE);
    const start = () => {
      goal.current = null;
      orbit.autoRotate = false;
      idleUntil.current = Infinity;
    };
    const end = () => {
      idleUntil.current = performance.now() + 4500;
    };
    orbit.addEventListener("start", start);
    orbit.addEventListener("end", end);
    return () => {
      orbit.removeEventListener("start", start);
      orbit.removeEventListener("end", end);
      orbit.dispose();
    };
  }, [orbit, canvas, reducedMotion]);

  useEffect(() => {
    function changed() {
      const zoom = boardZoom(orbit);
      setBoardDrag(orbit, zoom, dragMode);
      onZoom(zoom);
      invalidate();
    }
    orbit.addEventListener("change", changed);
    setBoardDrag(orbit, boardZoom(orbit), dragMode);
    return () => orbit.removeEventListener("change", changed);
  }, [orbit, dragMode, onZoom, invalidate]);

  useEffect(() => {
    const reset = !previousView.current || (view !== previousView.current && view.fit);
    previousView.current = view;
    goal.current = cameraGoal(orbit, view.preset, mult, compact, reset);
    orbit.autoRotate = false;
    idleUntil.current = performance.now() + 4500;
    invalidate();
  }, [orbit, view, mult, compact, invalidate]);

  useEffect(() => {
    if (!zoomRequest) return;
    goal.current = null;
    orbit.autoRotate = false;
    idleUntil.current = performance.now() + 4500;
    const offset = camera.position.clone().sub(orbit.target);
    offset.setLength(
      THREE.MathUtils.clamp(offset.length() * zoomRequest.factor, orbit.minDistance, orbit.maxDistance),
    );
    camera.position.copy(orbit.target).add(offset);
    orbit.update();
    invalidate();
  }, [zoomRequest, orbit, camera, invalidate]);

  useFrame((_, dt) => {
    const next = goal.current;
    if (next) {
      const done = moveCamera(orbit, next, reducedMotion ? 1 : Math.min(1, dt * 7));
      if (done) goal.current = null;
      invalidate();
    }
    orbit.autoRotate =
      !next && !zoomed && view.preset === "angled" && !reducedMotion && performance.now() > idleUntil.current;
    orbit.update(dt);
  }, -1);
  return null;
}
