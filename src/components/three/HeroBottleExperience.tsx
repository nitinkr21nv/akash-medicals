"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import {
  SceneErrorBoundary,
  usePrefersReducedMotion,
  useWebGLSupport,
} from "./SceneGuard";

interface HeroBottleExperienceProps {
  /** 0 = closed bottle (opening/top), 1 = fully unscrewed & exploded capsules */
  progressRef: React.MutableRefObject<number>;
  /** 0–1 cinematic approach timeline for opening */
  introRef?: React.MutableRefObject<number>;
}

function createMedicalBlueLabelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Midnight navy top band + cyan accent
    ctx.fillStyle = "#071d36";
    ctx.fillRect(0, 0, canvas.width, 128);
    ctx.fillStyle = "#1769e0";
    ctx.fillRect(0, 128, canvas.width, 20);
    ctx.fillStyle = "#66d9ef";
    ctx.fillRect(0, 148, canvas.width, 8);
    ctx.fillStyle = "#eaf4ff";
    ctx.fillRect(0, canvas.height - 62, canvas.width, 62);

    // Medical cross inside top navy band
    ctx.fillStyle = "#66d9ef";
    ctx.fillRect(190, 38, 14, 52);
    ctx.fillRect(171, 57, 52, 14);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 48px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("AKASH MEDICALS", 248, 82);

    ctx.fillStyle = "#66d9ef";
    ctx.font = "500 30px monospace";
    ctx.textAlign = "right";
    ctx.fillText("GORAKHPUR", canvas.width - 170, 78);

    // Clean clinical center lockup
    ctx.textAlign = "center";
    ctx.fillStyle = "#071d36";
    ctx.font = "800 132px system-ui, -apple-system, sans-serif";
    ctx.fillText("Care Series", canvas.width / 2, 415);

    ctx.fillStyle = "#1769e0";
    ctx.font = "600 54px system-ui, -apple-system, sans-serif";
    ctx.fillText("Verified Pharmacy Concept", canvas.width / 2, 505);

    ctx.strokeStyle = "#b8cbe0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(460, 572);
    ctx.lineTo(canvas.width - 460, 572);
    ctx.stroke();

    ctx.fillStyle = "#3d526b";
    ctx.font = "500 40px system-ui, -apple-system, sans-serif";
    ctx.fillText("Betiahata · Shastri Chowk Road", canvas.width / 2, 650);

    ctx.fillStyle = "#647a93";
    ctx.font = "600 30px monospace";
    ctx.fillText("+91 79056 40340  ·  COUNTER STOCK", canvas.width / 2, 720);

    ctx.fillStyle = "#1769e0";
    ctx.fillRect(canvas.width / 2 - 120, 782, 240, 12);
    ctx.fillStyle = "#66d9ef";
    ctx.fillRect(canvas.width / 2 - 170, 808, 340, 8);

    ctx.fillStyle = "#071d36";
    ctx.font = "600 24px monospace";
    ctx.fillText("ILLUSTRATIVE 3D CONCEPT  ·  NOT FOR ONLINE ORDERING", canvas.width / 2, canvas.height - 20);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

interface BurstParticle {
  id: number;
  kind: "capsule" | "tablet";
  origin: [number, number, number];
  target: [number, number, number];
  rotStart: [number, number, number];
  rotEnd: [number, number, number];
  delay: number;
  scale: number;
  phase: number;
}

