"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * Escena WebGL 3D de fondo para el Hero:
 * - Dos capas de estrellas en volumen 3D con paralaje real al puntero y profundidad al hacer scroll.
 * - En pantallas anchas (escritorio), un anillo orbital 3D sutil detrás del logo derecho sin invadir el texto.
 */

function StarLayer({
  count,
  radiusMin,
  radiusMax,
  size,
  opacity,
  speed,
  seedStart,
  pointer,
  scrollRef,
}: {
  count: number;
  radiusMin: number;
  radiusMax: number;
  size: number;
  opacity: number;
  speed: number;
  seedStart: number;
  pointer: React.MutableRefObject<{ x: number; y: number }>;
  scrollRef: React.MutableRefObject<number>;
}) {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color("#88ccff"),
      new THREE.Color("#e8f4ff"),
      new THREE.Color("#a996ff"),
      new THREE.Color("#56aaff"),
    ];

    let seed = seedStart;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const radius = radiusMin + rand() * (radiusMax - radiusMin);
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      pos[i3] = radius * Math.sin(phi) * Math.cos(theta) * 1.5;
      pos[i3 + 1] = radius * Math.cos(phi) * 1.0;
      pos[i3 + 2] = -2.0 - rand() * 8.0;

      const c = palette[Math.floor(rand() * palette.length)];
      col[i3] = c.r;
      col[i3 + 1] = c.g;
      col[i3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, [count, radiusMin, radiusMax, seedStart]);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const scrollProgress = Math.min(1, scrollRef.current / 700);

    pointsRef.current.rotation.y = THREE.MathUtils.damp(
      pointsRef.current.rotation.y,
      t * speed + pointer.current.x * 0.16,
      3.2,
      dt,
    );
    pointsRef.current.rotation.x = THREE.MathUtils.damp(
      pointsRef.current.rotation.x,
      pointer.current.y * 0.1 + scrollProgress * 0.2,
      3.2,
      dt,
    );
    pointsRef.current.position.z = THREE.MathUtils.damp(
      pointsRef.current.position.z,
      scrollProgress * 2.2,
      3.5,
      dt,
    );
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={size}
        vertexColors
        transparent
        opacity={opacity}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function DesktopOrbitalRings({
  pointer,
  scrollRef,
}: {
  pointer: React.MutableRefObject<{ x: number; y: number }>;
  scrollRef: React.MutableRefObject<number>;
}) {
  const { viewport } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const satRef = useRef<THREE.Mesh>(null);

  const isWideDesktop = viewport.width > 7.2;

  useFrame((state, delta) => {
    if (!groupRef.current || !isWideDesktop) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const scrollProgress = Math.min(1, scrollRef.current / 700);

    groupRef.current.rotation.y = THREE.MathUtils.damp(
      groupRef.current.rotation.y,
      pointer.current.x * 0.32 + t * 0.06,
      3.5,
      dt,
    );
    groupRef.current.rotation.x = THREE.MathUtils.damp(
      groupRef.current.rotation.x,
      -pointer.current.y * 0.22 + scrollProgress * 0.45 + 0.22,
      3.5,
      dt,
    );
    groupRef.current.position.y = THREE.MathUtils.damp(
      groupRef.current.position.y,
      Math.sin(t * 0.8) * 0.08 + scrollProgress * 0.9,
      4,
      dt,
    );

    if (ringARef.current) {
      ringARef.current.rotation.z = t * 0.1;
      ringARef.current.rotation.x = 1.12;
      ringARef.current.rotation.y = -0.18;
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.z = -t * 0.14;
      ringBRef.current.rotation.x = 1.28;
      ringBRef.current.rotation.y = 0.24;
    }
    if (satRef.current) {
      const a = t * 0.55;
      satRef.current.position.set(Math.cos(a) * 2.15, Math.sin(a) * 0.52, Math.sin(a) * 1.4);
    }
  });

  if (!isWideDesktop) return null;

  return (
    <group ref={groupRef} position={[viewport.width * 0.27, 0.05, -2.4]} scale={0.92}>
      <mesh ref={ringARef}>
        <torusGeometry args={[2.15, 0.008, 14, 120]} />
        <meshStandardMaterial
          color="#67b8ff"
          emissive="#1e78ee"
          emissiveIntensity={1.0}
          metalness={0.8}
          roughness={0.25}
          transparent
          opacity={0.22}
        />
      </mesh>
      <mesh ref={ringBRef}>
        <torusGeometry args={[1.65, 0.007, 14, 96]} />
        <meshStandardMaterial
          color="#9e8aff"
          emissive="#644dff"
          emissiveIntensity={0.95}
          metalness={0.8}
          roughness={0.25}
          transparent
          opacity={0.17}
        />
      </mesh>
      <mesh ref={satRef}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshBasicMaterial color="#b9ebff" />
      </mesh>
    </group>
  );
}

export default function HeroScene3D({ active }: { active: boolean }) {
  const pointer = useRef({ x: 0, y: 0 });
  const scrollRef = useRef(0);

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const onScroll = () => {
      scrollRef.current = window.scrollY;
    };
    onScroll();
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.4]}
      camera={{ position: [0, 0, 6.2], fov: 42 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      style={{ pointerEvents: "none" }}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 5, 5]} intensity={1.6} color="#bfe4ff" />
      <StarLayer count={260} radiusMin={2.8} radiusMax={10.5} size={0.045} opacity={0.62} speed={0.018} seedStart={1337} pointer={pointer} scrollRef={scrollRef} />
      <StarLayer count={120} radiusMin={1.8} radiusMax={6.5} size={0.07} opacity={0.48} speed={0.032} seedStart={4201} pointer={pointer} scrollRef={scrollRef} />
      <DesktopOrbitalRings pointer={pointer} scrollRef={scrollRef} />
    </Canvas>
  );
}
