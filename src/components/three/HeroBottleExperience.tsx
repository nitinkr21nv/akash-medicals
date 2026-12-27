"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import {
  SceneErrorBoundary,
  useElementActive,
  useIsLowPowerOrMobile,
  usePrefersReducedMotion,
  useWebGLSupport,
} from "./SceneGuard";

interface HeroBottleExperienceProps {
  /** 0 = closed bottle (opening/top), 1 = fully unscrewed & exploded capsules */
  progressRef: React.MutableRefObject<number>;
  /** 0–1 cinematic macro approach timeline for opening */
  introRef?: React.MutableRefObject<number>;
}

function createMedicalBlueLabelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  // Optimized 1024x512 GPU texture (4x less VRAM than 2048x1024 with crisp typography)
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#071d36";
    ctx.fillRect(0, 0, canvas.width, 64);
    ctx.fillStyle = "#1769e0";
    ctx.fillRect(0, 64, canvas.width, 10);
    ctx.fillStyle = "#66d9ef";
    ctx.fillRect(0, 74, canvas.width, 4);
    ctx.fillStyle = "#eaf4ff";
    ctx.fillRect(0, canvas.height - 32, canvas.width, 32);

    ctx.fillStyle = "#66d9ef";
    ctx.fillRect(96, 19, 7, 26);
    ctx.fillRect(86, 29, 27, 7);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 24px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("AKASH MEDICALS", 126, 41);

    ctx.fillStyle = "#66d9ef";
    ctx.font = "500 15px monospace";
    ctx.textAlign = "right";
    ctx.fillText("GORAKHPUR", canvas.width - 86, 39);

    ctx.textAlign = "center";
    ctx.fillStyle = "#071d36";
    ctx.font = "800 66px system-ui, -apple-system, sans-serif";
    ctx.fillText("Care Series", canvas.width / 2, 210);

    ctx.fillStyle = "#1769e0";
    ctx.font = "600 25px system-ui, -apple-system, sans-serif";
    ctx.fillText("Retail Pharmacy · Gorakhpur", canvas.width / 2, 254);

    ctx.strokeStyle = "#b8cbe0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(230, 286);
    ctx.lineTo(canvas.width - 230, 286);
    ctx.stroke();

    ctx.fillStyle = "#3d526b";
    ctx.font = "500 20px system-ui, -apple-system, sans-serif";
    ctx.fillText("Betiahata · Shastri Chowk Road", canvas.width / 2, 326);

    ctx.fillStyle = "#647a93";
    ctx.font = "600 15px monospace";
    ctx.fillText("+91 79056 40340  ·  COUNTER AVAILABILITY", canvas.width / 2, 362);

    ctx.fillStyle = "#1769e0";
    ctx.fillRect(canvas.width / 2 - 60, 392, 120, 6);
    ctx.fillStyle = "#66d9ef";
    ctx.fillRect(canvas.width / 2 - 85, 405, 170, 4);

    ctx.fillStyle = "#071d36";
    ctx.font = "600 12px monospace";
    ctx.fillText(
      "ILLUSTRATIVE PACKAGING  ·  NOT FOR ONLINE SALE",
      canvas.width / 2,
      canvas.height - 11
    );
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
    grad.addColorStop(0, "rgba(4, 19, 38, 0.62)");
    grad.addColorStop(0.55, "rgba(4, 19, 38, 0.25)");
    grad.addColorStop(1, "rgba(4, 19, 38, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

interface BurstParticle {
  kind: "capsule" | "tablet";
  origin: [number, number, number];
  target: [number, number, number];
  rotStart: [number, number, number];
  rotEnd: [number, number, number];
  delay: number;
  scale: number;
  phase: number;
}

function makeBurstData(isLite: boolean): {
  capsules: BurstParticle[];
  tablets: BurstParticle[];
} {
  const capCount = isLite ? 12 : 18;
  const tabCount = isLite ? 6 : 9;
  const capsules: BurstParticle[] = [];
  const tablets: BurstParticle[] = [];

  // Bounded radius keeps all emerging capsules/tablets safely inside mobile & desktop frustums!
  for (let i = 0; i < capCount; i++) {
    const t = i / capCount;
    const angle = t * Math.PI * 2 + (i % 3) * 0.22;
    const radius = 0.56 + (i % 4) * 0.26;
    const rise = 0.85 + (i % 3) * 0.36 + Math.sin(i * 1.7) * 0.16;
    capsules.push({
      kind: "capsule",
      origin: [
        Math.cos(angle) * 0.15,
        0.16 + (i % 3) * 0.1,
        Math.sin(angle) * 0.15,
      ],
      target: [
        Math.cos(angle) * radius,
        rise,
        Math.sin(angle) * (radius * 0.58) + (i % 2 === 0 ? 0.22 : -0.14),
      ],
      rotStart: [i * 0.2, i * 0.4, i * 0.1],
      rotEnd: [
        Math.sin(i * 1.7) * 2.0,
        Math.cos(i * 1.3) * 2.2,
        Math.sin(i * 2.3) * 1.6,
      ],
      delay: (i % 6) * 0.055,
      scale: 0.78 + (i % 3) * 0.11,
      phase: i * 0.65,
    });
  }

  for (let j = 0; j < tabCount; j++) {
    const angle = (j / tabCount) * Math.PI * 2 + 0.4;
    const radius = 0.72 + (j % 3) * 0.28;
    const rise = 0.68 + (j % 3) * 0.36;
    tablets.push({
      kind: "tablet",
      origin: [
        Math.cos(angle) * 0.14,
        0.22 + (j % 3) * 0.09,
        Math.sin(angle) * 0.14,
      ],
      target: [
        Math.cos(angle) * radius,
        rise,
        Math.sin(angle) * (radius * 0.52) + 0.12,
      ],
      rotStart: [0.3, j * 0.5, 0.2],
      rotEnd: [1.3 + j * 0.35, 2.0 + j * 0.28, 0.7 + j * 0.45],
      delay: (j % 5) * 0.06 + 0.04,
      scale: 0.8 + (j % 2) * 0.1,
      phase: j * 0.9,
    });
  }

  return { capsules, tablets };
}

function easeOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 3);
}

