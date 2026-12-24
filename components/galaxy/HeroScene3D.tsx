"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";

/**
 * Escena WebGL del héroe:
 * - Galaxia espiral con rotación diferencial que se abre hacia la cámara al hacer scroll.
 * - Campo de estrellas en viaje continuo; la velocidad del scroll las estira (salto "warp").
 * - Anillos orbitales y cristales flotantes con paralaje al puntero.
 */

type Input = { x: number; y: number; scroll: number; warp: number; travel: number };

function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const galaxyVertex = `
  attribute float aRadius, aAngle, aHeight, aSize, aPhase;
  attribute vec3 aColor;
  uniform float uTime, uDpr, uReveal;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float angle = aAngle + uTime * 0.22 / (0.45 + aRadius * 0.55);
    float radius = aRadius * mix(0.15, 1.0, uReveal);
    vec3 p = vec3(cos(angle) * radius, aHeight, sin(angle) * radius);
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    float twinkle = 0.75 + 0.25 * sin(uTime * 2.2 + aPhase);
    gl_PointSize = aSize * uDpr * twinkle * (7.0 / max(0.6, -view.z));
    vColor = aColor;
    vAlpha = twinkle * uReveal * smoothstep(0.25, 1.6, -view.z);
  }
`;

const spriteFragment = `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uOpacity;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float core = pow(max(0.0, 1.0 - d), 2.2);
    gl_FragColor = vec4(vColor + core * 0.35, core * vAlpha * uOpacity);
    #include <colorspace_fragment>
  }
`;

function Galaxy({ input, count }: { input: RefObject<Input>; count: number }) {
  const viewport = useThree(state => state.viewport);
  const dpr = useThree(state => state.viewport.dpr);
  const rig = useRef<THREE.Group>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const wide = viewport.width > 7.2;

  const data = useMemo(() => {
    const random = seeded(9177);
    const radius = new Float32Array(count);
    const angle = new Float32Array(count);
    const height = new Float32Array(count);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const color = new Float32Array(count * 3);
    const core = new THREE.Color("#d9f4ff");
    const mid = new THREE.Color("#2f8dff");
    const rim = new THREE.Color("#8a4dff");
    const mixed = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const bulge = i < count * 0.18;
      const r = bulge ? Math.pow(random(), 2) * 0.75 : 0.25 + Math.pow(random(), 1.1) * 3.5;
      const arm = (i % 3) * ((Math.PI * 2) / 3);
      const scatter = (Math.pow(random(), 2.4) * (random() < 0.5 ? -1 : 1)) * 0.95;
      radius[i] = r;
      angle[i] = bulge ? random() * Math.PI * 2 : arm + r * 1.75 + scatter;
      height[i] = (random() - 0.5) * (bulge ? 0.34 * (1 - r) : 0.16);
      size[i] = random() < 0.035 ? 8 + random() * 7 : 2.2 + random() * 3.2;
      phase[i] = random() * 12;
      const t = Math.min(1, r / 3.6);
      mixed.copy(core).lerp(mid, Math.min(1, t * 2.3));
      if (t > 0.45) mixed.lerp(rim, (t - 0.45) * 1.7);
      color.set([mixed.r, mixed.g, mixed.b], i * 3);
    }
    return { position: new Float32Array(count * 3), radius, angle, height, size, phase, color };
  }, [count]);

  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uDpr: { value: 1 }, uReveal: { value: 0 }, uOpacity: { value: 1 } }), []);

  useFrame((state, delta) => {
    const group = rig.current;
    const shader = material.current;
    if (!group || !shader || !input.current) return;
    const dt = Math.min(delta, 0.05);
    const { x, y, scroll } = input.current;
    const progress = Math.min(1, scroll / 800);
    shader.uniforms.uTime.value = state.clock.elapsedTime;
    shader.uniforms.uDpr.value = dpr;
    shader.uniforms.uReveal.value = THREE.MathUtils.damp(shader.uniforms.uReveal.value, 1, 3.2, dt);
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, 0.72 + y * 0.12 + progress * 0.6, 3, dt);
    group.rotation.z = THREE.MathUtils.damp(group.rotation.z, -0.3 + x * 0.07 - progress * 0.35, 3, dt);
    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, x * 0.24, 3, dt);
    group.scale.setScalar(THREE.MathUtils.damp(group.scale.x, (wide ? 1 : 0.62) * (1 + progress * 0.55), 3.5, dt));
  });

  return (
    <group ref={rig} position={[viewport.width * (wide ? 0.23 : 0.24), wide ? 0.05 : viewport.height * 0.26, -1.4]} rotation={[0.6, 0, -0.3]}>
      <points key={count} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[data.position, 3]} />
          <bufferAttribute attach="attributes-aRadius" args={[data.radius, 1]} />
          <bufferAttribute attach="attributes-aAngle" args={[data.angle, 1]} />
          <bufferAttribute attach="attributes-aHeight" args={[data.height, 1]} />
          <bufferAttribute attach="attributes-aSize" args={[data.size, 1]} />
          <bufferAttribute attach="attributes-aPhase" args={[data.phase, 1]} />
          <bufferAttribute attach="attributes-aColor" args={[data.color, 3]} />
        </bufferGeometry>
        <shaderMaterial ref={material} vertexShader={galaxyVertex} fragmentShader={spriteFragment} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </group>
  );
}

