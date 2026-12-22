import * as THREE from "three";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { DESIGN_RADIUS } from "../generated/pookkalam.geometry";
import type { Section } from "../lib/types";
import { buildAllGeometries } from "./tileGeometry";
import { createFlowerBumpTexture } from "./flowerTexture";
import { Tile, lastTileTapTimestamp } from "./Tile";

export type ViewPreset = "top" | "tilted" | "angled";

const SCALE = 0.018;

function getPresets(isMobile: boolean): Record<ViewPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> {
  const mult = isMobile ? 1.35 : 1.0;
  return {
    top: { pos: new THREE.Vector3(0, 17 * mult, 0.01), target: new THREE.Vector3(0, 0, 0) },
    tilted: { pos: new THREE.Vector3(0, 12 * mult, 13 * mult), target: new THREE.Vector3(0, 0, 0) },
    angled: { pos: new THREE.Vector3(12 * mult, 8.5 * mult, 12 * mult), target: new THREE.Vector3(0, 0, 0) },
  };
}

interface SceneProps {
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
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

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
      shadows
      dpr={[1, 1.8]}
      camera={{
        position: isMobile ? [16, 11, 16] : [12, 8.5, 12],
        fov: isMobile ? 50 : 42,
        near: 0.1,
        far: 100,
      }}
      onPointerMissed={handlePointerMissed}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.08;
      }}
    >
      <color attach="background" args={["#15171f"]} />
      <fog attach="fog" args={["#15171f", 28, 50]} />

      <ambientLight intensity={0.75} />
      <hemisphereLight args={["#cfd6ff", "#2a2130", 0.6]} />
      <directionalLight
        position={[9, 17, 7]}
        intensity={1.6}
        castShadow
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
        <Carpet {...props} />
        <ContactShadows position={[0, -0.02, 0]} opacity={0.6} scale={28} blur={2.6} far={14} resolution={1024} />
      </Suspense>

      <SceneControls view={props.view} reducedMotion={props.reducedMotion} />

      <EffectComposer enableNormalPass={false}>
        <Bloom intensity={0.7} luminanceThreshold={0.5} luminanceSmoothing={0.9} mipmapBlur radius={0.65} />
        <Vignette offset={0.28} darkness={0.55} eskil={false} />
      </EffectComposer>
    </Canvas>
  );
}

function Carpet({ sections, selectedId, showTarget, reducedMotion, onSelect, onHover }: SceneProps) {
  const geometries = useMemo(() => buildAllGeometries(sections), [sections]);
  const bumpMap = useMemo(() => createFlowerBumpTexture(), []);
  useEffect(
    () => () => {
      geometries.forEach((g) => g.dispose());
      bumpMap.dispose();
    },
    [geometries, bumpMap],
  );

  return (
    <group rotation-x={-Math.PI / 2} scale={SCALE}>
      {/* dark floor plate under the carpet */}
      <mesh position={[0, 0, -8]} receiveShadow>
        <circleGeometry args={[DESIGN_RADIUS + 40, 80]} />
        <meshStandardMaterial color="#101219" roughness={0.95} metalness={0.05} />
      </mesh>
      {sections.map((s) => (
        <Tile
          key={s.id}
          section={s}
          geometry={geometries.get(s.id)!}
          bumpMap={bumpMap}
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

function SceneControls({ view, reducedMotion }: { view: ViewPreset; reducedMotion: boolean }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const tweening = useRef(true);
  const [autoRotate, setAutoRotate] = useState(!reducedMotion);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const presets = useMemo(() => getPresets(isMobile), [isMobile]);

  useEffect(() => {
    tweening.current = true;
    setAutoRotate(false);
  }, [view, isMobile]);

  useFrame((_, dt) => {
    if (!tweening.current) return;
    const goal = presets[view];
    const k = Math.min(1, dt * 3.2);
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

  useEffect(() => () => { if (idleTimer.current) clearTimeout(idleTimer.current); }, []);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      minDistance={6}
      maxDistance={35}
      maxPolarAngle={Math.PI / 2.05}
      touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
      autoRotate={autoRotate && !reducedMotion}
      autoRotateSpeed={0.45}
      onStart={() => {
        setAutoRotate(false);
        if (idleTimer.current) clearTimeout(idleTimer.current);
      }}
      onEnd={() => { if (!reducedMotion) armIdle(); }}
    />
  );
}
