"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BackSide, Color, DoubleSide, Vector3, type Group } from "three";

const worlds = {
  projects: { dark: "#243e62", bright: "#b6d7ec", accent: "#5c819e", air: "#79b6fa", kind: 0 },
  profile: { dark: "#48404e", bright: "#ccae96", accent: "#8b625e", air: "#a4a1cf", kind: 1 },
  skills: { dark: "#324750", bright: "#d2c9a6", accent: "#749691", air: "#9fdbc9", kind: 2 },
};

export type World = keyof typeof worlds;

const sun = new Vector3(-0.69, 0.47, 0.43).normalize();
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

const surfaceShader = `
  varying vec3 surface, normalView, positionView, positionWorld;
  uniform vec3 dark, bright, accent, air, sun, ringAxis;
  uniform float kind;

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

  float crater(vec3 p, vec3 center, float size) {
    float distanceFromCenter = length(p - normalize(center)) / size;
    float floorDepth = -0.7 * (1. - smoothstep(.0, .83, distanceFromCenter));
    float rim = 0.38 * (smoothstep(.63, .9, distanceFromCenter) - smoothstep(.94, 1.35, distanceFromCenter));
    return floorDepth + rim;
  }

  void main() {
    vec3 p = normalize(surface);
    vec3 n = normalize(normalView);
    vec3 albedo;
    float ringShadow = 1.;
    if (kind == 1.) {
      float plains = noise(p * 4.2);
      float stone = noise(p * 18.) * .65 + noise(p * 52.) * .35;
      float basins = crater(p, vec3(-.53,.36,.68), .24)
                   + crater(p, vec3(.14,-.38,.94), .16)
                   + crater(p, vec3(.59,.56,.53), .13)
                   + crater(p, vec3(-.6,-.2,-.74), .18)
                   + crater(p, vec3(.3,.3,-.86), .21);
      float relief = (stone - .5) * .015 + basins * .05;
      vec3 tx = cross(dFdy(positionView), n);
      vec3 ty = cross(n, dFdx(positionView));
      float area = dot(dFdx(positionView), tx);
      n = normalize(n - (tx * dFdx(relief) + ty * dFdy(relief)) / max(abs(area), .000001));
      albedo = mix(dark, bright, smoothstep(.22,.79, plains * .74 + stone * .26 + basins * .18));
      albedo = mix(albedo, accent, .36 * smoothstep(.24,.72, stone));
    } else {
      vec3 flow = p * vec3(5.8, 19., 5.8);
      float shear = noise(flow * .56);
      float turbulence = noise(flow + vec3(shear * 2.4));
      float strands = noise(flow * 3.1 + turbulence * 1.4);
      vec3 storm = p - normalize(vec3(-.37,-.19,.91));
      float stormDistance = length(storm * vec3(1.22,2.75,1.));
      float vortex = 1. - smoothstep(.07,.38,stormDistance);
      float latitude = p.y + (turbulence - .5) * (kind == 0. ? .065 : .019);
      latitude += vortex * sin(stormDistance * 32. - atan(storm.y, storm.x) * 2.) * .023;
      float belts = noise(vec3(latitude * 12., 3.15, kind + .27));
      float haze = smoothstep(.14,.83, belts * .72 + turbulence * .17 + strands * .11);
      albedo = mix(dark, bright, haze);
      albedo = mix(albedo, accent, vortex * .35 + smoothstep(.64,.96,turbulence) * .22);

      if (kind == 2.) {
        float distanceToPlane = -dot(positionWorld, ringAxis) / dot(sun, ringAxis);
        float radius = length(positionWorld + sun * distanceToPlane);
        if (distanceToPlane > 0.) {
          ringShadow -= .55 * smoothstep(1.22, 1.29, radius) * (1. - smoothstep(1.76, 1.82, radius));
        }
      }
    }

    float incidence = dot(n, sun);
    float day = smoothstep(-.08,.22,incidence);
    float light = .028 + max(0., incidence) * .94 * ringShadow + day * .085;
    float limb = pow(1. - clamp(dot(normalize(normalView), normalize(-positionView)), 0., 1.), 3.);
    vec3 color = albedo * light * (1. - limb * .36);
    color += air * limb * (.07 + day * .23) * (kind == 1. ? .18 : 1.);
    gl_FragColor = vec4(color,1.);
    #include <colorspace_fragment>
  }
`;