/** `aEnd` distingue la cabeza (0) de la cola (1) de cada estela. */
const warpVertex = `
  attribute float aEnd, aSize;
  attribute vec3 aColor;
  uniform float uTravel, uStretch, uDpr;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p.z = mod(p.z + uTravel, 18.0) - 13.0;
    float depth = smoothstep(-13.0, -9.0, p.z) * (1.0 - smoothstep(3.0, 5.0, p.z));
    p.z -= aEnd * uStretch;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = aSize * uDpr * (6.0 / max(1.0, -view.z));
    vColor = aColor;
    vAlpha = depth * (1.0 - aEnd);
  }
`;

const streakFragment = `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uOpacity;
  void main() {
    gl_FragColor = vec4(vColor, vAlpha * uOpacity);
    #include <colorspace_fragment>
  }
`;

function WarpStars({ input, count }: { input: RefObject<Input>; count: number }) {
  const dpr = useThree(state => state.viewport.dpr);
  const heads = useRef<THREE.ShaderMaterial>(null);
  const lines = useRef<THREE.ShaderMaterial>(null);

  const data = useMemo(() => {
    const random = seeded(4201);
    const position = new Float32Array(count * 3);
    const color = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const palette = ["#88ccff", "#e8f4ff", "#a996ff", "#56aaff"].map(value => new THREE.Color(value));
    for (let i = 0; i < count; i++) {
      position.set([(random() - 0.5) * 22, (random() - 0.5) * 12, random() * 18], i * 3);
      const tone = palette[Math.floor(random() * palette.length)];
      color.set([tone.r, tone.g, tone.b], i * 3);
      size[i] = 2 + random() * 4.5;
    }
    const linePosition = new Float32Array(count * 6);
    const lineColor = new Float32Array(count * 6);
    const end = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      for (let v = 0; v < 2; v++) {
        linePosition.set(position.subarray(i * 3, i * 3 + 3), i * 6 + v * 3);
        lineColor.set(color.subarray(i * 3, i * 3 + 3), i * 6 + v * 3);
        end[i * 2 + v] = v;
      }
    }
    return { position, color, size, head: new Float32Array(count), linePosition, lineColor, end, lineSize: new Float32Array(count * 2) };
  }, [count]);

  const uniforms = useMemo(() => ({
    head: { uTravel: { value: 0 }, uStretch: { value: 0 }, uDpr: { value: 1 }, uOpacity: { value: 0.85 } },
    line: { uTravel: { value: 0 }, uStretch: { value: 0 }, uDpr: { value: 1 }, uOpacity: { value: 0.6 } },
  }), []);

  useFrame((_, delta) => {
    const state = input.current;
    if (!state || !heads.current || !lines.current) return;
    const dt = Math.min(delta, 0.05);
    state.travel += dt * (0.35 + state.warp * 14);
    for (const material of [heads.current, lines.current]) {
      material.uniforms.uTravel.value = state.travel;
      material.uniforms.uStretch.value = state.warp * 2.6;
      material.uniforms.uDpr.value = dpr;
    }
  });

  return (
    <group key={count}>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[data.position, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[data.color, 3]} />
          <bufferAttribute attach="attributes-aSize" args={[data.size, 1]} />
          <bufferAttribute attach="attributes-aEnd" args={[data.head, 1]} />
        </bufferGeometry>
        <shaderMaterial ref={heads} vertexShader={warpVertex} fragmentShader={spriteFragment} uniforms={uniforms.head} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <lineSegments frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[data.linePosition, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[data.lineColor, 3]} />
          <bufferAttribute attach="attributes-aSize" args={[data.lineSize, 1]} />
          <bufferAttribute attach="attributes-aEnd" args={[data.end, 1]} />
        </bufferGeometry>
        <shaderMaterial ref={lines} vertexShader={warpVertex} fragmentShader={streakFragment} uniforms={uniforms.line} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </lineSegments>
    </group>
  );
}

