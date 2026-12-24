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
 * Shader volumétrico de agujero negro estilo Gargantúa con lente gravitacional:
 * - Horizonte de eventos negro puro con anillo de fotones nítido.
 * - Disco de acreción turbulento giratorio inclinado en 3D con efecto Doppler.
 * - Arco gravitacional superior e inferior que curva la luz del disco trasero.
 * - Paleta azul eléctrico / cian / violeta integrada con la estética DPBascur.
 */
const fragmentShader = `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uTilt;
  uniform vec2 uResolution;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.05;
      a *= 0.5;
    }
    return v;
  }

  vec3 plasmaPalette(float t, float heat) {
    vec3 deepViolet = vec3(0.18, 0.14, 0.56);
    vec3 electricBlue = vec3(0.18, 0.54, 0.98);
    vec3 brightCyan = vec3(0.58, 0.88, 1.0);
    vec3 hotWhite = vec3(0.95, 0.98, 1.0);
    vec3 col = mix(deepViolet, electricBlue, smoothstep(0.0, 0.45, t));
    col = mix(col, brightCyan, smoothstep(0.38, 0.78, t));
    col = mix(col, hotWhite, smoothstep(0.72, 1.0, t) * heat);
    return col;
  }

  void main() {
    vec2 uv = vUv * 2.0 - 1.0;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = vec2(uv.x * aspect, uv.y);

    // Ligera inclinación elegante + respuesta al puntero
    float tiltAngle = -0.21 + uTilt.x * 0.08;
    float ca = cos(tiltAngle), sa = sin(tiltAngle);
    p = mat2(ca, -sa, sa, ca) * p;
    p.y -= uTilt.y * 0.04;

    float r = length(p);
    float angle = atan(p.y, p.x);

    // Radio del horizonte de eventos
    float horizon = 0.31;

    // 1. Arco de lente gravitacional (curvatura de la parte trasera del disco arriba y abajo del horizonte)
    float lensRadius = horizon + 0.025;
    float lensDist = abs(r - lensRadius);
    float lensArcMask = smoothstep(0.18, 0.0, lensDist) * smoothstep(0.02, 0.25, abs(p.y));
    float lensNoise = fbm(vec2(angle * 3.5 + uTime * 0.55, r * 14.0 - uTime * 0.35));
    float lensGlow = exp(-lensDist * 17.0) * (0.55 + 0.65 * lensNoise) * (0.35 + 0.65 * smoothstep(0.0, 0.25, abs(p.y)));
    // Arco superior ligeramente más intenso por perspectiva del disco
    lensGlow *= mix(0.72, 1.15, smoothstep(-0.2, 0.28, p.y));

    // 2. Disco de acreción 3D inclinado (elipse horizontal)
    float squash = 3.55 + uTilt.y * 0.35;
    vec2 dp = vec2(p.x, p.y * squash);
    float dr = length(dp);
    float dAngle = atan(dp.y, dp.x);

    // Turbulencia espiral rotando hacia adentro
    float spiral = dAngle + 4.2 / (dr + 0.18) - uTime * 0.95;
    float bands = fbm(vec2(dr * 9.5 - uTime * 0.4, spiral * 1.4));
    float filaments = 0.55 + 0.45 * sin(dr * 46.0 - uTime * 1.8 + bands * 5.0);
    float ringProfile = smoothstep(horizon * 0.96, horizon + 0.08, dr) * (1.0 - smoothstep(0.55, 1.28, dr));
    // Efecto Doppler relativista: el lado izquierdo que se acerca brilla más
    float doppler = 0.72 + 0.48 * smoothstep(-0.7, 0.65, -p.x / max(dr, 0.01));
    float diskIntensity = ringProfile * (0.45 + 0.85 * bands) * (0.65 + 0.35 * filaments) * doppler;

    // Separación parte trasera vs delantera del disco (delante cruza por p.y < 0.04)
    float isFrontDisk = smoothstep(0.05, -0.04, p.y);
    float behindShadow = smoothstep(horizon - 0.015, horizon + 0.035, r);
    float visibleDisk = diskIntensity * mix(behindShadow, 1.0, isFrontDisk);

    // 3. Anillo de fotones ultra nítido en el borde exacto del horizonte
    float photonRing = exp(-abs(r - horizon * 1.015) * 68.0) * (0.85 + 0.3 * sin(angle * 4.0 - uTime * 1.6));
    float outerHalo = exp(-max(0.0, r - horizon) * 3.8) * 0.24;

    // Composición de color
    vec3 color = vec3(0.0);
    // Halo cósmico exterior suave
    color += vec3(0.24, 0.36, 0.88) * outerHalo * (0.65 + 0.35 * lensNoise);
    // Luz curvada por lente gravitacional
    color += plasmaPalette(clamp(lensGlow * 0.95, 0.0, 1.0), 0.85) * lensGlow * 1.15;
    // Parte trasera del disco (detrás del agujero negro)
    color += plasmaPalette(clamp(visibleDisk * 0.88 + 0.12, 0.0, 1.0), 0.95) * visibleDisk * (1.0 - isFrontDisk) * 1.15;

    // Máscara del horizonte de eventos (negro absoluto en el centro)
    float holeMask = smoothstep(horizon - 0.012, horizon + 0.016, r);
    color *= holeMask;

    // Anillo de fotones bordeando el abismo
    color += vec3(0.84, 0.94, 1.0) * photonRing * 1.35;

    // Parte delantera del disco cruzando por delante de la sombra negra
    float frontDisk = diskIntensity * isFrontDisk * smoothstep(horizon * 0.72, horizon * 1.06, dr);
    vec3 frontColor = plasmaPalette(clamp(frontDisk * 1.05 + 0.15, 0.0, 1.0), 1.0) * frontDisk * 1.55;
    color += frontColor;

    // Desvanecimiento suave hacia los bordes del lienzo (cero cortes rectangulares)
    float edgeFade = 1.0 - smoothstep(0.68, 1.0, max(abs(uv.x), abs(uv.y)));
    float alpha = clamp(max(max(color.r, max(color.g, color.b)) * 1.35, (1.0 - holeMask) * 0.98) * edgeFade, 0.0, 1.0);
    color *= edgeFade;

    // Tone mapping suave para evitar saturación plana
    color = color / (1.0 + color * 0.45);
    gl_FragColor = vec4(color, alpha);
  }
`;

