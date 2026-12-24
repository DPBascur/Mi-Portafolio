"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { MathUtils, Vector2, type ShaderMaterial } from "three";

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Agujero negro trazado rayo a rayo: cada píxel sigue la trayectoria curvada de un fotón
 * alrededor de una masa de radio de Schwarzschild 1. La lente gravitacional, el anillo de
 * fotones y el arco del disco trasero salen solos de la integración.
 */
const fragmentShader = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime, uAspect;
  uniform vec2 uTilt;

  const float DISK_IN = 2.3;
  const float DISK_OUT = 8.6;
  const float DISTANCE = 19.0;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.13, 0.37, 0.71));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }

  /** Color y opacidad del disco de acreción en el punto donde lo cruza el rayo. */
  vec4 disk(vec3 hit, vec3 direction) {
    float r = length(hit.xz);
    if (r < DISK_IN || r > DISK_OUT) return vec4(0.0);
    float angle = atan(hit.z, hit.x) + 2.4 * log(r) - uTime * 0.55;
    vec2 ring = vec2(cos(angle), sin(angle));
    float streaks = noise(vec3(ring * 1.7, r * 2.3)) * 0.65 + noise(vec3(ring * 4.5, r * 6.5)) * 0.35;
    float lanes = 0.62 + 0.38 * noise(vec3(r * 5.5, 3.1, 7.7));
    float density = smoothstep(DISK_IN, DISK_IN + 0.45, r) * (1.0 - smoothstep(DISK_OUT - 3.4, DISK_OUT, r));
    float heat = pow(DISK_IN / r, 1.5);

    vec3 color = mix(vec3(0.16, 0.07, 0.48), vec3(0.08, 0.38, 1.0), smoothstep(0.1, 0.42, heat));
    color = mix(color, vec3(0.45, 0.86, 1.0), smoothstep(0.42, 0.75, heat));
    color = mix(color, vec3(1.0, 0.96, 0.92), smoothstep(0.72, 1.0, heat));

    // Efecto Doppler: el lado que gira hacia la cámara se ve más intenso.
    vec3 tangent = normalize(vec3(-hit.z, 0.0, hit.x));
    float doppler = pow(1.0 / (1.0 - 0.5 * sqrt(1.2 / r) * dot(tangent, -direction)), 2.2);

    float brightness = density * lanes * (0.2 + 1.7 * streaks * streaks) * doppler * (0.35 + heat * 2.0);
    float alpha = clamp(density * (0.35 + streaks) * lanes, 0.0, 0.94);
    return vec4(color * brightness, alpha);
  }

  float stars(vec3 direction) {
    vec3 sky = direction * 90.0;
    float seed = hash(floor(sky));
    float point = 1.0 - smoothstep(0.05, 0.36, length(fract(sky) - 0.5));
    return step(0.972, seed) * point * (0.55 + 0.45 * sin(uTime * 2.0 + seed * 80.0));
  }

  void main() {
    vec2 screen = vUv * 2.0 - 1.0;
    vec2 p = vec2(screen.x * uAspect, screen.y);
    float roll = -0.17 + uTilt.x * 0.05;
    p = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * p;

    float elevation = 0.15 + uTilt.y * 0.08;
    float azimuth = uTilt.x * 0.3;
    vec3 origin = DISTANCE * vec3(sin(azimuth) * cos(elevation), sin(elevation), cos(azimuth) * cos(elevation));
    vec3 forward = normalize(-origin);
    vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(right, forward);
    // Media altura visible: en pantallas estrechas se aleja para que entre el disco.
    float halfHeight = max(6.3, 8.2 / uAspect);
    vec3 ray = normalize(forward * (DISTANCE / halfHeight) + right * p.x + up * p.y);

    vec3 color = vec3(0.0);
    float alpha = 0.0;
    float glow = 0.0;
    bool captured = false;
    vec3 velocity = ray;
    float impact = length(cross(origin, ray));

    // Los rayos que pasan lejos no necesitan integrarse.
    if (impact < 11.0) {
      vec3 momentum = cross(origin, ray);
      float h2 = dot(momentum, momentum);
      vec3 position = origin + ray * (DISTANCE - 12.0);
      for (int i = 0; i < 130; i++) {
        float r = length(position);
        if (r < 1.0) { captured = true; break; }
        if (r > 13.0 && dot(position, velocity) > 0.0) break;
        float size = clamp((r - 0.85) * 0.12, 0.045, 0.8);
        float r2 = r * r;
        velocity -= 1.5 * h2 * position / (r2 * r2 * r) * size;
        vec3 next = position + velocity * size;
        if (next.y * position.y < 0.0) {
          vec3 hit = mix(position, next, position.y / (position.y - next.y));
          vec4 layer = disk(hit, normalize(velocity));
          color += (1.0 - alpha) * layer.rgb * layer.a;
          alpha += (1.0 - alpha) * layer.a;
          if (alpha > 0.98) break;
        }
        glow += size / (r2 * r2);
        position = next;
      }
    }

    float fade = 1.0 - smoothstep(0.55, 1.0, length(screen * vec2(0.92, 1.0)));
    // Cerca del horizonte la lente comprime demasiado el cielo y se vería como ruido.
    float sky = captured ? 0.0 : stars(normalize(velocity)) * fade * smoothstep(4.0, 7.5, impact);
    color += (1.0 - alpha) * vec3(0.72, 0.86, 1.0) * sky;
    float halo = min(glow * 0.3, 0.55) * fade;
    if (!captured) color += vec3(0.22, 0.32, 0.95) * halo;

    float edge = 1.0 - smoothstep(0.84, 1.0, max(abs(screen.x), abs(screen.y)));
    color = 1.0 - exp(-color * 1.25);
    float opacity = captured ? 1.0 : clamp(max(max(color.r, color.g), color.b) * 1.2 + alpha * 0.5, 0.0, 1.0);
    // Salida premultiplicada: evita bordes grises al componer sobre la página.
    gl_FragColor = vec4(color * edge, opacity * edge);
  }
