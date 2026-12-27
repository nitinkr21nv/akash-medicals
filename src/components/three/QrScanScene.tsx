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

function createStandeeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 768, 1080);

    // Midnight navy top header + medical blue stripe
    ctx.fillStyle = "#071d36";
    ctx.fillRect(0, 0, 768, 240);
    ctx.fillStyle = "#1769e0";
    ctx.fillRect(0, 240, 768, 14);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 62px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Akash Medicals", 384, 122);
    ctx.fillStyle = "#66d9ef";
    ctx.font = "500 30px system-ui, sans-serif";
    ctx.fillText("Scan to Check Availability", 384, 186);

    const qrX = 164;
    const qrY = 340;
    const size = 440;
    const cells = 17;
    const cell = size / cells;

    ctx.fillStyle = "#071d36";
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const pseudo = (r * 7 + c * 13 + r * c) % 3 !== 0;
        if (pseudo) {
          ctx.fillRect(qrX + c * cell, qrY + r * cell, cell - 2, cell - 2);
        }
      }
    }

    const drawFinder = (fx: number, fy: number) => {
      ctx.fillStyle = "#071d36";
      ctx.fillRect(fx, fy, cell * 4.2, cell * 4.2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(fx + cell * 0.72, fy + cell * 0.72, cell * 2.76, cell * 2.76);
      ctx.fillStyle = "#1769e0";
      ctx.fillRect(fx + cell * 1.4, fy + cell * 1.4, cell * 1.4, cell * 1.4);
    };
    drawFinder(qrX, qrY);
    drawFinder(qrX + (cells - 4.2) * cell, qrY);
    drawFinder(qrX, qrY + (cells - 4.2) * cell);

    ctx.fillStyle = "#071d36";
    ctx.font = "700 30px system-ui, sans-serif";
    ctx.fillText("No app required", 384, 868);
    ctx.fillStyle = "#647a93";
    ctx.font = "500 24px system-ui, sans-serif";
    ctx.fillText("Betiahata · Shastri Chowk Road", 384, 916);

    ctx.fillStyle = "#eaf4ff";
    ctx.fillRect(0, 976, 768, 104);
    ctx.fillStyle = "#071d36";
    ctx.font = "600 24px monospace";
    ctx.fillText("+91 79056 40340 · GORAKHPUR", 384, 1038);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function QrScanAssembly({ reducedMotion }: { reducedMotion: boolean }) {
  const standeeTex = useMemo(() => createStandeeTexture(), []);
  const phoneRef = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (phoneRef.current && !reducedMotion) {
      phoneRef.current.position.y = 0.08 + Math.sin(t * 1.25) * 0.055;
      phoneRef.current.rotation.z = -0.05 + Math.sin(t * 0.8) * 0.025;
    }
    if (beamRef.current && !reducedMotion) {
      beamRef.current.position.y = -0.02 + Math.sin(t * 2.1) * 0.36;
    }
  });

  return (
    <group position={[0, -0.05, 0]}>
      <mesh position={[-0.6, -1.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.72, 0.14, 0.68]} />
        <meshStandardMaterial color="#071d36" roughness={0.28} metalness={0.62} />
      </mesh>
      <group position={[-0.6, -0.04, 0]} rotation={[-0.08, 0.28, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.54, 2.1, 0.11]} />
          <meshPhysicalMaterial
            color="#eaf4ff"
            transmission={0.35}
            ior={1.49}
            thickness={0.25}
            roughness={0.08}
            clearcoat={1}
          />
        </mesh>
        <mesh position={[0, 0, 0.058]}>
          <planeGeometry args={[1.4, 1.96]} />
          <meshStandardMaterial map={standeeTex} roughness={0.35} />
        </mesh>
        <mesh ref={beamRef} position={[0, 0, 0.072]}>
          <boxGeometry args={[1.08, 0.026, 0.008]} />
          <meshStandardMaterial
            color="#66d9ef"
            emissive="#66d9ef"
            emissiveIntensity={1.6}
            toneMapped={false}
          />
        </mesh>
      </group>

      <group
        ref={phoneRef}
        position={[1.06, 0.08, 0.65]}
        rotation={[-0.06, -0.58, -0.05]}
      >
        <mesh castShadow>
          <boxGeometry args={[0.9, 1.78, 0.075]} />
          <meshPhysicalMaterial
            color="#041326"
            roughness={0.18}
            metalness={0.82}
            clearcoat={1}
          />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <planeGeometry args={[0.8, 1.62]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.12} />
        </mesh>
        <mesh position={[0, 0.56, 0.043]}>
          <planeGeometry args={[0.8, 0.36]} />
          <meshStandardMaterial color="#071d36" />
        </mesh>
        <mesh position={[0, 0.72, 0.045]}>
          <planeGeometry args={[0.2, 0.045]} />
          <meshStandardMaterial color="#000000" />
        </mesh>
        <mesh position={[0, 0.14, 0.043]}>
          <planeGeometry args={[0.64, 0.18]} />
          <meshStandardMaterial color="#1769e0" />
        </mesh>
        <mesh position={[0, -0.14, 0.043]}>
          <planeGeometry args={[0.64, 0.16]} />
          <meshStandardMaterial color="#eaf4ff" />
        </mesh>
        <mesh position={[0, -0.38, 0.043]}>
          <planeGeometry args={[0.64, 0.16]} />
          <meshStandardMaterial color="#eaf4ff" />
        </mesh>
      </group>
    </group>
  );
}

function QrScanFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center rounded-2xl bg-[#041326] p-6 text-center text-white">
      <p className="text-sm text-[#a6bdd6]">
        Scan the live A5 standee beside this panel with any phone camera.
      </p>
    </div>
  );
}

export default function QrScanScene() {
  const webgl = useWebGLSupport();
  const reducedMotion = usePrefersReducedMotion();

  if (webgl === false) return <QrScanFallback />;

  return (
    <SceneErrorBoundary fallback={<QrScanFallback />}>
      <div className="relative h-[300px] w-full sm:h-[340px]">
        {webgl === true ? (
          <Canvas
            shadows
            dpr={[1, 1.5]}
            camera={{ position: [0.35, 0.25, 4.35], fov: 37 }}
            gl={{
              antialias: true,
              alpha: true,
              toneMapping: THREE.ACESFilmicToneMapping,
            }}
            aria-label="Animated 3D smartphone scanning an acrylic QR standee"
          >
            <ambientLight intensity={0.75} />
            <directionalLight position={[4, 6, 5]} intensity={1.55} castShadow />
            <directionalLight position={[-4, 1.5, 2]} intensity={0.75} color="#66d9ef" />
            <Environment resolution={64} frames={1}>
              <Lightformer intensity={1.8} position={[0, 4, 4]} scale={[6, 4, 1]} color="#eaf4ff" />
            </Environment>
            <QrScanAssembly reducedMotion={reducedMotion} />
            <ContactShadows
              position={[0, -1.16, 0]}
              opacity={0.45}
              scale={6.2}
              blur={2.5}
              far={3}
              color="#000000"
            />
          </Canvas>
        ) : (
          <QrScanFallback />
        )}
      </div>
    </SceneErrorBoundary>
  );
}
