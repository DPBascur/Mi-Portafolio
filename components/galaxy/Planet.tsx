"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, BackSide, Color, DoubleSide, MathUtils, Vector3, type Group, type Mesh, type ShaderMaterial } from "three";

const worlds = {
  projects: {
    dark: "#0f2447",
    mid: "#235c9c",
    bright: "#a7dbff",
    accent: "#5b7cff",
    air: "#6bc4ff",
    twilight: "#4a52d9",
    kind: 0,
  },
  profile: {
    dark: "#261b2e",
    mid: "#6c4854",
    bright: "#e3bf9f",
    accent: "#b87668",
    air: "#c799ff",
    twilight: "#ff9b73",
    kind: 1,
  },
  skills: {
    dark: "#13333c",
    mid: "#2c6d73",
    bright: "#d9e4c5",
    accent: "#5bb5a2",
    air: "#7cebd0",
    twilight: "#4888d4",
    kind: 2,
  },
};

export type World = keyof typeof worlds;

const sun = new Vector3(-0.72, 0.44, 0.53).normalize();
const ringAxis = new Vector3(0.18, 0.91, 0.37).normalize();
const ringOrientation = new Vector3(0, 0, 1);

const vertex = `
  varying vec3 surface, normalView, positionView, positionWorld;
  void main() {
    surface = position;
    normalView = normalMatrix * normal;
    positionWorld = (modelMatrix * vec4(position, 1.)).xyz;
    vec4 view = modelViewMatrix * vec4(position, 1.);
    positionView = view.xyz;
    gl_Position = projectionMatrix * view;
  }
`;

/**
 * Shader procedural multi-octava para los tres planetas:
 * - kind 0 (Proyectos): Gigante gaseoso zafiro con bandas turbulentas, tormenta anticiclónica y auroras polares.
 * - kind 1 (Sobre mí): Mundo rocoso esculpido con cráteres con mapa de normales, cordilleras, crepúsculo cálido y luces tenues en el lado nocturno.
 * - kind 2 (Tecnologías): Gigante anillado esmeralda-dorado con bandas finas, vórtice polar y sombra proyectada de los anillos.
 */