function OrbitalRings({ input }: { input: RefObject<Input> }) {
  const viewport = useThree(state => state.viewport);
  const group = useRef<THREE.Group>(null);
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const satellite = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!group.current || !input.current) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const { x, y, scroll } = input.current;
    const progress = Math.min(1, scroll / 700);
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, x * 0.32 + t * 0.06, 3.5, dt);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, -y * 0.22 + progress * 0.45 + 0.22, 3.5, dt);
    group.current.position.y = THREE.MathUtils.damp(group.current.position.y, Math.sin(t * 0.8) * 0.08 + progress * 0.9, 4, dt);
    ringA.current?.rotation.set(1.12, -0.18, t * 0.1);
    ringB.current?.rotation.set(1.28, 0.24, -t * 0.14);
    satellite.current?.position.set(Math.cos(t * 0.55) * 2.45, Math.sin(t * 0.55) * 0.52, Math.sin(t * 0.55) * 1.4);
  });

  return (
    <group ref={group} position={[viewport.width * 0.24, 0.05, -2]}>
      <mesh ref={ringA}>
        <torusGeometry args={[2.45, 0.008, 12, 160]} />
        <meshBasicMaterial color="#67b8ff" transparent opacity={0.34} />
      </mesh>
      <mesh ref={ringB}>
        <torusGeometry args={[1.9, 0.007, 12, 128]} />
        <meshBasicMaterial color="#9e8aff" transparent opacity={0.28} />
      </mesh>
      <mesh ref={satellite}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshBasicMaterial color="#e2f7ff" />
      </mesh>
    </group>
  );
}

/** Poliedros de cristal que flotan en distintos planos y dan escala a la profundidad. */
function Crystals({ input }: { input: RefObject<Input> }) {
  const viewport = useThree(state => state.viewport);
  const group = useRef<THREE.Group>(null);
  const items = useMemo(() => [
    { at: [0.43, 0.27, -1], size: 0.24, color: "#5cc4ff", shape: 0 },
    { at: [0.08, -0.33, -0.5], size: 0.17, color: "#9b7bff", shape: 1 },
    { at: [0.45, -0.26, -2], size: 0.34, color: "#4b7dff", shape: 1 },
    { at: [-0.05, 0.36, -3], size: 0.22, color: "#7de3ff", shape: 0 },
  ] as const, []);

  useFrame((_, delta) => {
    if (!group.current || !input.current) return;
    const dt = Math.min(delta, 0.05);
    const { x, y, scroll } = input.current;
    group.current.position.x = THREE.MathUtils.damp(group.current.position.x, -x * 0.22, 3, dt);
    group.current.position.y = THREE.MathUtils.damp(group.current.position.y, y * 0.16 + scroll * 0.0028, 3, dt);
  });

  return (
    <group ref={group}>
      {items.map((item, index) => (
        <Float key={index} speed={1.6 + index * 0.25} rotationIntensity={2.2} floatIntensity={1.3}>
          <group position={[item.at[0] * viewport.width, item.at[1] * viewport.height, item.at[2]]}>
            <mesh>
              {item.shape === 0 ? <icosahedronGeometry args={[item.size, 0]} /> : <octahedronGeometry args={[item.size, 0]} />}
              <meshStandardMaterial color={item.color} flatShading metalness={0.55} roughness={0.2} emissive={item.color} emissiveIntensity={0.28} transparent opacity={0.55} />
            </mesh>
            <mesh scale={1.28}>
              {item.shape === 0 ? <icosahedronGeometry args={[item.size, 0]} /> : <octahedronGeometry args={[item.size, 0]} />}
              <meshBasicMaterial color={item.color} wireframe transparent opacity={0.3} />
            </mesh>
          </group>
        </Float>
      ))}
    </group>
  );
}

function Scene({ input }: { input: RefObject<Input> }) {
  const small = useThree(state => state.size.width < 800);
  const wide = useThree(state => state.viewport.width > 7.2);
  const lastScroll = useRef(-1);

  useFrame((state, delta) => {
    const current = input.current;
    if (!current) return;
    const dt = Math.min(delta, 0.05);
    const speed = lastScroll.current < 0 ? 0 : Math.abs(current.scroll - lastScroll.current) / Math.max(dt, 0.008);
    lastScroll.current = current.scroll;
    const goal = Math.min(1, speed / 2600);
    current.warp = THREE.MathUtils.damp(current.warp, goal, goal > current.warp ? 9 : 2.6, dt);
    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, current.x * 0.26, 2.6, dt);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, -current.y * 0.18, 2.6, dt);
    state.camera.lookAt(0, 0, -2);
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 5, 5]} intensity={2} color="#bfe4ff" />
      <directionalLight position={[-5, -2, 2]} intensity={1.4} color="#8b5bff" />
      <Galaxy input={input} count={small ? 3200 : 9000} />
      <WarpStars input={input} count={small ? 220 : 520} />
      {wide && <OrbitalRings input={input} />}
      {!small && <Crystals input={input} />}
    </>
  );
}

export default function HeroScene3D({ active }: { active: boolean }) {
  const input = useRef<Input>({ x: 0, y: 0, scroll: 0, warp: 0, travel: 0 });

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      input.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      input.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const onScroll = () => { input.current.scroll = window.scrollY; };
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
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 6.2], fov: 42 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      style={{ pointerEvents: "none" }}
    >
      <Scene input={input} />
    </Canvas>
  );
}