function BlackHoleMesh({ animate }: { animate: boolean }) {
  const materialRef = useRef<ShaderMaterial>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const smoothTilt = useRef({ x: 0, y: 0 });
  const elapsed = useRef(0);
  const { size, invalidate } = useThree();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uTilt: { value: new Vector2(0, 0) },
      uResolution: { value: new Vector2(size.width || 480, size.height || 315) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    uniforms.uResolution.value.set(size.width || 480, size.height || 315);
    invalidate();
  }, [size.width, size.height, uniforms, invalidate]);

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
    if (!animate || !materialRef.current) return;
    const dt = Math.min(delta, 0.033);
    elapsed.current += dt;
    smoothTilt.current.x = MathUtils.damp(smoothTilt.current.x, pointer.current.x, 3.5, dt);
    smoothTilt.current.y = MathUtils.damp(smoothTilt.current.y, pointer.current.y, 3.5, dt);
    materialRef.current.uniforms.uTime.value = elapsed.current;
    materialRef.current.uniforms.uTilt.value.set(smoothTilt.current.x, smoothTilt.current.y);
    invalidate();
  });

  return (
    <mesh>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

export default function BlackHole3D({ animate }: { animate: boolean }) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      style={{ pointerEvents: "none" }}
    >
      <BlackHoleMesh animate={animate} />
    </Canvas>
  );
}