const surfaceShader = `
  precision highp float;
  varying vec3 surface, normalView, positionView, positionWorld;
  uniform vec3 dark, mid, bright, accent, air, twilight, sun, ringAxis;
  uniform float kind, uTime;

  float hash(vec3 p) {
    p = fract(p * .3183099 + vec3(.13, .37, .71));
    p *= 17.;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }

  float fbm(vec3 p) {
    float v = 0.;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.07 + vec3(1.7, 9.2, 4.3);
      a *= 0.5;
    }
    return v;
  }

  float crater(vec3 p, vec3 center, float size) {
    float d = length(p - normalize(center)) / size;
    float floorDepth = -0.72 * (1. - smoothstep(.0, .82, d));
    float rim = 0.42 * (smoothstep(.62, .88, d) - smoothstep(.93, 1.32, d));
    return floorDepth + rim;
  }

  void main() {
    vec3 p = normalize(surface);
    vec3 n = normalize(normalView);
    vec3 viewDir = normalize(-positionView);
    vec3 albedo;
    vec3 emissive = vec3(0.);
    float specular = 0.;
    float ringShadow = 1.;

    if (kind == 1.) {
      // Exoplaneta rocoso con relieve real, cráteres, mares oscuros y sutiles luces nocturnas
      float continents = fbm(p * 3.1);
      float ridges = 1.0 - abs(fbm(p * 7.8) * 2.0 - 1.0);
      float detail = fbm(p * 22.0);
      float basins = crater(p, vec3(-.53, .36, .68), .25)
                   + crater(p, vec3(.16, -.36, .92), .17)
                   + crater(p, vec3(.58, .54, .55), .14)
                   + crater(p, vec3(-.62, -.22, -.72), .20)
                   + crater(p, vec3(.32, .28, -.86), .22)
                   + crater(p, vec3(-.14, .76, .48), .15)
                   + crater(p, vec3(.78, -.18, -.42), .16);

      float relief = (detail - .5) * .022 + ridges * .018 + basins * .062;
      vec3 tx = cross(dFdy(positionView), n);
      vec3 ty = cross(n, dFdx(positionView));
      float area = dot(dFdx(positionView), tx);
      n = normalize(n - (tx * dFdx(relief) + ty * dFdy(relief)) / max(abs(area), .000001));

      float heightMask = smoothstep(.26, .78, continents * .62 + ridges * .24 + detail * .14 + basins * .22);
      albedo = mix(dark, mid, smoothstep(.18, .62, heightMask));
      albedo = mix(albedo, bright, smoothstep(.52, .92, heightMask));
      albedo = mix(albedo, accent, .32 * smoothstep(.42, .82, ridges));
      // Casquetes helados sutiles cerca de los polos
      float frost = smoothstep(.78, .96, abs(p.y) + (detail - .5) * .12);
      albedo = mix(albedo, vec3(.92, .90, .96), frost * .52);

      // Destellos muy tenues de red orbital/ciudad en el lado nocturno
      float nightMask = smoothstep(.06, -.28, dot(normalize(normalView), sun));
      float cluster = smoothstep(.62, .84, noise(p * 11.5)) * smoothstep(.72, .95, noise(p * 42.0));
      float midLat = 1.0 - smoothstep(.45, .82, abs(p.y));
      emissive = vec3(1.0, .82, .58) * cluster * nightMask * midLat * .72;
    } else {
      // Gigantes gaseosos con domain warping y vórtices atmosféricos
      float drift = uTime * (kind == 0. ? .035 : .022);
      vec3 flow = p * vec3(4.2, kind == 0. ? 15.5 : 18.5, 4.2);
      float warpA = fbm(flow * .65 + vec3(drift, 0., -drift));
      float warpB = fbm(flow * 1.45 + vec3(warpA * 2.1, -warpA * 1.4, drift * .6));
      float wisps = fbm(flow * 3.2 + vec3(warpB * 1.6));

      // Gran tormenta anticiclónica
      vec3 stormCenter = kind == 0. ? normalize(vec3(-.38, -.16, .91)) : normalize(vec3(.32, .22, .92));
      vec3 storm = p - stormCenter;
      float stormDist = length(storm * vec3(1.18, 2.45, 1.0));
      float vortex = 1. - smoothstep(.05, .36, stormDist);
      float swirl = vortex * sin(stormDist * 28. - atan(storm.y, storm.x) * 2.5 - uTime * .35) * .032;

      float lat = p.y + (warpB - .5) * (kind == 0. ? .085 : .042) + swirl;
      float bands = sin(lat * (kind == 0. ? 17.0 : 23.0) + warpA * 3.8) * .5 + .5;
      float fineBands = noise(vec3(lat * 16.0, 2.7, kind + .4));
      float cloudMix = smoothstep(.12, .88, bands * .55 + fineBands * .28 + wisps * .17);

      albedo = mix(dark, mid, smoothstep(.1, .58, cloudMix));
      albedo = mix(albedo, bright, smoothstep(.52, .94, cloudMix));
      albedo = mix(albedo, accent, vortex * .46 + smoothstep(.62, .95, warpB) * .28);

      // Brillo sutil en nubes altas iluminadas
      vec3 halfVec = normalize(sun + viewDir);
      specular = pow(max(0., dot(n, halfVec)), 28.0) * smoothstep(.55, .92, cloudMix) * .18;

      if (kind == 0.) {
        // Auroras polares azul-cian en el gigante de Proyectos
        float polar = smoothstep(.76, .91, abs(p.y)) * (1. - smoothstep(.91, .99, abs(p.y)));
        float curtain = smoothstep(.45, .85, noise(vec3(atan(p.z, p.x) * 5.0 + uTime * .4, p.y * 8.0, 1.3)));
        emissive = vec3(.34, .82, 1.0) * polar * curtain * .58;
      }

      if (kind == 2.) {
        // Sombra física de los anillos proyectada sobre el planeta de Tecnologías
        float distPlane = -dot(positionWorld, ringAxis) / dot(sun, ringAxis);
        float rRing = length(positionWorld + sun * distPlane);
        if (distPlane > 0.) {
          float mainRing = smoothstep(1.22, 1.28, rRing) * (1. - smoothstep(1.86, 1.93, rRing));
          float cassini = 1. - .82 * (smoothstep(1.56, 1.58, rRing) - smoothstep(1.62, 1.64, rRing));
          ringShadow -= .62 * mainRing * cassini;
        }
      }
    }

    // Iluminación solar, banda de crepúsculo en el terminador y dispersión Rayleigh en el borde
    float incidence = dot(n, sun);
    float rawIncidence = dot(normalize(normalView), sun);
    float day = smoothstep(-.12, .24, incidence);
    float terminator = exp(-pow((rawIncidence - .02) * 5.5, 2.0));
    float light = .026 + max(0., incidence) * .96 * ringShadow + day * .075;

    float fresnel = pow(1. - clamp(dot(normalize(normalView), viewDir), 0., 1.), 3.1);
    vec3 color = albedo * light * (1. - fresnel * .28);
    // Banda cálida/violeta sutil en la línea entre el día y la noche
    color += twilight * terminator * (.11 + fresnel * .24) * ringShadow;
    // Dispersión atmosférica en el borde iluminado
    color += air * fresnel * (.09 + day * .48) * (kind == 1. ? .48 : 1.0);
    // Especular sutil en nubes altas + emisivo (auroras / luces nocturnas)
    color += vec3(.86, .95, 1.0) * specular * ringShadow * day + emissive;

    gl_FragColor = vec4(color, 1.);
    #include <colorspace_fragment>
  }
`;