function makeBurstParticles(): BurstParticle[] {
  const list: BurstParticle[] = [];
  // 20 blue & white two-piece capsules erupting in a clean parabolic arc
  for (let i = 0; i < 20; i++) {
    const t = i / 20;
    const angle = t * Math.PI * 2 + (i % 3) * 0.25;
    const radius = 0.72 + (i % 5) * 0.42;
    const rise = 0.95 + (i % 4) * 0.55 + Math.sin(i * 1.9) * 0.28;
    list.push({
      id: i,
      kind: "capsule",
      origin: [
        Math.cos(angle) * 0.16,
        0.18 + (i % 4) * 0.12,
        Math.sin(angle) * 0.16,
      ],
      target: [
        Math.cos(angle) * radius,
        rise,
        Math.sin(angle) * (radius * 0.65) + (i % 2 === 0 ? 0.28 : -0.18),
      ],
      rotStart: [i * 0.2, i * 0.4, i * 0.1],
      rotEnd: [
        Math.sin(i * 1.7) * 2.2,
        Math.cos(i * 1.3) * 2.5,
        Math.sin(i * 2.3) * 1.8,
      ],
      delay: (i % 7) * 0.055,
      scale: 0.78 + (i % 3) * 0.14,
      phase: i * 0.65,
    });
  }

  // 10 crisp white scored oblong tablets (inspired by 1-bottle-opening.png)
  for (let j = 0; j < 10; j++) {
    const angle = (j / 10) * Math.PI * 2 + 0.4;
    const radius = 0.92 + (j % 3) * 0.52;
    const rise = 0.72 + (j % 3) * 0.58;
    list.push({
      id: 100 + j,
      kind: "tablet",
      origin: [
        Math.cos(angle) * 0.14,
        0.24 + (j % 3) * 0.11,
        Math.sin(angle) * 0.14,
      ],
      target: [
        Math.cos(angle) * radius,
        rise,
        Math.sin(angle) * (radius * 0.55) + 0.15,
      ],
      rotStart: [0.3, j * 0.5, 0.2],
      rotEnd: [1.4 + j * 0.4, 2.2 + j * 0.3, 0.8 + j * 0.5],
      delay: (j % 5) * 0.065 + 0.04,
      scale: 0.82 + (j % 3) * 0.1,
      phase: j * 0.9,
    });
  }

  return list;
}

function easeOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 3);
}

