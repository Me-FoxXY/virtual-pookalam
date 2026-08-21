import * as THREE from "three";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { SECTIONS, DESIGN_RADIUS } from "../generated/pookkalam.geometry";
import type { Section } from "../lib/types";
import { buildAllGeometries } from "./tileGeometry";
import { createFlowerBumpTexture } from "./flowerTexture";
import { Tile } from "./Tile";

export type ViewPreset = "top" | "tilted" | "angled";

const SCALE = 0.018;

const PRESETS: Record<ViewPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  top: { pos: new THREE.Vector3(0, 17, 0.01), target: new THREE.Vector3(0, 0, 0) },
  tilted: { pos: new THREE.Vector3(0, 12, 13), target: new THREE.Vector3(0, 0, 0) },
  angled: { pos: new THREE.Vector3(12, 8.5, 12), target: new THREE.Vector3(0, 0, 0) },
};

interface SceneProps {
  selectedId: string | null;
  view: ViewPreset;
  showTarget: boolean;
  reducedMotion: boolean;
  onSelect: (section: Section, screen: { x: number; y: number }) => void;
  onHover: (section: Section | null) => void;
  onBackgroundClick: () => void;
}

export function PookkalamScene(props: SceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.8]}
      camera={{ position: [12, 8.5, 12], fov: 42, near: 0.1, far: 100 }}
      onPointerMissed={props.onBackgroundClick}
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

function Carpet({ selectedId, showTarget, reducedMotion, onSelect, onHover }: SceneProps) {
  const geometries = useMemo(() => buildAllGeometries(SECTIONS), []);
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
      {SECTIONS.map((s) => (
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

  useEffect(() => {
    tweening.current = true;
    setAutoRotate(false);
  }, [view]);

  useFrame((_, dt) => {
    if (!tweening.current) return;
    const goal = PRESETS[view];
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
      maxDistance={30}
      maxPolarAngle={Math.PI / 2.05}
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
