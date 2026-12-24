"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";

/** Estado del vuelo calculado por la ruta orbital, en coordenadas del documento (px). */
export type ShipState = {
  visible: boolean;
  x: number;
  y: number;
  /** Rumbo en grados, en coordenadas de pantalla (y hacia abajo). */
  angle: number;
  /** -1 al fondo, +1 en primer plano. */
  depth: number;
  scale: number;
  thrust: number;
};

/** Lado del lienzo que acompaña al cohete. Debe coincidir con `.rocket3d` en effects.css. */
export const ROCKET_BOX = 420;

const PARTICLES = 240;
/** El modelo mide ~40 unidades; con este factor queda cerca de 90 px en escritorio. */
const MODEL_SCALE = 1.9;
const TAIL = 17;

const flameVertex = `
  varying vec2 vUv;
  uniform float uTime, uPower;
  void main() {
    vUv = uv;
    vec3 p = position;
    float wobble = sin(uTime * 38.0 + position.x * 0.9) * 0.35 + sin(uTime * 23.0 + position.z * 2.0) * 0.25;
    p.yz *= 1.0 + wobble * uv.y * 0.55;
    p.x *= 0.82 + uPower * 0.75 + wobble * 0.1;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const flameFragment = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uCore, uEdge;
  void main() {
    float along = vUv.y;
    float pulse = 0.86 + 0.14 * sin(uTime * 55.0 - along * 24.0);
    float alpha = pow(1.0 - along, 1.35) * pulse;
    vec3 color = mix(uCore, uEdge, smoothstep(0.02, 0.75, along));
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

const trailVertex = `
  attribute float aAlpha, aSize, aHeat;
  uniform float uDpr;
  varying float vAlpha, vHeat;
  void main() {
    vAlpha = aAlpha;
    vHeat = aHeat;
    gl_PointSize = aSize * uDpr;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const trailFragment = `
  precision highp float;
  varying float vAlpha, vHeat;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float soft = pow(max(0.0, 1.0 - d), 1.7);
    vec3 color = mix(vec3(0.42, 0.25, 1.0), vec3(0.16, 0.6, 1.0), smoothstep(0.1, 0.6, vHeat));
    color = mix(color, vec3(0.92, 0.98, 1.0), smoothstep(0.65, 1.0, vHeat));
    gl_FragColor = vec4(color, soft * vAlpha);
    #include <colorspace_fragment>
  }
`;

function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.25, "rgba(130,214,255,.75)");
  gradient.addColorStop(1, "rgba(70,110,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/** Sección del fuselaje: se tornea alrededor del eje y luego se acuesta sobre +X (rumbo). */
function lathe(profile: [number, number][], segments = 40) {
  const geometry = new THREE.LatheGeometry(profile.map(([radius, along]) => new THREE.Vector2(radius, along)), segments);
  geometry.rotateZ(-Math.PI / 2);
  return geometry;
}

function RocketModel({ flame }: { flame: RefObject<THREE.ShaderMaterial | null> }) {
  const parts = useMemo(() => {
    const hull = lathe([[4.2, -14], [6, -10], [7.2, -3], [7.3, 3], [6.6, 9], [5.7, 12]]);
    const nose = lathe([[5.75, 12], [4.7, 15.5], [3.1, 19], [1.5, 21.8], [0.01, 23]]);
    const nozzle = lathe([[4.6, -18], [3.2, -16], [3, -14], [4.2, -13.6]], 28);

    const shape = new THREE.Shape();
    shape.moveTo(-2, 5.8);
    shape.quadraticCurveTo(-8, 9, -15.5, 15);
    shape.lineTo(-17.5, 13.4);
    shape.quadraticCurveTo(-14.5, 9, -13, 4.6);
    shape.closePath();
    const fin = new THREE.ExtrudeGeometry(shape, { depth: 1.1, bevelEnabled: true, bevelSize: 0.45, bevelThickness: 0.4, bevelSegments: 2 });
    fin.translate(0, 0, -0.55);

    const cone = (radius: number, height: number) => {
      const geometry = new THREE.ConeGeometry(radius, height, 24, 12, true);
      geometry.translate(0, height / 2, 0);
      geometry.rotateZ(Math.PI / 2);
      return geometry;
    };

    return { hull, nose, nozzle, fin, plumeOuter: cone(4.6, 24), plumeInner: cone(2.6, 14), glow: glowTexture() };
  }, []);

  useEffect(() => () => {
    Object.values(parts).forEach(part => part.dispose());
  }, [parts]);

  const flameUniforms = useMemo(() => ({
    outer: { uTime: { value: 0 }, uPower: { value: 0 }, uCore: { value: new THREE.Color("#8fe6ff") }, uEdge: { value: new THREE.Color("#6a3dff") } },
    inner: { uTime: { value: 0 }, uPower: { value: 0 }, uCore: { value: new THREE.Color("#ffffff") }, uEdge: { value: new THREE.Color("#35a8ff") } },
  }), []);
  const inner = useRef<THREE.ShaderMaterial>(null);

  useFrame(() => {
    const source = flame.current;
    if (source && inner.current) {
      inner.current.uniforms.uTime.value = source.uniforms.uTime.value;
      inner.current.uniforms.uPower.value = source.uniforms.uPower.value;
    }
  });

  return (
    <>
      <mesh geometry={parts.hull}>
        <meshStandardMaterial color="#eef5ff" metalness={0.42} roughness={0.26} emissive="#1b2c4a" emissiveIntensity={0.55} />
      </mesh>
      <mesh geometry={parts.nose}>
        <meshStandardMaterial color="#2f8cff" metalness={0.6} roughness={0.22} emissive="#0b3a8c" emissiveIntensity={0.7} />
      </mesh>
      <mesh geometry={parts.nozzle}>
        <meshStandardMaterial color="#5d7597" metalness={0.85} roughness={0.34} side={THREE.DoubleSide} />
      </mesh>
      {[12, -9.6].map((along, index) => (
        <mesh key={along} position={[along, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[index ? 6.15 : 5.75, 0.55, 10, 40]} />
          <meshStandardMaterial color="#8fdcff" emissive="#2aa8ff" emissiveIntensity={1.4} metalness={0.3} roughness={0.3} />
        </mesh>
      ))}
      {[0, 1, 2].map(index => (
        <group key={index} rotation={[(index / 3) * Math.PI * 2, 0, 0]}>
          <mesh geometry={parts.fin}>
            <meshStandardMaterial color="#3d6dff" metalness={0.5} roughness={0.3} emissive="#1a2f9a" emissiveIntensity={0.65} />
          </mesh>
        </group>
      ))}
      {/* Ventanillas a ambos lados: siempre hay una visible mientras el cohete alabea. */}
      {[1, -1].map(side => (
        <group key={side} position={[3.4, 0, side * 7]}>
          <mesh>
            <torusGeometry args={[2.9, 0.75, 12, 32]} />
            <meshStandardMaterial color="#b9d3f2" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh scale={[1, 1, 0.45]}>
            <sphereGeometry args={[2.6, 24, 16]} />
            <meshStandardMaterial color="#0d3b78" emissive="#38c6ff" emissiveIntensity={0.85} metalness={0.2} roughness={0.08} />
          </mesh>
        </group>
      ))}

      <group position={[-TAIL, 0, 0]}>
        <mesh geometry={parts.plumeOuter}>
          <shaderMaterial ref={flame} vertexShader={flameVertex} fragmentShader={flameFragment} uniforms={flameUniforms.outer} transparent depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
        </mesh>
        <mesh geometry={parts.plumeInner}>
          <shaderMaterial ref={inner} vertexShader={flameVertex} fragmentShader={flameFragment} uniforms={flameUniforms.inner} transparent depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
        </mesh>
        <sprite position={[-3, 0, 0]} scale={[24, 24, 1]}>
          <spriteMaterial map={parts.glow} transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      </group>
    </>
  );
}

type Particle = { x: number; y: number; vx: number; vy: number; life: number; age: number; size: number };

function RocketScene({ state }: { state: RefObject<ShipState> }) {
  const heading = useRef<THREE.Group>(null);
  const attitude = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const points = useRef<THREE.Points>(null);
  const flame = useRef<THREE.ShaderMaterial>(null);
  const dpr = useThree(three => three.viewport.dpr);

  const memory = useRef({ angle: 0, roll: 0, bank: 0, emit: 0, cursor: 0, x: 0, y: 0, started: false });
  const particles = useMemo<Particle[]>(() => Array.from({ length: PARTICLES }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 1, age: 2, size: 0 })), []);
  const buffers = useMemo(() => ({
    position: new Float32Array(PARTICLES * 3),
    alpha: new Float32Array(PARTICLES),
    size: new Float32Array(PARTICLES),
    heat: new Float32Array(PARTICLES),
  }), []);
  const trailUniforms = useMemo(() => ({ uDpr: { value: 1 } }), []);

  useFrame(({ clock }, delta) => {
    const ship = state.current;
    const group = heading.current;
    const cloud = points.current;
    if (!ship || !group || !attitude.current || !spin.current || !cloud) return;
    const dt = Math.min(delta, 0.05);
    const time = clock.elapsedTime;
    const m = memory.current;

    const target = -THREE.MathUtils.degToRad(ship.angle);
    if (!m.started) { m.angle = target; m.x = ship.x; m.y = ship.y; m.started = true; }
    // Giro por el camino corto, suavizado para que las curvas se sientan con inercia.
    const turn = Math.atan2(Math.sin(target - m.angle), Math.cos(target - m.angle));
    const step = turn * (1 - Math.exp(-dt * 14));
    m.angle += step;
    m.bank = THREE.MathUtils.damp(m.bank, THREE.MathUtils.clamp((step / Math.max(dt, 0.001)) * 0.34, -1.3, 1.3), 5, dt);
    m.roll += dt * (0.7 + ship.thrust * 6.5);

    const scale = ship.scale * MODEL_SCALE;
    group.rotation.z = m.angle;
    group.scale.setScalar(scale);
    attitude.current.rotation.y = -ship.depth * 0.42 + Math.sin(time * 1.3) * 0.08;
    spin.current.rotation.x = m.roll + m.bank;

    if (flame.current) {
      flame.current.uniforms.uTime.value = time;
      flame.current.uniforms.uPower.value = THREE.MathUtils.damp(flame.current.uniforms.uPower.value, ship.thrust, 8, dt);
    }

    // Estela: se emite en coordenadas del documento, interpolando para no dejar huecos.
    const dirX = Math.cos(m.angle);
    const dirY = -Math.sin(m.angle);
    const reach = (TAIL + 6) * scale;
    const travelled = Math.hypot(ship.x - m.x, ship.y - m.y);
    m.emit += dt * (70 + ship.thrust * 150) + Math.min(travelled, 160) * 0.22;
    const births = Math.floor(m.emit);
    m.emit -= births;
    for (let i = 0; i < births; i++) {
      const p = particles[m.cursor];
      m.cursor = (m.cursor + 1) % PARTICLES;
      const t = travelled > 260 ? 1 : (i + 1) / births;
      const jitter = (Math.random() - 0.5) * 5 * ship.scale;
      p.x = m.x + (ship.x - m.x) * t - dirX * reach - dirY * jitter;
      p.y = m.y + (ship.y - m.y) * t - dirY * reach + dirX * jitter;
      const speed = 26 + Math.random() * 60 + ship.thrust * 110;
      const spread = (Math.random() - 0.5) * 34;
      p.vx = -dirX * speed - dirY * spread;
      p.vy = -dirY * speed + dirX * spread;
      p.life = 0.45 + Math.random() * 0.75;
      p.age = 0;
      p.size = (5 + Math.random() * 12) * ship.scale;
    }
    m.x = ship.x;
    m.y = ship.y;

    particles.forEach((p, i) => {
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) { buffers.alpha[i] = 0; return; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const dx = p.x - ship.x;
      const dy = p.y - ship.y;
      buffers.position[i * 3] = dx;
      buffers.position[i * 3 + 1] = -dy;
      buffers.position[i * 3 + 2] = -40;
      const edge = 1 - THREE.MathUtils.smoothstep(Math.hypot(dx, dy), ROCKET_BOX * 0.34, ROCKET_BOX * 0.48);
      buffers.alpha[i] = (1 - k) ** 1.5 * 0.85 * edge;
      buffers.size[i] = p.size * (0.55 + k * 1.15);
      buffers.heat[i] = 1 - k;
    });

    const attributes = cloud.geometry.attributes;
    attributes.position.needsUpdate = true;
    attributes.aAlpha.needsUpdate = true;
    attributes.aSize.needsUpdate = true;
    attributes.aHeat.needsUpdate = true;
    (cloud.material as THREE.ShaderMaterial).uniforms.uDpr.value = dpr;
  });

  return (
    <>
      <ambientLight intensity={0.85} color="#a9c4ff" />
      <directionalLight position={[-72, 44, 53]} intensity={2.6} color="#ffffff" />
      <directionalLight position={[60, -40, 30]} intensity={1.5} color="#5b7cff" />
      <directionalLight position={[10, 30, -40]} intensity={1.8} color="#b06cff" />
      <points ref={points} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[buffers.position, 3]} />
          <bufferAttribute attach="attributes-aAlpha" args={[buffers.alpha, 1]} />
          <bufferAttribute attach="attributes-aSize" args={[buffers.size, 1]} />
          <bufferAttribute attach="attributes-aHeat" args={[buffers.heat, 1]} />
        </bufferGeometry>
        <shaderMaterial vertexShader={trailVertex} fragmentShader={trailFragment} uniforms={trailUniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <group ref={heading}>
        <group ref={attitude}>
          <group ref={spin}>
            <RocketModel flame={flame} />
          </group>
        </group>
      </group>
    </>
  );
}

export default function Rocket3D({ state, running }: { state: RefObject<ShipState>; running: boolean }) {
  return (
    <Canvas
      orthographic
      frameloop={running ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 500], zoom: 1, near: 1, far: 1200 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      resize={{ scroll: false, offsetSize: true }}
      style={{ pointerEvents: "none" }}
    >
      <RocketScene state={state} />
    </Canvas>
  );
}