// Reusable scratch objects (ZERO per-frame GC allocations!)
const _dummy = new THREE.Object3D();
const _halfDummy = new THREE.Object3D();
const _vecA = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();

function InstancedBottleScene({
  progressRef,
  introRef,
  reducedMotion,
  isLite,
}: {
  progressRef: React.MutableRefObject<number>;
  introRef?: React.MutableRefObject<number>;
  reducedMotion: boolean;
  isLite: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const capRef = useRef<THREE.Group>(null);
  const knurlsRef = useRef<THREE.InstancedMesh>(null);
  const capTopInstRef = useRef<THREE.InstancedMesh>(null);
  const capBotInstRef = useRef<THREE.InstancedMesh>(null);
  const capRingInstRef = useRef<THREE.InstancedMesh>(null);
  const tabletInstRef = useRef<THREE.InstancedMesh>(null);

  const labelTexture = useMemo(() => createMedicalBlueLabelTexture(), []);
  const shadowTexture = useMemo(() => createSoftShadowTexture(), []);
  const { capsules, tablets } = useMemo(() => makeBurstData(isLite), [isLite]);

  // Shared reusable geometries (disposed cleanly on unmount)
  const geometries = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -1.58),
      new THREE.Vector2(0.66, -1.58),
      new THREE.Vector2(0.82, -1.49),
      new THREE.Vector2(0.88, -1.32),
      new THREE.Vector2(0.88, -0.05),
      new THREE.Vector2(0.86, 0.12),
      new THREE.Vector2(0.74, 0.31),
      new THREE.Vector2(0.56, 0.45),
      new THREE.Vector2(0.52, 0.55),
      new THREE.Vector2(0.52, 0.86),
      new THREE.Vector2(0.47, 0.88),
      new THREE.Vector2(0.45, 0.55),
      new THREE.Vector2(0.0, 0.49),
    ];
    const bottle = new THREE.LatheGeometry(pts, isLite ? 40 : 56);
    const label = new THREE.CylinderGeometry(
      0.888,
      0.888,
      1.15,
      isLite ? 40 : 56,
      1,
      true,
      -Math.PI * 0.62,
      Math.PI * 1.24
    );
    const knurl = new THREE.BoxGeometry(0.016, 0.28, 0.012);
    const capHalf = new THREE.CapsuleGeometry(0.092, 0.135, 8, 16);
    const capRing = new THREE.TorusGeometry(0.091, 0.006, 6, 16);
    const tablet = new THREE.CapsuleGeometry(0.095, 0.06, 8, 16);
    tablet.scale(1.55, 0.68, 0.9);
    return { bottle, label, knurl, capHalf, capRing, tablet };
  }, [isLite]);

  useEffect(() => {
    return () => {
      labelTexture.dispose();
      shadowTexture.dispose();
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [labelTexture, shadowTexture, geometries]);

  // Populate 40 cap knurl instances once (1 draw call instead of 40!)
  useLayoutEffect(() => {
    if (!knurlsRef.current) return;
    const count = 40;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      _dummy.position.set(
        Math.cos(angle) * 0.606,
        0,
        Math.sin(angle) * 0.606
      );
      _dummy.rotation.set(0, -angle, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      knurlsRef.current.setMatrixAt(i, _dummy.matrix);
    }
    knurlsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const rawOpen = Math.max(0, Math.min(1, progressRef.current));
    const intro = introRef ? Math.max(0, Math.min(1, introRef.current)) : 1;
    const dt = Math.min(delta * 5.2, 1);

    // Responsive aspect-aware camera & framing math (guarantees ZERO mobile clipping!)
    const { size, camera } = state;
    const aspect = Math.max(0.42, size.width / Math.max(1, size.height));
    const isPortrait = aspect < 1.02;
    const vFovRad = (36 * Math.PI) / 180;
    const hFovHalf = Math.atan(Math.tan(vFovRad / 2) * aspect);

    // Bound full burst composition horizontally (±1.75) & vertically (y -1.7 to +2.4)
    const minDistForWidth = 1.75 / Math.tan(hFovHalf);
    const minDistForHeight = 2.55 / Math.tan(vFovRad / 2);

    // Macro cinematic close-up during opening intro, pulling smoothly back as bottle opens
    const targetCamZ = isPortrait
      ? Math.max(minDistForWidth, minDistForHeight, 7.2) + rawOpen * 0.9
      : 5.2 + easeOutCubic(intro) * 0.65 + rawOpen * 1.1;
    const targetCamY = isPortrait ? 0.55 : 0.25 + rawOpen * 0.28;

    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, dt);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, dt);
    camera.lookAt(isPortrait ? 0 : 0.72, isPortrait ? -0.25 : 0.15, 0);

    // Root bottle placement & subtle cursor tilt
    if (rootRef.current) {
      const targetX = isPortrait ? 0 : 1.48 - rawOpen * 0.22;
      const targetY = isPortrait ? -1.24 - rawOpen * 0.12 : -0.24 - rawOpen * 0.14;
      const baseScale = isPortrait ? 0.73 : 0.98;
      const targetScale = reducedMotion
        ? baseScale
        : baseScale * (0.9 + easeOutCubic(intro) * 0.1);

      rootRef.current.position.x = THREE.MathUtils.lerp(
        rootRef.current.position.x,
        targetX,
        dt
      );
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        targetY + (reducedMotion ? 0 : Math.sin(t * 1.1) * 0.035),
        dt
      );
      rootRef.current.scale.setScalar(
        THREE.MathUtils.lerp(rootRef.current.scale.x, targetScale, dt)
      );

      const pointerX = isLite ? 0 : state.pointer.x * 0.22;
      const pointerY = isLite ? 0 : state.pointer.y * -0.09;
      const targetRY = reducedMotion
        ? -0.15
        : pointerX - 0.12 + rawOpen * Math.PI * 0.25 + Math.sin(t * 0.4) * 0.05;
      const targetRX = reducedMotion
        ? 0.06
        : pointerY + 0.07 + rawOpen * 0.1;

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
    }

    // Separate Screw Cap: unscrew -> lift clear -> tilt neatly inside safe bounds
    if (capRef.current) {
      const unscrewPhase = Math.min(1, rawOpen * 2.1);
      const liftPhase = easeOutCubic(Math.max(0, (rawOpen - 0.08) / 0.92));

      capRef.current.rotation.y = reducedMotion ? 0 : unscrewPhase * Math.PI * 2.2;
      capRef.current.position.y = 0.86 + liftPhase * 1.15;
      capRef.current.position.x = liftPhase * (isPortrait ? 0.95 : 1.18);
      capRef.current.position.z = liftPhase * 0.16;
      capRef.current.rotation.z = -liftPhase * 0.68;
      capRef.current.rotation.x = liftPhase * 0.24;
    }

    // Update all instanced capsules in 1 tight zero-allocation loop (3 draw calls total!)
    const showBurst = rawOpen > 0.12;
    if (
      capTopInstRef.current &&
      capBotInstRef.current &&
      capRingInstRef.current
    ) {
      for (let i = 0; i < capsules.length; i++) {
        const p = capsules[i];
        if (!showBurst) {
          _dummy.scale.setScalar(0);
          _dummy.updateMatrix();
          capTopInstRef.current.setMatrixAt(i, _dummy.matrix);
          capBotInstRef.current.setMatrixAt(i, _dummy.matrix);
          capRingInstRef.current.setMatrixAt(i, _dummy.matrix);
          continue;
        }

        const localProgress = Math.max(
          0,
          Math.min(1, (rawOpen - 0.14 - p.delay) / 0.62)
        );
        const e = easeOutCubic(localProgress);
        const floatAmp = reducedMotion ? 0 : 0.038 * e;

        const px = THREE.MathUtils.lerp(p.origin[0], p.target[0], e);
        const py =
          THREE.MathUtils.lerp(p.origin[1], p.target[1], e) +
          Math.sin(localProgress * Math.PI) * 0.34 +
          Math.sin(t * 1.5 + p.phase) * floatAmp;
        const pz = THREE.MathUtils.lerp(p.origin[2], p.target[2], e);

        _euler.set(
          THREE.MathUtils.lerp(p.rotStart[0], p.rotEnd[0], e),
          THREE.MathUtils.lerp(p.rotStart[1], p.rotEnd[1], e) +
            (reducedMotion ? 0 : t * 0.15 * e),
          THREE.MathUtils.lerp(p.rotStart[2], p.rotEnd[2], e)
        );
        _quat.setFromEuler(_euler);

        const s = p.scale * (0.5 + e * 0.5);

        // Blue top capsule half (+0.105 local Y)
        _vecA.set(0, 0.105 * s, 0).applyQuaternion(_quat);
        _halfDummy.position.set(px + _vecA.x, py + _vecA.y, pz + _vecA.z);
        _halfDummy.quaternion.copy(_quat);
        _halfDummy.scale.setScalar(s);
        _halfDummy.updateMatrix();
        capTopInstRef.current.setMatrixAt(i, _halfDummy.matrix);

        // White bottom capsule half (-0.105 local Y)
        _vecA.set(0, -0.105 * s, 0).applyQuaternion(_quat);
        _halfDummy.position.set(px + _vecA.x, py + _vecA.y, pz + _vecA.z);
        _halfDummy.quaternion.copy(_quat);
        _halfDummy.scale.setScalar(s);
        _halfDummy.updateMatrix();
        capBotInstRef.current.setMatrixAt(i, _halfDummy.matrix);

        // Cyan seam collar (0 local Y, rotated 90deg X)
        _halfDummy.position.set(px, py, pz);
        _halfDummy.quaternion.copy(_quat);
        _halfDummy.rotateX(Math.PI / 2);
        _halfDummy.scale.setScalar(s);
        _halfDummy.updateMatrix();
        capRingInstRef.current.setMatrixAt(i, _halfDummy.matrix);
      }
      capTopInstRef.current.instanceMatrix.needsUpdate = true;
      capBotInstRef.current.instanceMatrix.needsUpdate = true;
      capRingInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // Update all instanced scored tablets (1 draw call total!)
    if (tabletInstRef.current) {
      for (let j = 0; j < tablets.length; j++) {
        const p = tablets[j];
        if (!showBurst) {
          _dummy.scale.setScalar(0);
          _dummy.updateMatrix();
          tabletInstRef.current.setMatrixAt(j, _dummy.matrix);
          continue;
        }
        const localProgress = Math.max(
          0,
          Math.min(1, (rawOpen - 0.16 - p.delay) / 0.62)
        );
        const e = easeOutCubic(localProgress);
        const floatAmp = reducedMotion ? 0 : 0.032 * e;

        _dummy.position.set(
          THREE.MathUtils.lerp(p.origin[0], p.target[0], e),
          THREE.MathUtils.lerp(p.origin[1], p.target[1], e) +
            Math.sin(localProgress * Math.PI) * 0.3 +
            Math.sin(t * 1.4 + p.phase) * floatAmp,
          THREE.MathUtils.lerp(p.origin[2], p.target[2], e)
        );
        _dummy.rotation.set(
          THREE.MathUtils.lerp(p.rotStart[0], p.rotEnd[0], e),
          THREE.MathUtils.lerp(p.rotStart[1], p.rotEnd[1], e) +
            (reducedMotion ? 0 : t * 0.14 * e),
          THREE.MathUtils.lerp(p.rotStart[2], p.rotEnd[2], e)
        );
        _dummy.scale.setScalar(p.scale * (0.5 + e * 0.5));
        _dummy.updateMatrix();
        tabletInstRef.current.setMatrixAt(j, _dummy.matrix);
      }
      tabletInstRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={rootRef} position={[1.48, -0.24, 0]}>
      {/* Baked soft contact shadow plane (zero per-frame FBO pass!) */}
      <mesh position={[0, -1.66, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.4, 3.4]} />
        <meshBasicMaterial map={shadowTexture} transparent opacity={0.85} depthWrite={false} />
      </mesh>

      {/* Matte Clinical-White HDPE Bottle */}
      <mesh geometry={geometries.bottle} castShadow receiveShadow>
        <meshStandardMaterial color="#f4f8fc" roughness={0.28} metalness={0.05} />
      </mesh>

      {/* Recessed dark inner bottle throat */}
      <mesh position={[0, 0.54, 0]}>
        <cylinderGeometry args={[0.435, 0.435, 0.18, 28]} />
        <meshStandardMaterial color="#0b223d" roughness={0.9} />
      </mesh>

      {/* Helical neck threads */}
      {[0.61, 0.69, 0.77].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]} rotation={[Math.PI / 2, 0.06, 0]}>
          <torusGeometry args={[0.525, 0.018, 10, 40]} />
          <meshStandardMaterial color="#dbe7f4" roughness={0.34} metalness={0.06} />
        </mesh>
      ))}

      {/* Akash Medicals wrap label */}
      <mesh position={[0, -0.66, 0]} geometry={geometries.label}>
        <meshStandardMaterial map={labelTexture} roughness={0.58} metalness={0.02} />
      </mesh>

      {/* Medical-blue neck ring */}
      <mesh position={[0, 0.53, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.535, 0.016, 10, 44]} />
        <meshStandardMaterial color="#1769e0" metalness={0.65} roughness={0.25} />
      </mesh>

      {/* Separate Child-Safety Screw Cap + 1 InstancedMesh for 40 Knurls */}
      <group ref={capRef} position={[0, 0.86, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.6, 0.61, 0.34, 44]} />
          <meshStandardMaterial color="#e9f2fc" roughness={0.24} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.54, 0.6, 0.045, 44]} />
          <meshStandardMaterial color="#dce8f5" roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.205, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.015, 10, 36]} />
          <meshStandardMaterial color="#1769e0" roughness={0.28} metalness={0.45} />
        </mesh>
        <instancedMesh
          ref={knurlsRef}
          args={[geometries.knurl, undefined, 40]}
        >
          <meshStandardMaterial color="#cbd9e8" roughness={0.42} />
        </instancedMesh>
        <mesh position={[0, -0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.46, 0.6, 36]} />
          <meshStandardMaterial color="#b9cce0" roughness={0.55} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Instanced Blue/White Capsules & Scored Oblong Tablets (4 draw calls total!) */}
      <instancedMesh
        ref={capTopInstRef}
        args={[geometries.capHalf, undefined, capsules.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial color="#1769e0" roughness={0.14} metalness={0.1} />
      </instancedMesh>
      <instancedMesh
        ref={capBotInstRef}
        args={[geometries.capHalf, undefined, capsules.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial color="#f8fbff" roughness={0.18} metalness={0.04} />
      </instancedMesh>
      <instancedMesh
        ref={capRingInstRef}
        args={[geometries.capRing, undefined, capsules.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial color="#66d9ef" metalness={0.7} roughness={0.2} />
      </instancedMesh>
      <instancedMesh
        ref={tabletInstRef}
        args={[geometries.tablet, undefined, tablets.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial color="#f8fafc" roughness={0.24} metalness={0.04} />
      </instancedMesh>
    </group>
  );
}

export function HeroBottleFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <svg
        viewBox="0 0 360 380"
        className="h-full max-h-[360px] w-full max-w-[360px]"
        role="img"
        aria-label="Akash Medicals medicine bottle opening with blue and white capsules"
      >
        <ellipse cx="180" cy="340" rx="112" ry="18" fill="#041326" opacity="0.65" />
        <g transform="translate(232 92) rotate(28)">
          <rect x="-46" y="-18" width="92" height="36" rx="8" fill="#e9f2fc" />
        </g>
        <g transform="translate(115 96) rotate(-35)">
          <rect x="0" y="0" width="44" height="18" rx="9" fill="#f8fafc" />
          <rect x="0" y="0" width="22" height="18" rx="9" fill="#1769e0" />
        </g>
        <g transform="translate(166 56) rotate(18)">
          <rect x="0" y="0" width="44" height="18" rx="9" fill="#f8fafc" />
          <rect x="0" y="0" width="22" height="18" rx="9" fill="#1769e0" />
        </g>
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
  const containerRef = useRef<HTMLDivElement>(null);
  const webgl = useWebGLSupport();
  const reducedMotion = usePrefersReducedMotion();
  const isLite = useIsLowPowerOrMobile();
  const { isVisible, isTabActive } = useElementActive(containerRef, "120px");

  if (webgl === false) return <HeroBottleFallback />;

  const activeLoop =
    webgl === true && isVisible && isTabActive
      ? reducedMotion
        ? "demand"
        : "always"
      : "never";

  return (
    <SceneErrorBoundary fallback={<HeroBottleFallback />}>
      <div ref={containerRef} className="relative h-full w-full">
        {webgl === true ? (
          <Canvas
            frameloop={activeLoop}
            dpr={isLite ? [1, 1.25] : [1, 1.75]}
            camera={{ position: [0, 0.25, 5.8], fov: 36 }}
            gl={{
              antialias: !isLite,
              alpha: true,
              powerPreference: "high-performance",
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.06,
            }}
            aria-label="Interactive 3D medicine bottle opening with unscrewing cap and emerging blue and white capsules"
          >
            <ambientLight intensity={0.55} color="#dbeeff" />
            <hemisphereLight args={["#eaf4ff", "#0c2a4d", 0.7]} />
            <directionalLight position={[5, 7, 5]} intensity={1.5} color="#ffffff" />
            <directionalLight position={[-5, 3, -2]} intensity={1.05} color="#66d9ef" />
            <directionalLight position={[2, -3, 3]} intensity={0.45} color="#1769e0" />
            <Environment resolution={isLite ? 64 : 128} frames={1}>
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
            <InstancedBottleScene
              progressRef={progressRef}
              introRef={introRef}
              reducedMotion={reducedMotion}
              isLite={isLite}
            />
          </Canvas>
        ) : (
          <HeroBottleFallback />
        )}
      </div>
    </SceneErrorBoundary>
  );
}