function BottleAndBurst({
  progressRef,
  introRef,
  reducedMotion,
}: {
  progressRef: React.MutableRefObject<number>;
  introRef?: React.MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const capRef = useRef<THREE.Group>(null);
  const particleRefs = useRef<(THREE.Group | null)[]>([]);

  const labelTexture = useMemo(() => createMedicalBlueLabelTexture(), []);
  const particles = useMemo(() => makeBurstParticles(), []);

  // Clinical matte-white HDPE medicine bottle geometry with neck shoulder
  const bottleGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -1.62),
      new THREE.Vector2(0.68, -1.62),
      new THREE.Vector2(0.84, -1.53),
      new THREE.Vector2(0.9, -1.36),
      new THREE.Vector2(0.9, -0.05),
      new THREE.Vector2(0.88, 0.12),
      new THREE.Vector2(0.76, 0.32),
      new THREE.Vector2(0.58, 0.46),
      new THREE.Vector2(0.54, 0.56),
      new THREE.Vector2(0.54, 0.88),
      new THREE.Vector2(0.49, 0.9),
      new THREE.Vector2(0.47, 0.56),
      new THREE.Vector2(0.0, 0.5),
    ];
    return new THREE.LatheGeometry(pts, 64);
  }, []);

  const capKnurls = useMemo(
    () => Array.from({ length: 48 }, (_, i) => (i / 48) * Math.PI * 2),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const rawOpen = Math.max(0, Math.min(1, progressRef.current));
    const intro = introRef ? Math.max(0, Math.min(1, introRef.current)) : 1;
    const dt = Math.min(delta * 5, 1);

    // Master bottle subtle tilt, approach & rotation
    if (rootRef.current) {
      const targetScale = reducedMotion ? 1 : 0.88 + easeOutCubic(intro) * 0.12;
      rootRef.current.scale.setScalar(
        THREE.MathUtils.lerp(rootRef.current.scale.x, targetScale, dt)
      );

      const targetRY = reducedMotion
        ? -0.18
        : state.pointer.x * 0.24 - 0.12 + rawOpen * Math.PI * 0.28 + Math.sin(t * 0.42) * 0.06;
      const targetRX = reducedMotion
        ? 0.05
        : state.pointer.y * -0.1 + 0.08 + rawOpen * 0.12;
      const targetY = reducedMotion
        ? -0.1
        : -0.18 - rawOpen * 0.32 + Math.sin(t * 1.1) * 0.045;

      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        targetRY,
        dt
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        targetRX,
        dt
      );
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        targetY,
        dt
      );
    }

    // Separate ScrewCap: rotate (unscrew) -> lift vertically -> tilt away cleanly
    if (capRef.current) {
      const unscrewPhase = Math.min(1, rawOpen * 2.1);
      const liftPhase = easeOutCubic(Math.max(0, (rawOpen - 0.08) / 0.92));

      capRef.current.rotation.y = reducedMotion ? 0 : unscrewPhase * Math.PI * 2.2;
      capRef.current.position.y = 0.88 + liftPhase * 1.28;
      capRef.current.position.x = liftPhase * 1.26;
      capRef.current.position.z = liftPhase * 0.2;
      capRef.current.rotation.z = -liftPhase * 0.72;
      capRef.current.rotation.x = liftPhase * 0.26;
    }

    // Individual capsules & scored tablets erupting out of the open neck
    for (let i = 0; i < particles.length; i++) {
      const g = particleRefs.current[i];
      const p = particles[i];
      if (!g) continue;

      const localProgress = Math.max(0, Math.min(1, (rawOpen - 0.16 - p.delay) / 0.62));
      const e = easeOutCubic(localProgress);

      const floatAmp = reducedMotion ? 0 : 0.045 * e;
      const x = THREE.MathUtils.lerp(p.origin[0], p.target[0], e);
      const y =
        THREE.MathUtils.lerp(p.origin[1], p.target[1], e) +
        Math.sin(localProgress * Math.PI) * 0.42 +
        Math.sin(t * 1.6 + p.phase) * floatAmp;
      const z = THREE.MathUtils.lerp(p.origin[2], p.target[2], e);

      g.position.set(x, y, z);
      g.rotation.set(
        THREE.MathUtils.lerp(p.rotStart[0], p.rotEnd[0], e) + (reducedMotion ? 0 : Math.sin(t * 0.7 + p.phase) * 0.08 * e),
        THREE.MathUtils.lerp(p.rotStart[1], p.rotEnd[1], e) + (reducedMotion ? 0 : t * 0.16 * e),
        THREE.MathUtils.lerp(p.rotStart[2], p.rotEnd[2], e)
      );
      const visScale = p.scale * (0.55 + e * 0.45);
      g.scale.setScalar(visScale);
      g.visible = rawOpen > 0.12;
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.18, 0]}>
      {/* Matte Clinical-White HDPE Bottle Body */}
      <mesh geometry={bottleGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#f4f8fc"
          roughness={0.3}
          metalness={0.04}
          clearcoat={0.28}
          clearcoatRoughness={0.35}
        />
      </mesh>

      {/* Dark recessed inner neck hole so bottle looks genuinely hollow when open */}
      <mesh position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.455, 0.455, 0.18, 36]} />
        <meshStandardMaterial color="#0b223d" roughness={0.9} />
      </mesh>

      {/* Realistic helical neck thread rings */}
      {[0.63, 0.71, 0.79].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]} rotation={[Math.PI / 2, 0.06, 0]}>
          <torusGeometry args={[0.545, 0.019, 12, 56]} />
          <meshStandardMaterial color="#dbe7f4" roughness={0.35} metalness={0.05} />
        </mesh>
      ))}

      {/* Crisp Akash Medicals wrap label facing camera */}
      <mesh position={[0, -0.68, 0]} rotation={[0, -Math.PI * 0.02, 0]}>
        <cylinderGeometry
          args={[0.908, 0.908, 1.18, 64, 1, true, -Math.PI * 0.62, Math.PI * 1.24]}
        />
        <meshStandardMaterial map={labelTexture} roughness={0.58} metalness={0.02} />
      </mesh>

      {/* Subtle medical-blue collar ring */}
      <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.555, 0.016, 12, 64]} />
        <meshStandardMaterial color="#1769e0" metalness={0.65} roughness={0.25} />
      </mesh>

      {/* Separate Child-Safety Ribbed Screw Cap */}
      <group ref={capRef} position={[0, 0.88, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.62, 0.63, 0.36, 64]} />
          <meshPhysicalMaterial
            color="#e9f2fc"
            roughness={0.24}
            metalness={0.08}
            clearcoat={0.55}
            clearcoatRoughness={0.2}
          />
        </mesh>
        {/* Cap chamfered top rim */}
        <mesh position={[0, 0.19, 0]} castShadow>
          <cylinderGeometry args={[0.56, 0.62, 0.05, 64]} />
          <meshStandardMaterial color="#dce8f5" roughness={0.28} />
        </mesh>
        {/* Medical blue recessed ring on cap top */}
        <mesh position={[0, 0.218, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.38, 0.016, 12, 48]} />
          <meshStandardMaterial color="#1769e0" roughness={0.3} metalness={0.4} />
        </mesh>
        {/* Crisp vertical cap knurls */}
        {capKnurls.map((angle, idx) => (
          <mesh
            key={idx}
            position={[Math.cos(angle) * 0.625, 0, Math.sin(angle) * 0.625]}
            rotation={[0, -angle, 0]}
          >
            <boxGeometry args={[0.016, 0.3, 0.012]} />
            <meshStandardMaterial color="#cbd9e8" roughness={0.42} />
          </mesh>
        ))}
        {/* Inner hollow rim of cap (visible when cap tilts open!) */}
        <mesh position={[0, -0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.48, 0.62, 48]} />
          <meshStandardMaterial color="#b9cce0" roughness={0.55} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Animated Blue/White Capsules & White Scored Oblong Tablets */}
      {particles.map((p, idx) => (
        <group
          key={p.id}
          ref={(el) => {
            particleRefs.current[idx] = el;
          }}
          visible={false}
        >
          {p.kind === "capsule" ? (
            <>
              <mesh position={[0, 0.115, 0]} castShadow>
                <capsuleGeometry args={[0.095, 0.145, 14, 24]} />
                <meshPhysicalMaterial
                  color="#1769e0"
                  roughness={0.14}
                  metalness={0.08}
                  clearcoat={1}
                  clearcoatRoughness={0.05}
                />
              </mesh>
              <mesh position={[0, -0.115, 0]} castShadow>
                <capsuleGeometry args={[0.092, 0.145, 14, 24]} />
                <meshPhysicalMaterial
                  color="#f8fbff"
                  roughness={0.18}
                  metalness={0.02}
                  clearcoat={0.95}
                  clearcoatRoughness={0.08}
                />
              </mesh>
              <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.094, 0.006, 8, 24]} />
                <meshStandardMaterial color="#66d9ef" metalness={0.7} roughness={0.2} />
              </mesh>
            </>
          ) : (
            <group>
              {/* White oblong scored tablet */}
              <mesh scale={[1.6, 0.72, 0.92]} castShadow>
                <capsuleGeometry args={[0.105, 0.06, 12, 24]} />
                <meshPhysicalMaterial
                  color="#f8fafc"
                  roughness={0.26}
                  clearcoat={0.4}
                />
              </mesh>
              <mesh position={[0, 0.072, 0]}>
                <boxGeometry args={[0.015, 0.014, 0.18]} />
                <meshStandardMaterial color="#c4d3e3" roughness={0.6} />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

export function HeroBottleFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <svg
        viewBox="0 0 360 380"
        className="h-full max-h-[380px] w-full max-w-[380px]"
        role="img"
        aria-label="Akash Medicals medicine bottle opening with blue and white capsules"
      >
        <ellipse cx="180" cy="340" rx="112" ry="18" fill="#0c2a4d" opacity="0.6" />
        {/* Tilted open cap */}
        <g transform="translate(232 92) rotate(28)">
          <rect x="-46" y="-18" width="92" height="36" rx="8" fill="#e9f2fc" />
        </g>
        {/* Emerging capsules */}
        <g transform="translate(115 96) rotate(-35)">
          <rect x="0" y="0" width="44" height="18" rx="9" fill="#f8fafc" />
          <rect x="0" y="0" width="22" height="18" rx="9" fill="#1769e0" />
        </g>
        <g transform="translate(166 56) rotate(18)">
          <rect x="0" y="0" width="44" height="18" rx="9" fill="#f8fafc" />
          <rect x="0" y="0" width="22" height="18" rx="9" fill="#1769e0" />
        </g>
        {/* Bottle */}
        <g transform="translate(128 134)">
          <rect x="20" y="0" width="64" height="28" rx="4" fill="#e2ecf7" />
          <rect x="4" y="28" width="96" height="172" rx="22" fill="#f8fafc" />
          <rect x="4" y="72" width="96" height="84" fill="#eaf4ff" />
          <rect x="4" y="72" width="96" height="18" fill="#071d36" />
          <rect x="46" y="106" width="12" height="30" rx="2" fill="#1769e0" />
          <rect x="37" y="115" width="30" height="12" rx="2" fill="#1769e0" />
        </g>
      </svg>
    </div>
  );
}

export default function HeroBottleExperience({
  progressRef,
  introRef,
}: HeroBottleExperienceProps) {
  const webgl = useWebGLSupport();
  const reducedMotion = usePrefersReducedMotion();

  if (webgl === false) return <HeroBottleFallback />;

  return (
    <SceneErrorBoundary fallback={<HeroBottleFallback />}>
      <div className="relative h-full w-full">
        {webgl === true ? (
          <Canvas
            shadows
            dpr={[1, 1.75]}
            camera={{ position: [0, 0.35, 6.2], fov: 36 }}
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: "high-performance",
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.08,
            }}
            aria-label="Interactive 3D medicine bottle opening with unscrewing cap and emerging blue and white capsules"
          >
            <ambientLight intensity={0.5} color="#dbeeff" />
            <hemisphereLight args={["#eaf4ff", "#0c2a4d", 0.65]} />
            <directionalLight
              position={[5, 7, 5]}
              intensity={1.55}
              color="#ffffff"
              castShadow
              shadow-mapSize={[1024, 1024]}
            />
            <directionalLight
              position={[-5, 3, -2]}
              intensity={1.1}
              color="#66d9ef"
            />
            <directionalLight
              position={[2, -3, 3]}
              intensity={0.45}
              color="#1769e0"
            />
            <Environment resolution={128} frames={1}>
              <Lightformer
                form="rect"
                intensity={2.4}
                position={[0, 6, 4]}
                scale={[12, 5, 1]}
                color="#ffffff"
              />
              <Lightformer
                form="ring"
                intensity={1.8}
                position={[-6, 2, 2]}
                rotation={[0, Math.PI / 2, 0]}
                scale={6}
                color="#66d9ef"
              />
              <Lightformer
                form="rect"
                intensity={1.3}
                position={[6, 1, -2]}
                rotation={[0, -Math.PI / 2, 0]}
                scale={[7, 7, 1]}
                color="#1769e0"
              />
            </Environment>
            <BottleAndBurst
              progressRef={progressRef}
              introRef={introRef}
              reducedMotion={reducedMotion}
            />
            <ContactShadows
              position={[0, -1.85, 0]}
              opacity={0.45}
              scale={8}
              blur={2.8}
              far={4.8}
              color="#041326"
            />
          </Canvas>
        ) : (
          <HeroBottleFallback />
        )}
      </div>
    </SceneErrorBoundary>
  );
}
