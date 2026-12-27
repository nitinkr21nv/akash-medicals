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

interface HeroSceneProps {
  scrollProgressRef?: React.MutableRefObject<number>;
}

function createHighResLabelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Crisp matte warm ivory label stock
    ctx.fillStyle = "#fafbf8";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle paper edge hairlines
    ctx.fillStyle = "#032c24";
    ctx.fillRect(0, 0, canvas.width, 96);
    ctx.fillStyle = "#087f5b";
    ctx.fillRect(0, 96, canvas.width, 14);
    ctx.fillStyle = "#cdeee1";
    ctx.fillRect(0, canvas.height - 54, canvas.width, 54);

    // Minimal cross mark in top band
    ctx.fillStyle = "#cdeee1";
    ctx.fillRect(160, 26, 12, 44);
    ctx.fillRect(144, 42, 44, 12);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 42px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("AKASH MEDICALS", 216, 62);

    ctx.fillStyle = "#cdeee1";
    ctx.font = "500 28px monospace";
    ctx.textAlign = "right";
    ctx.fillText("GORAKHPUR", canvas.width - 140, 60);

    // Main typographic composition (Aesop / Pura Pharma calm restraint)
    ctx.textAlign = "center";
    ctx.fillStyle = "#032c24";
    ctx.font = "800 124px system-ui, -apple-system, sans-serif";
    ctx.fillText("Essential", canvas.width / 2, 340);
    ctx.font = "400 108px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "#087f5b";
    ctx.fillText("Care Series", canvas.width / 2, 466);

    // Hairline rule
    ctx.strokeStyle = "#c2cec5";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(460, 540);
    ctx.lineTo(canvas.width - 460, 540);
    ctx.stroke();

    ctx.fillStyle = "#3c544e";
    ctx.font = "500 40px system-ui, -apple-system, sans-serif";
    ctx.fillText("Betiahata · Shastri Chowk Road", canvas.width / 2, 626);

    ctx.fillStyle = "#647b74";
    ctx.font = "500 30px monospace";
    ctx.fillText("RETAIL PHARMACY  ·  COUNTER AVAILABILITY", canvas.width / 2, 706);

    // Subtle decorative geometric dose bars
    ctx.fillStyle = "#087f5b";
    ctx.fillRect(canvas.width / 2 - 110, 770, 220, 10);
    ctx.fillStyle = "#cdeee1";
    ctx.fillRect(canvas.width / 2 - 160, 796, 320, 8);

    ctx.fillStyle = "#032c24";
    ctx.font = "600 24px monospace";
    ctx.fillText("ILLUSTRATIVE PRODUCT CONCEPT  ·  NOT FOR ONLINE SALE", canvas.width / 2, canvas.height - 18);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function StudioMedicineBottle() {
  const labelTexture = useMemo(() => createHighResLabelTexture(), []);

  // Smooth lathe profile for a premium apothecary glass bottle
  const bottleGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -1.66),
      new THREE.Vector2(0.62, -1.66),
      new THREE.Vector2(0.76, -1.58),
      new THREE.Vector2(0.84, -1.42),
      new THREE.Vector2(0.85, -1.18),
      new THREE.Vector2(0.85, -0.05),
      new THREE.Vector2(0.84, 0.08),
      new THREE.Vector2(0.78, 0.24),
      new THREE.Vector2(0.62, 0.4),
      new THREE.Vector2(0.51, 0.49),
      new THREE.Vector2(0.49, 0.58),
      new THREE.Vector2(0.49, 0.72),
      new THREE.Vector2(0.53, 0.75),
      new THREE.Vector2(0.48, 0.79),
    ];
    return new THREE.LatheGeometry(pts, 64);
  }, []);

  // Machined knurl ridges on the child-safety cap
  const knurls = useMemo(() => {
    const count = 48;
    return Array.from({ length: count }, (_, i) => (i / count) * Math.PI * 2);
  }, []);

  // Inner subtle rounded tablets
  const innerPills = useMemo(
    () => [
      [-0.24, -1.42, 0.14, 0.3, 0.2],
      [0.2, -1.4, -0.1, -0.2, 0.5],
      [0.02, -1.36, 0.22, 0.5, -0.3],
      [-0.22, -1.18, -0.18, -0.4, 0.2],
      [0.24, -1.14, 0.16, 0.25, -0.6],
      [-0.04, -1.04, -0.05, 0.12, 0.35],
    ],
    []
  );

  return (
    <group>
      {/* Subtle rounded tablets visible inside translucent glass */}
      {innerPills.map(([x, y, z, rx, rz], idx) => (
        <mesh
          key={idx}
          position={[x, y, z]}
          rotation={[rx, idx * 0.7, rz]}
        >
          <cylinderGeometry args={[0.17, 0.17, 0.09, 28]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? "#f8fbf9" : "#dcefe6"}
            roughness={0.35}
          />
        </mesh>
      ))}

      {/* Sculpted frosted emerald-tinted apothecary glass body */}
      <mesh geometry={bottleGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#cfe6dc"
          roughness={0.18}
          metalness={0.04}
          transmission={0.28}
          ior={1.48}
          thickness={0.75}
          clearcoat={0.95}
          clearcoatRoughness={0.08}
        />
      </mesh>

      {/* High-res matte editorial label wrap — centered squarely toward camera (+Z) */}
      <mesh position={[0, -0.66, 0]} rotation={[0, -Math.PI * 0.02, 0]}>
        <cylinderGeometry
          args={[0.858, 0.858, 1.12, 64, 1, true, -Math.PI * 0.62, Math.PI * 1.24]}
        />
        <meshStandardMaterial
          map={labelTexture}
          roughness={0.62}
          metalness={0.02}
        />
      </mesh>

      {/* Thin metallic emerald collar ring under cap */}
      <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.515, 0.024, 16, 64]} />
        <meshStandardMaterial
          color="#087f5b"
          metalness={0.78}
          roughness={0.22}
        />
      </mesh>

      {/* Child-safety deep forest cap */}
      <mesh position={[0, 0.84, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.565, 0.58, 0.42, 64]} />
        <meshPhysicalMaterial
          color="#032c24"
          roughness={0.24}
          metalness={0.16}
          clearcoat={0.8}
          clearcoatRoughness={0.18}
        />
      </mesh>

      {/* Soft chamfered top bevel on cap */}
      <mesh position={[0, 1.06, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.565, 0.065, 64]} />
        <meshPhysicalMaterial
          color="#043d32"
          roughness={0.22}
          metalness={0.22}
          clearcoat={0.85}
        />
      </mesh>

      {/* Embossed cross medallion on top of cap */}
      <group position={[0, 1.096, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.09, 0.34, 0.012]} />
          <meshStandardMaterial color="#12b886" roughness={0.28} metalness={0.4} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.34, 0.09, 0.012]} />
          <meshStandardMaterial color="#12b886" roughness={0.28} metalness={0.4} />
        </mesh>
      </group>

      {/* Fine machined knurl ridges */}
      {knurls.map((angle, idx) => (
        <mesh
          key={idx}
          position={[Math.cos(angle) * 0.576, 0.84, Math.sin(angle) * 0.576]}
          rotation={[0, -angle, 0]}
        >
          <boxGeometry args={[0.015, 0.35, 0.012]} />
          <meshStandardMaterial color="#064538" roughness={0.38} metalness={0.25} />
        </mesh>
      ))}
    </group>
  );
}