const atmosphereShader = `
  precision highp float;
  varying vec3 normalView, positionView;
  uniform vec3 air, sun;
  uniform float intensity, softHalo;
  void main() {
    vec3 n = normalize(normalView);
    vec3 v = normalize(-positionView);
    float ndv = clamp(abs(dot(n, v)), 0., 1.);
    // Capa interior: borde nítido de dispersión Rayleigh; halo exterior: cae suavemente a 0 hacia afuera
    float rim = mix(pow(1. - ndv, 3.8) * smoothstep(0.0, 0.22, ndv), pow(ndv, 3.2), softHalo);
    float daylight = smoothstep(-.42, .52, dot(n, sun));
    float alpha = rim * (.04 + daylight * .44) * intensity;
    gl_FragColor = vec4(air, alpha);
    #include <colorspace_fragment>
  }
`;

const ringsShader = `
  precision highp float;
  varying vec3 surface, positionWorld;
  uniform vec3 sun;
  uniform float uTime;
  void main() {
    float r = length(surface.xy);
    float inner = smoothstep(1.20, 1.29, r);
    float outer = 1. - smoothstep(1.84, 1.94, r);
    // División de Cassini y brecha fina de Encke
    float cassini = 1. - .92 * (smoothstep(1.56, 1.575, r) - smoothstep(1.615, 1.63, r));
    float encke = 1. - .68 * (smoothstep(1.75, 1.758, r) - smoothstep(1.772, 1.78, r));

    // Micro-anillos detallados con brillo suave de cristales de hielo
    float ringlets = .66
      + .14 * sin(r * 210.0)
      + .11 * sin(r * 96.0 + .8)
      + .09 * cos(r * 380.0 - uTime * .35);

    // Sombra cilíndrica del planeta eclipsando la parte trasera del anillo
    float towardSun = max(0., -dot(positionWorld, sun));
    float clearance = length(positionWorld + sun * towardSun);
    float shadow = .08 + .92 * smoothstep(.965, 1.035, clearance);

    // Paleta iridiscente hielo-cian / champán-dorado
    vec3 innerCol = vec3(.34, .62, .68);
    vec3 midCol = vec3(.86, .84, .68);
    vec3 outerCol = vec3(.58, .82, .88);
    vec3 ice = mix(innerCol, midCol, smoothstep(1.24, 1.54, r));
    ice = mix(ice, outerCol, smoothstep(1.60, 1.88, r));

    float alpha = inner * outer * cassini * encke * clamp(ringlets, .2, 1.0) * .88;
    gl_FragColor = vec4(ice * shadow * 1.08, alpha);
    #include <colorspace_fragment>
  }
`;

const moonShader = `
  precision highp float;
  varying vec3 surface, normalView, positionView;
  uniform vec3 dark, bright, sun;

  float hash(vec3 p) {
    p = fract(p * .3183099 + vec3(.13, .37, .71));
    p *= 17.;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }

  void main() {
    vec3 p = normalize(surface);
    vec3 n = normalize(normalView);
    float rock = noise(p * 6.5) * .65 + noise(p * 18.0) * .35;
    vec3 albedo = mix(dark, bright, smoothstep(.2, .82, rock));
    float inc = dot(n, sun);
    float light = .04 + max(0., inc) * .96;
    float rim = pow(1. - clamp(dot(n, normalize(-positionView)), 0., 1.), 3.0);
    vec3 col = albedo * light + bright * rim * (.08 + max(0., inc) * .22);
    gl_FragColor = vec4(col, 1.);
    #include <colorspace_fragment>
  }
`;