const atmosphereShader = `
  varying vec3 normalView, positionView;
  uniform vec3 air, sun;
  void main() {
    vec3 n = normalize(normalView);
    float edge = pow(1. - abs(dot(n, normalize(-positionView))), 4.);
    float daylight = smoothstep(-.38,.48,dot(n, sun));
    gl_FragColor = vec4(air, edge * (.035 + daylight * .3));
    #include <colorspace_fragment>
  }
`;

const ringsShader = `
  varying vec3 surface, positionWorld;
  uniform vec3 sun;
  void main() {
    float radius = length(surface.xy);
    float inner = smoothstep(1.19,1.28,radius);
    float outer = 1. - smoothstep(1.74,1.84,radius);
    float division = 1. - .9 * (smoothstep(1.54,1.555,radius) - smoothstep(1.58,1.59,radius));
    float fine = .76 + .1 * sin(radius * 248.) + .14 * sin(radius * 93.);
    float towardSun = max(0., -dot(positionWorld, sun));
    float clearance = length(positionWorld + sun * towardSun);
    float light = .12 + .88 * smoothstep(.96,1.04,clearance);
    vec3 ice = mix(vec3(.24,.29,.30), vec3(.68,.63,.48), smoothstep(1.23,1.5,radius));
    gl_FragColor = vec4(ice * light, inner * outer * division * fine * .83);
    #include <colorspace_fragment>
  }
`;

function Globe({ world, animate }: { world: World; animate: boolean }) {
  const globe = useRef<Group>(null);
  const moving = useRef(false);
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    if (!animate) return;

    moving.current = false;
    let resume: number | undefined;
    const handleScroll = () => {
      moving.current = true;
      window.clearTimeout(resume);
      resume = window.setTimeout(() => {
        moving.current = false;
        invalidate();
      }, 125);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    invalidate();
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.clearTimeout(resume);
    };
  }, [animate, invalidate]);

  useFrame((_, delta) => {
    if (!animate || moving.current || !globe.current) return;
    globe.current.rotation.y += Math.min(delta, 0.042) * (world === "projects" ? 0.21 : 0.16);
    invalidate();
  });
  const materials = useMemo(() => {
    const theme = worlds[world];
    const air = new Color(theme.air);
    return {
      surface: {
        dark: { value: new Color(theme.dark) }, bright: { value: new Color(theme.bright) },
        accent: { value: new Color(theme.accent) }, air: { value: air },
        kind: { value: theme.kind }, sun: { value: sun }, ringAxis: { value: ringAxis },
      },
      atmosphere: { air: { value: air }, sun: { value: sun } },
      rings: { sun: { value: sun } },
    };
  }, [world]);
  return (
    <>
      <group rotation={world === "skills" ? [0, 0, -0.2] : [0.09, 0, -0.23]}>
        <group ref={globe} rotation-y={0.88}>
          <mesh>
            <sphereGeometry args={[1, 56, 36]} />
            <shaderMaterial vertexShader={vertex} fragmentShader={surfaceShader} uniforms={materials.surface} />
          </mesh>
        </group>
      </group>
      {world !== "profile" && (
        <mesh>
          <sphereGeometry args={[world === "skills" ? 1.026 : 1.045, 48, 32]} />
          <shaderMaterial vertexShader={vertex} fragmentShader={atmosphereShader} uniforms={materials.atmosphere}
            side={BackSide} transparent depthWrite={false} />
        </mesh>
      )}
      {world === "skills" && (
        <mesh onUpdate={mesh => mesh.quaternion.setFromUnitVectors(ringOrientation, ringAxis)}>
          <ringGeometry args={[1.18, 1.84, 112]} />
          <shaderMaterial vertexShader={vertex} fragmentShader={ringsShader} uniforms={materials.rings}
            side={DoubleSide} transparent depthWrite={false} />
        </mesh>
      )}
    </>
  );
}

export default function Planet({ world, animate }: { world: World; animate: boolean }) {
  return (
    <Canvas frameloop="demand" dpr={[1, 1.25]} camera={{ position: [0, 0, 5.65], fov: 35 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}>
      <Globe world={world} animate={animate} />
    </Canvas>
  );
}