function TranslucentCapsule({
  position,
  rotation,
  scale = 1,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  scale?: number;
}) {
  // Tiny visible granules inside the translucent capsule half
  const pellets = useMemo(
    () => [
      [-0.04, -0.09, 0.02],
      [0.045, -0.14, -0.02],
      [-0.02, -0.2, -0.03],
      [0.03, -0.24, 0.03],
      [-0.05, -0.17, 0.04],
      [0.01, -0.1, -0.04],
      [-0.02, -0.27, -0.01],
    ],
    []
  );

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Glossy deep emerald opaque half */}
      <mesh position={[0, 0.145, 0]} castShadow>
        <capsuleGeometry args={[0.132, 0.21, 18, 36]} />
        <meshPhysicalMaterial
          color="#087f5b"
          roughness={0.1}
          metalness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.04}
        />
      </mesh>
      {/* Internal micro-granules inside lower clear half */}
      {pellets.map(([px, py, pz], i) => (
        <mesh key={i} position={[px, py, pz]}>
          <sphereGeometry args={[0.032, 12, 12]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? "#cdeee1" : "#ffffff"}
            roughness={0.3}
          />
        </mesh>
      ))}
      {/* Crystal-clear gelatin lower half */}
      <mesh position={[0, -0.145, 0]} castShadow>
        <capsuleGeometry args={[0.128, 0.21, 18, 36]} />
        <meshPhysicalMaterial
          color="#f2faf6"
          transmission={0.78}
          transparent
          opacity={0.75}
          ior={1.45}
          thickness={0.28}
          roughness={0.06}
          clearcoat={1}
        />
      </mesh>
      {/* Fine metallic seam ring */}
      <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.132, 0.008, 12, 36]} />
        <meshStandardMaterial color="#cdeee1" metalness={0.75} roughness={0.18} />
      </mesh>
    </group>
  );
}