function Globe({ world, animate }: { world: World; animate: boolean }) {
  const rig = useRef<Group>(null);
  const globe = useRef<Group>(null);
  const moon = useRef<Mesh>(null);
  const surfaceMat = useRef<ShaderMaterial>(null);
  const ringsMat = useRef<ShaderMaterial>(null);
  const moonAngle = useRef(world === "projects" ? 0.55 : 2.1);
  const elapsed = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const invalidate = useThree(state => state.invalidate);

  useEffect(() => {
    if (!animate) return;
    const handlePointer = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", handlePointer, { passive: true });
    invalidate();
    return () => {
      window.removeEventListener("pointermove", handlePointer);
    };
  }, [animate, invalidate]);

  useFrame((_, delta) => {
    if (!animate || !globe.current) return;
    const dt = Math.min(delta, 0.033);
    elapsed.current += dt;
    globe.current.rotation.y += dt * (world === "projects" ? 0.2 : 0.14);

    if (surfaceMat.current) surfaceMat.current.uniforms.uTime.value = elapsed.current;
    if (ringsMat.current) ringsMat.current.uniforms.uTime.value = elapsed.current;

    if (rig.current) {
      rig.current.rotation.y = MathUtils.damp(rig.current.rotation.y, pointer.current.x * 0.24, 3.6, dt);
      rig.current.rotation.x = MathUtils.damp(rig.current.rotation.x, pointer.current.y * 0.16, 3.6, dt);
    }
    if (moon.current) {
      moonAngle.current += dt * (world === "projects" ? 0.5 : 0.38);
      const t = moonAngle.current;
      const radius = world === "projects" ? 1.54 : 1.46;
      moon.current.position.set(
        Math.cos(t) * radius,
        Math.sin(t) * 0.34,
        Math.sin(t) * radius,
      );
      moon.current.rotation.y = t * 0.7;
    }
    invalidate();
  });

  const materials = useMemo(() => {
    const theme = worlds[world];
    const air = new Color(theme.air);
    return {
      surface: {
        dark: { value: new Color(theme.dark) },
        mid: { value: new Color(theme.mid) },
        bright: { value: new Color(theme.bright) },
        accent: { value: new Color(theme.accent) },
        air: { value: air },
        twilight: { value: new Color(theme.twilight) },
        kind: { value: theme.kind },
        sun: { value: sun },
        ringAxis: { value: ringAxis },
        uTime: { value: 0 },
      },
      atmosphereInner: { air: { value: air }, sun: { value: sun }, intensity: { value: world === "profile" ? 0.55 : 0.95 }, softHalo: { value: 0 } },
      atmosphereOuter: { air: { value: air }, sun: { value: sun }, intensity: { value: world === "profile" ? 0.36 : 0.58 }, softHalo: { value: 1 } },
      rings: { sun: { value: sun }, uTime: { value: 0 } },
      moon: {
        dark: { value: new Color(world === "projects" ? "#263c5e" : "#443647") },
        bright: { value: new Color(world === "projects" ? "#cde6ff" : "#ebd0bd") },
        sun: { value: sun },
      },
    };
  }, [world]);

  return (
    <group ref={rig}>
      <group rotation={world === "skills" ? [0, 0, -0.2] : [0.09, 0, -0.23]}>
        <group ref={globe} rotation-y={0.88}>
          <mesh>
            <sphereGeometry args={[1, 88, 56]} />
            <shaderMaterial ref={surfaceMat} vertexShader={vertex} fragmentShader={surfaceShader} uniforms={materials.surface} />
          </mesh>
        </group>
      </group>

      {/* Atmósfera interior nítida */}
      <mesh>
        <sphereGeometry args={[world === "skills" ? 1.032 : world === "profile" ? 1.028 : 1.05, 64, 42]} />
        <shaderMaterial
          vertexShader={vertex}
          fragmentShader={atmosphereShader}
          uniforms={materials.atmosphereInner}
          side={BackSide}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>

      {/* Halo atmosférico suave exterior */}
      <mesh>
        <sphereGeometry args={[world === "skills" ? 1.15 : world === "profile" ? 1.12 : 1.18, 48, 32]} />
        <shaderMaterial
          vertexShader={vertex}
          fragmentShader={atmosphereShader}
          uniforms={materials.atmosphereOuter}
          side={BackSide}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>

      {/* Anillos iridiscentes multi-banda para Tecnologías */}
      {world === "skills" && (
        <mesh onUpdate={mesh => mesh.quaternion.setFromUnitVectors(ringOrientation, ringAxis)}>
          <ringGeometry args={[1.2, 1.94, 144]} />
          <shaderMaterial
            ref={ringsMat}
            vertexShader={vertex}
            fragmentShader={ringsShader}
            uniforms={materials.rings}
            side={DoubleSide}
            transparent
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Órbita y luna rocosa 3D con shader propio iluminado por el mismo sol */}
      {world !== "skills" && (
        <>
          <mesh rotation={[Math.PI / 2 - 0.22, 0.14, 0]}>
            <torusGeometry args={[world === "projects" ? 1.54 : 1.46, 0.0045, 8, 112]} />
            <meshBasicMaterial color={world === "projects" ? "#7ac4ff" : "#d8b4ff"} transparent opacity={0.22} />
          </mesh>
          <mesh ref={moon} position={[1.5, 0, 0]}>
            <sphereGeometry args={[world === "projects" ? 0.125 : 0.1, 32, 24]} />
            <shaderMaterial vertexShader={vertex} fragmentShader={moonShader} uniforms={materials.moon} />
          </mesh>
        </>
      )}
    </group>
  );
}

export default function Planet({ world, animate }: { world: World; animate: boolean }) {
  return (
    <Canvas frameloop="demand" dpr={[1, 1.75]} camera={{ position: [0, 0, 6.05], fov: 35 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}>
      <Globe world={world} animate={animate} />
    </Canvas>
  );
}
