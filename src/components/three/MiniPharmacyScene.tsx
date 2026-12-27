"use client";

import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import {
  SceneErrorBoundary,
  usePrefersReducedMotion,
  useWebGLSupport,
} from "./SceneGuard";

function PharmacyBuilding({ reducedMotion }: { reducedMotion: boolean }) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!ref.current || reducedMotion) return;
    ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.18 - 0.35;
  });

  return (
    <group ref={ref} position={[0, -0.35, 0]} rotation={[0, -0.35, 0]}>
      {/* Base plinth */}
      <mesh position={[0, -0.1, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.4, 0.2, 2.5]} />
        <meshStandardMaterial color="#d7ede2" roughness={0.7} />
      </mesh>
      {/* Sidewalk trim */}
      <mesh position={[0, 0.02, 0.92]} receiveShadow>
        <boxGeometry args={[3.2, 0.06, 0.56]} />
        <meshStandardMaterial color="#e8f1ec" roughness={0.8} />
      </mesh>

      {/* Main building shell */}
      <mesh position={[0, 0.95, -0.1]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 1.8, 1.65]} />
        <meshStandardMaterial color="#f8fbf9" roughness={0.55} />
      </mesh>

      {/* Deep emerald roof fascia */}
      <mesh position={[0, 1.9, -0.05]} castShadow>
        <boxGeometry args={[2.76, 0.26, 1.85]} />
        <meshStandardMaterial color="#065f46" roughness={0.35} />
      </mesh>
      {/* Mint roof cap */}
      <mesh position={[0, 2.05, -0.05]}>
        <boxGeometry args={[2.68, 0.06, 1.76]} />
        <meshStandardMaterial color="#10b981" roughness={0.3} />
      </mesh>

      {/* Striped front awning */}
      <mesh position={[0, 1.38, 0.88]} rotation={[0.28, 0, 0]} castShadow>
        <boxGeometry args={[2.46, 0.08, 0.55]} />
        <meshStandardMaterial color="#047857" roughness={0.4} />
      </mesh>

      {/* Glass storefront window */}
      <mesh position={[-0.35, 0.65, 0.735]}>
        <boxGeometry args={[1.38, 1.02, 0.04]} />
        <meshPhysicalMaterial
          color="#d1fae5"
          roughness={0.1}
          transmission={0.5}
          transparent
          opacity={0.75}
        />
      </mesh>

      {/* Interior counter shelves visible behind glass */}
      {[0.38, 0.66, 0.94].map((y, idx) => (
        <group key={idx} position={[-0.35, y, 0.35]}>
          <mesh>
            <boxGeometry args={[1.25, 0.04, 0.26]} />
            <meshStandardMaterial color="#b0c4ba" roughness={0.5} />
          </mesh>
          {[-0.45, -0.22, 0, 0.24, 0.44].map((x, bIdx) => (
            <mesh key={bIdx} position={[x, 0.1, 0]}>
              <cylinderGeometry args={[0.05, 0.05, 0.15, 10]} />
              <meshStandardMaterial
                color={(idx + bIdx) % 2 === 0 ? "#065f46" : "#f59e0b"}
                roughness={0.35}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Entrance door */}
      <mesh position={[0.78, 0.58, 0.74]}>
        <boxGeometry args={[0.56, 1.12, 0.05]} />
        <meshStandardMaterial color="#033d2e" roughness={0.35} />
      </mesh>
      <mesh position={[0.78, 0.62, 0.768]}>
        <boxGeometry args={[0.42, 0.78, 0.02]} />
        <meshStandardMaterial color="#d7ede2" roughness={0.15} metalness={0.2} />
      </mesh>
      {/* Door handle */}
      <mesh position={[0.62, 0.56, 0.79]}>
        <cylinderGeometry args={[0.014, 0.014, 0.22, 8]} />
        <meshStandardMaterial color="#a7f3d0" metalness={0.7} roughness={0.2} />
      </mesh>

      {/* Rooftop glowing emerald cross sign */}
      <group position={[0, 2.48, 0.45]}>
        <mesh castShadow>
          <boxGeometry args={[0.18, 0.62, 0.12]} />
          <meshStandardMaterial color="#10b981" emissive="#059669" emissiveIntensity={0.45} roughness={0.2} />
        </mesh>
        <mesh castShadow>
          <boxGeometry args={[0.62, 0.18, 0.12]} />
          <meshStandardMaterial color="#10b981" emissive="#059669" emissiveIntensity={0.45} roughness={0.2} />
        </mesh>
      </group>

      {/* Minimal potted shrub accents */}
      {[-1.36, 1.36].map((x, idx) => (
        <group key={idx} position={[x, 0.08, 0.9]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.15, 0.12, 0.24, 14]} />
            <meshStandardMaterial color="#065f46" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.24, 0]} castShadow>
            <sphereGeometry args={[0.2, 14, 12]} />
            <meshStandardMaterial color="#10b981" roughness={0.75} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function MiniPharmacyFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center rounded-[20px] border border-[var(--line)] bg-[var(--bg-tint)] p-6">
      <svg viewBox="0 0 280 200" className="h-full max-h-[210px] w-full" aria-label="Miniature pharmacy storefront illustration">
        <rect x="28" y="156" width="224" height="16" rx="8" fill="#c7e2d5" />
        <rect x="52" y="54" width="176" height="104" rx="6" fill="#ffffff" stroke="#b0c4ba" strokeWidth="2" />
        <rect x="44" y="42" width="192" height="22" rx="4" fill="#065f46" />
        <rect x="132" y="14" width="16" height="32" rx="3" fill="#10b981" />
        <rect x="124" y="22" width="32" height="16" rx="3" fill="#10b981" />
        <rect x="68" y="82" width="96" height="58" rx="4" fill="#e3f5ec" stroke="#065f46" />
        <rect x="178" y="82" width="36" height="76" rx="3" fill="#033d2e" />
      </svg>
    </div>
  );
}

export default function MiniPharmacyScene() {
  const webgl = useWebGLSupport();
  const reducedMotion = usePrefersReducedMotion();

  if (webgl === false) return <MiniPharmacyFallback />;

  return (
    <SceneErrorBoundary fallback={<MiniPharmacyFallback />}>
      <div className="relative h-[300px] w-full overflow-hidden rounded-[20px] border border-[var(--line)] bg-gradient-to-b from-[#f4faf7] to-[#e4f2eb] sm:h-[340px]">
        {webgl === true ? (
          <Canvas
            shadows
            dpr={[1, 1.5]}
            camera={{ position: [3.2, 2.2, 4.4], fov: 36 }}
            gl={{ antialias: true, alpha: true }}
            aria-label="Interactive 3D miniature Akash Medicals storefront"
          >
            <ambientLight intensity={0.75} />
            <directionalLight position={[5, 7, 5]} intensity={1.35} castShadow />
            <Environment resolution={64} frames={1}>
              <Lightformer intensity={1.8} position={[0, 5, 4]} scale={[8, 4, 1]} color="#ffffff" />
              <Lightformer intensity={1.1} position={[-4, 2, 0]} scale={[4, 4, 1]} color="#d1fae5" />
            </Environment>
            <PharmacyBuilding reducedMotion={reducedMotion} />
            <ContactShadows position={[0, -0.46, 0]} opacity={0.3} scale={6.5} blur={2} far={3} color="#033d2e" />
            <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2.1} minPolarAngle={Math.PI / 4} />
          </Canvas>
        ) : (
          <MiniPharmacyFallback />
        )}
        <span className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-[var(--line)] bg-white/85 px-3 py-1 text-[12px] font-medium text-[var(--ink-muted)] backdrop-blur-sm">
          Drag to rotate 3D storefront
        </span>
      </div>
    </SceneErrorBoundary>
  );
}