function RoundedTablet({
  position,
  rotation,
  scale = 1,
  tint = "#ffffff",
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  scale?: number;
  tint?: string;
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.21, 0.21, 0.085, 36]} />
        <meshPhysicalMaterial
          color={tint}
          roughness={0.22}
          clearcoat={0.5}
          clearcoatRoughness={0.22}
        />
      </mesh>
      {/* Subtle score groove */}
      <mesh position={[0, 0.044, 0]}>
        <boxGeometry args={[0.36, 0.008, 0.016]} />
        <meshStandardMaterial color="#c9dad2" roughness={0.5} />
      </mesh>
    </group>
  );
}

function StudioBlisterPack({
  position,
  rotation,
  scale = 1,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  scale?: number;
}) {
  const foilGeometry = useMemo(() => {
    const w = 1.08;
    const h = 1.66;
    const r = 0.14;
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2 + r, -h / 2);
    shape.lineTo(w / 2 - r, -h / 2);
    shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    shape.lineTo(w / 2, h / 2 - r);
    shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    shape.lineTo(-w / 2 + r, h / 2);
    shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    shape.lineTo(-w / 2, -h / 2 + r);
    shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);

    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 3,
    });
  }, []);

  const pockets = useMemo(() => {
    const out: [number, number][] = [];
    for (let row = -1.5; row <= 1.5; row += 1) {
      for (let col = -0.5; col <= 0.5; col += 1) {
        out.push([col * 0.44, row * 0.36]);
      }
    }
    return out;
  }, []);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={foilGeometry} position={[0, 0, -0.014]} castShadow receiveShadow>
        <meshStandardMaterial
          color="#d7dfdc"
          roughness={0.22}
          metalness={0.86}
        />
      </mesh>
      {pockets.map(([px, py], i) => (
        <group key={i} position={[px, py, 0.022]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.022]}>
            <cylinderGeometry args={[0.105, 0.105, 0.04, 24]} />
            <meshStandardMaterial
              color={i === 2 || i === 5 ? "#087f5b" : "#fafbf8"}
              roughness={0.32}
            />
          </mesh>
          <mesh scale={[1, 1, 0.68]}>
            <sphereGeometry args={[0.135, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial
              color="#eff8f3"
              transmission={0.62}
              transparent
              opacity={0.48}
              roughness={0.06}
              clearcoat={1}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function HeroSceneContent({
  reducedMotion,
  scrollProgressRef,
}: {
  reducedMotion: boolean;
  scrollProgressRef?: React.MutableRefObject<number>;
}) {
  const masterRef = useRef<THREE.Group>(null);
  const bottleRef = useRef<THREE.Group>(null);
  const orbitRef = useRef<THREE.Group>(null);
  const blisterRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const scrollP = scrollProgressRef?.current ?? 0;
    const dt = Math.min(delta * 4.2, 1);

    if (masterRef.current) {
      if (reducedMotion) {
        masterRef.current.rotation.set(0.06, -0.18, 0);
      } else {
        const targetRX = state.pointer.y * -0.12 + 0.04 + scrollP * 0.18;
        const targetRY = state.pointer.x * 0.22 - 0.18 + scrollP * 0.65;
        masterRef.current.rotation.x = THREE.MathUtils.lerp(
          masterRef.current.rotation.x,
          targetRX,
          dt
        );
        masterRef.current.rotation.y = THREE.MathUtils.lerp(
          masterRef.current.rotation.y,
          targetRY,
          dt
        );
        masterRef.current.position.y = THREE.MathUtils.lerp(
          masterRef.current.position.y,
          0.16 - scrollP * 0.55,
          dt
        );
      }
    }

    if (bottleRef.current && !reducedMotion) {
      bottleRef.current.position.y = 0.08 + Math.sin(t * 1.15) * 0.075;
      bottleRef.current.rotation.y = -0.18 + Math.sin(t * 0.5) * 0.08 + scrollP * Math.PI * 0.72;
      bottleRef.current.rotation.z = -0.05 + scrollP * 0.16;
    }

    if (orbitRef.current && !reducedMotion) {
      orbitRef.current.rotation.y = t * 0.12 + scrollP * 1.25;
      orbitRef.current.position.y = Math.sin(t * 0.85) * 0.06;
    }

    if (blisterRef.current && !reducedMotion) {
      blisterRef.current.position.y = -0.18 + Math.sin(t * 1.0 + 1.2) * 0.08;
      blisterRef.current.rotation.y = -0.58 + scrollP * 0.48;
      blisterRef.current.rotation.z = -0.22 - scrollP * 0.14;
    }
  });

  return (
    <>
      <ambientLight intensity={0.58} color="#f5faf7" />
      <hemisphereLight args={["#ffffff", "#cdeee1", 0.68]} />
      <directionalLight
        position={[5, 7, 5]}
        intensity={1.25}
        color="#fffef9"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-5, 2.5, -2]} intensity={0.85} color="#cdeee1" />
      <directionalLight position={[1, -2, 4]} intensity={0.35} color="#e6f6ef" />

      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.6}
          position={[0, 6.5, 4]}
          scale={[12, 5, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="ring"
          intensity={1.7}
          position={[-6, 2, 2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={6}
          color="#cdeee1"
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          position={[6, 1, -2]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[7, 7, 1]}
          color="#f8f9f4"
        />
      </Environment>

      <group ref={masterRef} position={[0, 0.16, 0]}>
        {/* Centerpiece sculpted apothecary bottle */}
        <group ref={bottleRef} position={[-0.08, 0.08, 0]}>
          <StudioMedicineBottle />
        </group>

        {/* Metallic foil blister pack */}
        <group ref={blisterRef} position={[1.42, -0.14, -0.58]} rotation={[0.16, -0.52, -0.2]}>
          <StudioBlisterPack position={[0, 0, 0]} rotation={[0, 0, 0]} scale={0.9} />
        </group>

        {/* Orbiting translucent capsules & rounded bevelled tablets */}
        <group ref={orbitRef}>
          <TranslucentCapsule position={[1.22, 0.98, 0.65]} rotation={[0.45, 0.35, -0.78]} scale={1.12} />
          <TranslucentCapsule position={[-1.48, 0.42, 0.42]} rotation={[-0.3, -0.55, 0.95]} scale={1.0} />
          <TranslucentCapsule position={[-1.08, -1.06, 0.72]} rotation={[0.8, 0.3, 0.55]} scale={0.92} />
          <TranslucentCapsule position={[0.78, -1.18, 0.92]} rotation={[-0.65, 0.4, -0.45]} scale={0.8} />

          <RoundedTablet position={[-1.55, -0.42, -0.35]} rotation={[1.15, 0.2, 0.4]} scale={0.95} tint="#fafbf8" />
          <RoundedTablet position={[1.18, 0.28, -0.95]} rotation={[0.95, -0.4, 0.3]} scale={0.82} tint="#cdeee1" />
        </group>
      </group>

      <ContactShadows
        position={[0, -1.78, 0]}
        opacity={0.28}
        scale={7.8}
        blur={2.8}
        far={4.5}
        color="#032c24"
      />
    </>
  );
}

export function HeroPharmacyFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <svg
        viewBox="0 0 360 360"
        className="h-full max-h-[380px] w-full max-w-[380px]"
        role="img"
        aria-label="Illustrative concept of an Akash Medicals medicine bottle, capsules, and blister pack"
      >
        <ellipse cx="180" cy="316" rx="110" ry="16" fill="#dce6df" />
        <g transform="translate(230 112) rotate(14)">
          <rect x="0" y="0" width="76" height="124" rx="12" fill="#d7dfdc" />
          {[24, 52, 80, 104].map((y) => (
            <g key={y}>
              <circle cx="24" cy={y} r="8.5" fill="#f8f9f4" />
              <circle cx="52" cy={y} r="8.5" fill="#087f5b" opacity="0.85" />
            </g>
          ))}
        </g>
        <g transform="translate(128 74)">
          <rect x="20" y="0" width="60" height="28" rx="6" fill="#032c24" />
          <rect x="10" y="30" width="80" height="196" rx="22" fill="#e5f2eb" stroke="#c2cec5" strokeWidth="1.5" />
          <rect x="10" y="80" width="80" height="86" fill="#fafbf8" />
          <rect x="10" y="80" width="80" height="18" fill="#032c24" />
          <rect x="46" y="114" width="8" height="24" rx="2" fill="#087f5b" />
          <rect x="38" y="122" width="24" height="8" rx="2" fill="#087f5b" />
        </g>
        <g transform="translate(64 218) rotate(-32)">
          <rect x="0" y="0" width="56" height="22" rx="11" fill="#edf6f1" stroke="#c2cec5" />
          <rect x="0" y="0" width="29" height="22" rx="11" fill="#087f5b" />
        </g>
      </svg>
    </div>
  );
}

export default function HeroPharmacyScene({ scrollProgressRef }: HeroSceneProps) {
  const webgl = useWebGLSupport();
  const reducedMotion = usePrefersReducedMotion();

  if (webgl === false) {
    return <HeroPharmacyFallback />;
  }

  return (
    <SceneErrorBoundary fallback={<HeroPharmacyFallback />}>
      <div className="relative h-full w-full">
        {webgl === true ? (
          <Canvas
            shadows
            dpr={[1, 1.75]}
            camera={{ position: [0, 0.28, 6.05], fov: 36 }}
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: "high-performance",
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.06,
            }}
            aria-label="Interactive 3D pharmaceutical product arrangement"
          >
            <HeroSceneContent
              reducedMotion={reducedMotion}
              scrollProgressRef={scrollProgressRef}
            />
          </Canvas>
        ) : (
          <HeroPharmacyFallback />
        )}
      </div>
    </SceneErrorBoundary>
  );
}