`;

function BlackHoleMesh({ animate }: { animate: boolean }) {
  const material = useRef<ShaderMaterial>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const tilt = useRef({ x: 0, y: 0 });
  const elapsed = useRef(0);
  const size = useThree(state => state.size);
  const invalidate = useThree(state => state.invalidate);

  const uniforms = useMemo(() => ({ uTime: { value: 4 }, uAspect: { value: 1.6 }, uTilt: { value: new Vector2(0, 0) } }), []);

  useEffect(() => {
    const target = material.current?.uniforms;
    if (target) target.uAspect.value = size.width / Math.max(1, size.height);
    invalidate();
  }, [size.width, size.height, invalidate]);

  useEffect(() => {
    if (!animate) return;
    const onPointer = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    invalidate();
    return () => window.removeEventListener("pointermove", onPointer);
  }, [animate, invalidate]);

  useFrame((_, delta) => {
    if (!animate || !material.current) return;
    const dt = Math.min(delta, 0.033);
    elapsed.current += dt;
    tilt.current.x = MathUtils.damp(tilt.current.x, pointer.current.x, 2.6, dt);
    tilt.current.y = MathUtils.damp(tilt.current.y, pointer.current.y, 2.6, dt);
    material.current.uniforms.uTime.value = elapsed.current + 4;
    material.current.uniforms.uTilt.value.set(tilt.current.x, tilt.current.y);
    invalidate();
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={material} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} transparent premultipliedAlpha depthWrite={false} />
    </mesh>
  );
}

export default function BlackHole3D({ animate }: { animate: boolean }) {
  return (
    <Canvas
      frameloop="demand"
      // El trazado es costoso y el resultado es difuso: no hace falta densidad retina.
      dpr={[0.75, 1]}
      gl={{ alpha: true, antialias: false, powerPreference: "high-performance" }}
      resize={{ scroll: false }}
      style={{ pointerEvents: "none" }}
    >
      <BlackHoleMesh animate={animate} />
    </Canvas>
  );
}
