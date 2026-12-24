"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import type { World } from "./Planet";
import { useSectionScroll } from "./useSectionScroll";
import type { ShipState } from "./Rocket3D";
import Words3D from "@/components/fx/Words3D";

const Planet = dynamic(() => import("./Planet"), { ssr: false });
const BlackHole3D = dynamic(() => import("./BlackHole3D"), { ssr: false });
const Rocket3D = dynamic(() => import("./Rocket3D"), { ssr: false });
/** Mitad de `ROCKET_BOX`; se repite aquí para no arrastrar three al paquete inicial. */
const ROCKET_HALF = 210;
let webGLAvailable: boolean | undefined;

export function useWebGL() {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    if (webGLAvailable === undefined) {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true });
      webGLAvailable = Boolean(context);
      context?.getExtension("WEBGL_lose_context")?.loseContext();
    }
    setAvailable(webGLAvailable);
  }, []);
  return available;
}

export function OrbitStop({ world, title, children }: { world: World; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const mounted = useInView(ref, { once: true, margin: "500px" });
  const onScreen = useInView(ref, { margin: "80px" });
  const reduced = useReducedMotion();
  const webGL = useWebGL();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const drift = useTransform(scrollYProgress, [0, 1], [14, -14]);

  return (
    <div className={`orbit-stop orbit-stop--${world}`}>
      <div className="orbit-world" ref={ref} data-orbit-world aria-hidden="true">
        <motion.div className="orbit-world-drift" style={{ y: reduced ? 0 : drift }}>
          <div className="orbit-halo" />
          <div className="orbit-fallback" />
          {mounted && webGL && <Planet world={world} animate={onScreen && !reduced} />}
        </motion.div>
      </div>
      <motion.div className="orbit-copy" initial={false}
        whileInView={reduced ? undefined : { opacity: [0.5, 1], y: [22, 0] }}
        viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}>
        <h2 aria-label={title}><Words3D text={title} by="letter" /></h2>
        {children}
      </motion.div>
    </div>
  );
}

export function OrbitRoute({ children }: { children: ReactNode }) {
  const region = useRef<HTMLDivElement>(null);
  useSectionScroll(region);
  const blackHole = useRef<HTMLDivElement>(null);
  const bhMounted = useInView(blackHole, { once: true, margin: "900px" });
  const bhOnScreen = useInView(blackHole, { margin: "80px" });
  const bhReduced = useReducedMotion();
  const bhWebGL = useWebGL();
  const track = useRef<SVGPathElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const rearViewport = useRef<SVGSVGElement>(null);
  const frontViewport = useRef<SVGSVGElement>(null);
  const chapterProgress = useRef<HTMLDivElement>(null);
  const aftShip = useRef<SVGGElement>(null);
  const foreShip = useRef<SVGGElement>(null);
  const aftPlume = useRef<SVGGElement>(null);
  const forePlume = useRef<SVGGElement>(null);
  const aftWake = useRef<SVGPathElement>(null);
  const foreWake = useRef<SVGPathElement>(null);
  const aftWakeGrad = useRef<SVGLinearGradientElement>(null);
  const foreWakeGrad = useRef<SVGLinearGradientElement>(null);
  const rocketHolder = useRef<HTMLDivElement>(null);
  const shipState = useRef<ShipState>({ visible: false, x: 0, y: 0, angle: 0, depth: 0, scale: 1, thrust: 0 });
  const [rocketRunning, setRocketRunning] = useState(false);
  const rocket3d = bhWebGL && !bhReduced;
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    const regionEl = region.current;
    const path = track.current;
    const active = trail.current;
    const aft = aftShip.current;
    const fore = foreShip.current;
    const aftFlame = aftPlume.current;
    const foreFlame = forePlume.current;
    const rearWake = aftWake.current;
    const frontWake = foreWake.current;
    const rearGrad = aftWakeGrad.current;
    const frontGrad = foreWakeGrad.current;
    const rearLayer = rearViewport.current;
    const frontLayer = frontViewport.current;
    const progressBar = chapterProgress.current;
    const hero = regionEl?.querySelector(".hero");
    const logo = hero?.querySelector(".logo-art");
    const contact = regionEl?.querySelector(".contact-section");
    const core = blackHole.current;
    if (
      !regionEl || !hero || !logo || !contact || !core || !path || !active ||
      !aft || !fore || !aftFlame || !foreFlame || !rearWake || !frontWake ||
      !rearGrad || !frontGrad || !progressBar || !rearLayer || !frontLayer
    ) return;

    const sections = Array.from(regionEl.querySelectorAll(":scope > section[id]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const orbitTurn = Math.PI * 2;
    let launchDistance = 145;
    let frame = 0;
    let idleFrame = 0;
    let departureAngle: number | undefined;
    let idleAngle = -.65;
    let length = 0;
    let top = 0;
    let flightStart = 0;
    let flightEnd = 0;
    let finaleStart = 0;
    let captureDistance = 240;
    let viewportAnchor = 0;
    let viewportHeight = 0;
    let viewportWidth = 0;
    let isMobile = false;
    let chapterStarts: number[] = [];
    let previousScroll = -1;
    let lastScrollTime = performance.now();
    let thrustBoost = 0;
    let launch = { x: 0, y: 0, rx: 1, ry: 1 };
    let exitX = 0;
    let sink = { x: 0, y: 0, radius: 1 };
    let samples: DOMPoint[] = [];
    let flybys: { backStart: number; crossover: number; end: number }[] = [];
    let frontSegments: { start: number; end: number }[] = [];

    const distanceAtY = (target: number) => {
      let start = 0;
      let end = samples.length - 1;
      while (end - start > 1) {
        const middle = (start + end) >>> 1;
        if (samples[middle].y < target) start = middle;
        else end = middle;
      }
      const span = samples[end].y - samples[start].y;
      const fraction = span > 0 ? (target - samples[start].y) / span : 0;
      return length * (start + fraction) / (samples.length - 1);
    };
    const pointAtDistance = (distance: number) => {
      const index = Math.min(1, Math.max(0, distance / length)) * (samples.length - 1);
      const from = samples[Math.floor(index)];
      const to = samples[Math.ceil(index)];
      const fraction = index % 1;
      return { x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction };
    };
    const wakePath = (start: number, end: number, sample = pointAtDistance) => {
      if (end <= start) return "";
      return Array.from({ length: 11 }, (_, index) => {
        const point = sample(start + (end - start) * index / 10);
        return `${index ? "L" : "M"} ${point.x} ${point.y}`;
      }).join(" ");
    };
    const orbitPoint = (angle: number) => ({
      x: launch.x + Math.cos(angle) * launch.rx,
      y: launch.y + Math.sin(angle) * launch.ry,
    });
    const flightPoint = (fraction: number) => {
      const angle = departureAngle ?? idleAngle;
      const origin = orbitPoint(angle);
      const tx = -Math.sin(angle) * launch.rx;
      const ty = Math.cos(angle) * launch.ry;
      const horizontalRoom = tx < 0 ? origin.x - 13 : viewportWidth - origin.x - 13;
      const tangent = Math.min(68 / Math.hypot(tx, ty), horizontalRoom / Math.max(1, Math.abs(tx)));
      const remaining = 1 - fraction;
      const first = 3 * remaining * remaining * fraction;
      const second = 3 * remaining * fraction * fraction;
      return {
        x: remaining ** 3 * origin.x + first * (origin.x + tx * tangent) + (second + fraction ** 3) * exitX,
        y: remaining ** 3 * origin.y + first * (origin.y + ty * tangent)
          + second * (flightStart - 72) + fraction ** 3 * flightStart,
      };
    };
    const launchWakePoint = (fraction: number) => fraction < 0
      ? orbitPoint((departureAngle ?? idleAngle) + fraction * 1.8)
      : flightPoint(fraction);
    const spiralPoint = (progress: number) => {
      const angle = -Math.PI / 2 + progress * Math.PI * 2.3;
      const radius = sink.radius * (1 - progress ** 1.35);
      return { x: sink.x + Math.cos(angle) * radius, y: sink.y + Math.sin(angle) * radius };
    };
    const lightWake = (tail: { x: number; y: number }, head: { x: number; y: number }) => {
      for (const grad of [rearGrad, frontGrad]) {
        grad.setAttribute("x1", String(tail.x));
        grad.setAttribute("y1", String(tail.y));
        grad.setAttribute("x2", String(head.x));
        grad.setAttribute("y2", String(head.y));
      }
    };

    /**
     * Posiciona el cohete con escala y profundidad continua según `depth` (-1 atrás, +1 adelante).
     * Solo entra al primer plano (`inFront = true`) sobre el logo del Hero, frente a los planetas
     * y en el agujero negro final; sobre las secciones con tarjetas viaja siempre en plano trasero.
     */
    const positionShip = (
      inFront: boolean,
      point: { x: number; y: number },
      angle: number,
      depth: number,
      now: number,
      scaleOverride?: number,
      opacityOverride?: number,
    ) => {
      const baseScale = isMobile ? 0.68 : 1.12;
      const s = (scaleOverride ?? (1 + depth * 0.26)) * baseScale;
      const op = opacityOverride ?? (0.58 + (depth + 1) * 0.21);
      const holder = rocketHolder.current;
      if (holder) {
        const scroll = Math.max(0, window.scrollY - top);
        Object.assign(shipState.current, { visible: true, x: point.x, y: point.y, angle, depth, scale: s, thrust: thrustBoost });
        holder.style.transform = `translate3d(${point.x - ROCKET_HALF}px, ${point.y - scroll - ROCKET_HALF}px, 0)`;
        holder.style.zIndex = inFront ? "3" : "0";
        holder.style.opacity = String(Math.min(1, Math.max(0, op)));
        holder.style.visibility = "visible";
        fore.style.visibility = "hidden";
        aft.style.visibility = "hidden";
        setRocketRunning(true);
        return;
      }

      const ship = inFront ? fore : aft;
      const other = inFront ? aft : fore;
      const flame = inFront ? foreFlame : aftFlame;

      ship.setAttribute("transform", `translate(${point.x} ${point.y}) rotate(${angle}) scale(${s})`);
      ship.style.visibility = "visible";
      ship.style.opacity = String(Math.min(1, Math.max(0, op)));
      other.style.visibility = "hidden";

      const flicker = 0.92 + Math.sin(now * 0.032) * 0.09 + Math.cos(now * 0.055) * 0.05;
      const flameLen = (0.9 + thrustBoost * 0.65) * flicker;
      const flameWidth = 0.94 + Math.sin(now * 0.04) * 0.06;
      flame.setAttribute("transform", `translate(-13 0) scale(${flameLen} ${flameWidth})`);
    };

    const draw = (now = performance.now()) => {
      frame = 0;
      if (!length) return;
      const scroll = Math.max(0, window.scrollY - top);
      const dt = Math.max(8, Math.min(60, now - lastScrollTime));
      if (previousScroll >= 0 && scroll !== previousScroll) {
        const velocity = Math.min(1, Math.abs(scroll - previousScroll) / (dt * 1.4));
        thrustBoost = Math.max(thrustBoost * 0.85, velocity);
      } else {
        thrustBoost *= 0.86;
      }
      lastScrollTime = now;

      const nextChapter = chapterStarts.findIndex(start => start > scroll);
      const chapter = nextChapter < 0 ? sections.length - 1 : Math.max(0, nextChapter - 1);
      const span = Math.max(1, chapterStarts[chapter + 1] - chapterStarts[chapter]);
      const localProgress = Math.min(1, Math.max(0, (scroll - chapterStarts[chapter]) / span));
      const target = flightStart + scroll - launchDistance
        + (viewportAnchor - flightStart + launchDistance) * Math.min(1, Math.max(0, (scroll - launchDistance) / 400));
      const capture = Math.min(1, Math.max(0, (target - flightEnd) / captureDistance));
      const progress = target <= flightStart ? 0 : target >= flightEnd ? length : distanceAtY(target);

      if (scroll !== previousScroll) {
        previousScroll = scroll;
        const viewBox = `0 ${scroll} ${viewportWidth} ${viewportHeight}`;
        rearLayer.setAttribute("viewBox", viewBox);
        frontLayer.setAttribute("viewBox", viewBox);
        progressBar.style.setProperty("--chapter-progress", String((chapter + localProgress) / sections.length));
        active.style.strokeDashoffset = String(length - progress);
      }

      frontWake.style.opacity = "";
      rearWake.style.opacity = "";

      if (capture >= 1 || reduced.matches) {
        aft.style.visibility = "hidden";
        fore.style.visibility = "hidden";
        shipState.current.visible = false;
        if (rocketHolder.current) rocketHolder.current.style.visibility = "hidden";
        setRocketRunning(false);
        rearWake.setAttribute("d", "");
        frontWake.setAttribute("d", "");
        return;
      }

      // 1. Órbita en el Hero: pasa por detrás del logo (depth < 0) y por delante (depth >= 0)
      if (scroll <= 1) {
        if (departureAngle !== undefined) {
          departureAngle = undefined;
          idleAngle = -.65;
          idleFrame = now;
        }
        idleAngle = (idleAngle + Math.min(Math.max(0, now - (idleFrame || now)), 50) * orbitTurn / 6800) % orbitTurn;
        idleFrame = now;
        const angle = idleAngle;
        const depth = Math.sin(angle);
        // En móvil mantenemos el cohete detrás del texto del héroe para no tapar el titular
        const inFront = !isMobile && depth >= 0;
        const point = orbitPoint(angle);
        const heading = Math.atan2(Math.cos(angle) * launch.ry, -Math.sin(angle) * launch.rx);
        const behind = Math.min(1.1, (rocketHolder.current ? 130 : 58) / Math.min(launch.rx, launch.ry));
        const headGap = Math.min(.42, (rocketHolder.current ? 56 : 22) / Math.min(launch.rx, launch.ry));
        lightWake(orbitPoint(angle - behind), orbitPoint(angle - headGap));
        positionShip(inFront, point, heading * 180 / Math.PI, depth, now);
        const dWake = wakePath(angle - behind, angle - headGap, orbitPoint);
        frontWake.setAttribute("d", inFront ? dWake : "");
        rearWake.setAttribute("d", inFront ? "" : dWake);
        rearWake.style.opacity = inFront ? "" : String(0.45 + (depth + 1) * 0.2);
        schedule();
        return;
      }

      // 2. Despegue desde la órbita del Hero hacia la trayectoria principal
      departureAngle ??= idleAngle;
      if (scroll <= launchDistance) {
        const fraction = (scroll - 1) / (launchDistance - 1);
        const point = flightPoint(fraction);
        const before = flightPoint(Math.max(0, fraction - .01));
        const after = flightPoint(Math.min(1, fraction + .01));
        const heading = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
        const depth = Math.sin(departureAngle) * (1 - fraction) - fraction * 0.3;
        // En móvil o al entrar en la zona de contenido pasa por detrás para no tapar botones/tarjetas
        const inFront = !isMobile && fraction < 0.65 && depth >= 0;
        positionShip(inFront, point, heading, depth, now);
        lightWake(launchWakePoint(fraction - .24), launchWakePoint(fraction - .09));
        const dWake = wakePath(fraction - .24, fraction - .09, launchWakePoint);
        frontWake.setAttribute("d", inFront ? dWake : "");
        rearWake.setAttribute("d", inFront ? "" : dWake);
        if (thrustBoost > 0.04) schedule();
        return;
      }

      // 3. Espiral final sumergiéndose en el agujero negro
      if (target >= flightEnd) {
        const point = spiralPoint(capture);
        const ahead = spiralPoint(Math.min(1, capture + .012));
        const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI;
        const scale = 1.15 * (1 - capture ** 1.65);
        const opacity = Math.min(1, (1 - capture) * 4.5);
        positionShip(true, point, angle, 0.2, now, scale, opacity);
        rearWake.setAttribute("d", "");
        const entryPoint = (phase: number) => phase < 0 ? pointAtDistance(length + phase * 400) : spiralPoint(phase);
        const start = capture - .22 * (1 - capture);
        const head = capture - .045 * (1 - capture);
        lightWake(entryPoint(start), entryPoint(head));
        frontWake.setAttribute("d", wakePath(start, head, entryPoint));
        frontWake.style.opacity = String(opacity);
        return;
      }

      // 4. Vuelo principal: SIEMPRE detrás de tarjetas/secciones salvo al rodear el frente de un planeta o entrar al agujero negro
      const point = pointAtDistance(progress);
      const before = pointAtDistance(progress - 6);
      const after = pointAtDistance(progress + 6);
      const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;

      const pass = flybys.find(item => target >= item.backStart && target <= item.end);
      let depth = -0.35; // plano trasero estable durante tramos sobre secciones y tarjetas
      let inFront = target >= finaleStart;

      if (pass) {
        if (target < pass.crossover) {
          // Tramo trasero detrás del planeta: depth baja suavemente -0.25 -> -1 -> 0
          const t = (target - pass.backStart) / Math.max(1, pass.crossover - pass.backStart);
          depth = -0.25 * (1 - t) - Math.sin(Math.PI * t) * 0.75;
          inFront = false;
        } else {
          // Tramo delantero frente al planeta (sin tarjetas): surge al primer plano 0 -> +1 -> 0
          const t = (target - pass.crossover) / Math.max(1, pass.end - pass.crossover);
          depth = Math.sin(Math.PI * t);
          inFront = true;
        }
      } else if (inFront) {
        depth = 0.25;
      }

      positionShip(inFront, point, angle, depth, now);

      // La estela empieza detrás de la llama (progress - 26) para no encimarse con el propulsor
      const head = progress - (rocketHolder.current ? (isMobile ? 34 : 62) : isMobile ? 18 : 26);
      const tail = Math.max(-60, head - (110 + thrustBoost * 36));
      const departureWakePoint = (distance: number) => distance < 0
        ? launchWakePoint(1 + distance / 216)
        : pointAtDistance(distance);
      lightWake(departureWakePoint(tail), departureWakePoint(Math.max(tail + 1, head)));
      rearWake.setAttribute("d", inFront ? "" : wakePath(Math.max(0, tail), Math.max(0, head)));
      rearWake.style.opacity = inFront ? "" : "0.55";
      const front = frontSegments.find(seg => seg.start < head && seg.end > tail);
      frontWake.setAttribute("d", inFront
        ? wakePath(tail, head, departureWakePoint)
        : front ? wakePath(Math.max(front.start, tail), Math.min(front.end, head)) : "");

      if (thrustBoost > 0.04) schedule();
    };

    const schedule = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(draw); };
    const measure = () => {
      const rect = regionEl.getBoundingClientRect();
      top = rect.top + window.scrollY;
      const mobile = rect.width < 700;
      isMobile = mobile;
      const logoRect = logo.getBoundingClientRect();
      const heroRect = hero.getBoundingClientRect();
      const coreRect = core.getBoundingClientRect();
      const centerX = Math.min(logoRect.left + logoRect.width * .53 - rect.left, rect.width * (mobile ? .72 : .80));
      launch = {
        x: centerX,
        y: heroRect.top - rect.top + heroRect.height * (mobile ? .22 : .46),
        rx: Math.min(logoRect.width * .37, rect.width - centerX - 48),
        ry: Math.min(logoRect.height * .36, mobile ? 64 : 150),
      };
      sink = {
        x: coreRect.left + coreRect.width / 2 - rect.left,
        y: coreRect.top + coreRect.height / 2 - rect.top,
        radius: Math.min(210, coreRect.width * .28, coreRect.height * .3),
      };
      flightStart = mobile
        ? heroRect.bottom - rect.top - 16
        : launch.y + launch.ry + 91;
      exitX = mobile
        ? 16
        : Math.min(rect.width - 28, launch.x + launch.rx * .45);
      flightEnd = sink.y - sink.radius;
      finaleStart = contact.getBoundingClientRect().bottom - rect.top;
      viewportHeight = window.innerHeight;
      viewportWidth = rect.width;
      viewportAnchor = viewportHeight * .56;
      launchDistance = Math.max(140, Math.min(225, viewportHeight * .27));
      const endScroll = document.documentElement.scrollHeight - viewportHeight - top;
      chapterStarts = sections.map((section, index) => index === 0
        ? 0
        : Math.max(0, Math.min(endScroll, section.getBoundingClientRect().top - rect.top - viewportHeight * .28)));
      chapterStarts.push(endScroll);
      progressBar.style.setProperty("--chapter-count", String(sections.length));
      captureDistance = Math.max(1, Math.min(270, endScroll + viewportAnchor - flightEnd));
      const stops = Array.from(regionEl.querySelectorAll("[data-orbit-world]"), element => {
        const world = element.getBoundingClientRect();
        const center = world.left + world.width / 2 - rect.left;
        const right = !mobile && center >= rect.width / 2;
        const radius = world.height * .29;
        const reach = radius + (mobile ? 18 : 42);
        return {
          x: mobile ? 16 : Math.max(26, Math.min(rect.width - 26, center + (right ? reach : -reach))),
          farX: Math.max(26, Math.min(rect.width - 26, center + (right ? -reach : reach))),
          y: world.top + world.height / 2 - rect.top,
          radius,
        };
      });
      flybys = stops.map(stop => ({
        backStart: stop.y - stop.radius * 1.27,
        crossover: stop.y + stop.radius * .06,
        end: stop.y + stop.radius * 1.36,
      }));
      const startX = exitX;
      let d = `M ${startX} ${flightStart}`;
      let previous = { x: startX, y: flightStart };
      for (const stop of stops) {
        const { radius } = stop;
        const arrival = stop.y - radius * 1.27;
        const exit = stop.y + radius * 1.36;
        const turn = Math.max(previous.y, arrival - 240);
        d += ` L ${previous.x} ${turn}`;
        const mid = (turn + arrival) / 2;
        d += ` C ${previous.x} ${mid}, ${stop.x} ${mid}, ${stop.x} ${arrival}`;
        const crossover = stop.y + radius * .06;
        d += ` C ${stop.x} ${stop.y - radius * .49}, ${stop.farX} ${stop.y - radius * .53}, ${stop.farX} ${crossover}`;
        d += ` C ${stop.farX} ${stop.y + radius * .70}, ${stop.x} ${stop.y + radius * .51}, ${stop.x} ${exit}`;
        previous = { x: stop.x, y: exit };
      }
      const gap = contact.getBoundingClientRect().top - rect.top;
      const arrivalX = Math.max(20, sink.x - sink.radius - (mobile ? 20 : 60));
      d += ` L ${previous.x} ${gap - 10}
        C ${previous.x} ${gap + 38}, ${arrivalX} ${flightEnd - 174}, ${arrivalX} ${flightEnd - 90}
        C ${arrivalX} ${flightEnd - 12}, ${sink.x - 46} ${flightEnd}, ${sink.x} ${flightEnd}`;
      path.setAttribute("d", d);
      active.setAttribute("d", d);
      length = path.getTotalLength();
      active.style.strokeDasharray = String(length);
      samples = Array.from({ length: 513 }, (_, index) => path.getPointAtLength(length * index / 512));
      frontSegments = flybys.map(pass => ({ start: distanceAtY(pass.crossover), end: distanceAtY(pass.end) }));
      previousScroll = -1;
      cancelAnimationFrame(frame);
      draw();
    };
    redraw.current = schedule;
    const observer = new ResizeObserver(measure);
    observer.observe(regionEl);
    regionEl.querySelectorAll("section, [data-orbit-world]").forEach(element => observer.observe(element));
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    reduced.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      reduced.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, []);

  // Al montarse el cohete 3D (p. ej. cargando a mitad de página) hay que colocarlo sin esperar al scroll.
  useEffect(() => redraw.current(), [rocket3d]);

  return (
    <div className="orbit-journey" ref={region}>
      <div className="scroll-progress" ref={chapterProgress} aria-hidden="true" />
      <svg className="orbit-map" aria-hidden="true">
        <path ref={track} className="orbit-track" />
      </svg>
      <svg className="orbit-map orbit-map--viewport orbit-map--rear" ref={rearViewport} aria-hidden="true">
        <defs>
          <linearGradient id="aft-wake" ref={aftWakeGrad} gradientUnits="userSpaceOnUse">
            <stop stopColor="#4c82f5" stopOpacity="0" />
            <stop offset=".5" stopColor="#6c78ff" stopOpacity=".32" />
            <stop offset="1" stopColor="#8ce0ff" stopOpacity=".75" />
          </linearGradient>
          <ShipDefs prefix="aft" />
        </defs>
        <path ref={trail} className="orbit-trail" />
        <path ref={aftWake} className="orbit-wake" stroke="url(#aft-wake)" />
        <g ref={aftShip} className="orbit-ship orbit-ship--aft"><Ship prefix="aft" plumeRef={aftPlume} /></g>
      </svg>
      <svg className="orbit-map orbit-map--viewport orbit-map--foreground" ref={frontViewport} aria-hidden="true">
        <defs>
          <linearGradient id="fore-wake" ref={foreWakeGrad} gradientUnits="userSpaceOnUse">
            <stop stopColor="#4c82f5" stopOpacity="0" />
            <stop offset=".5" stopColor="#6c78ff" stopOpacity=".38" />
            <stop offset="1" stopColor="#a6eaff" stopOpacity=".85" />
          </linearGradient>
          <ShipDefs prefix="fore" />
        </defs>
        <path ref={foreWake} className="orbit-wake" stroke="url(#fore-wake)" />
        <g ref={foreShip} className="orbit-ship orbit-ship--fore"><Ship prefix="fore" plumeRef={forePlume} /></g>
      </svg>
      {rocket3d && (
        <div className="rocket3d" ref={rocketHolder} aria-hidden="true">
          <Rocket3D state={shipState} running={rocketRunning} />
        </div>
      )}
      {children}
      <section id="final-del-viaje" className="orbit-finale" aria-label="Final del viaje">
        <div className="black-hole" ref={blackHole} aria-hidden="true">
          <div className="black-hole-fallback" />
          {bhMounted && bhWebGL && <BlackHole3D animate={bhOnScreen && !bhReduced} />}
        </div>
        <a className="orbit-restart" href="#inicio" aria-label="Reiniciar viaje: volver al inicio">
          <span className="orbit-restart-dial" aria-hidden="true">
            <svg viewBox="0 0 100 100">
              <path id="restart-ring" d="M50 50m-39 0a39 39 0 1 1 78 0a39 39 0 1 1 -78 0" fill="none" />
              <text><textPath href="#restart-ring" textLength="240">REINICIAR VIAJE · VOLVER AL INICIO ·</textPath></text>
            </svg>
            <i>↑</i>
          </span>
        </a>
      </section>
    </div>
  );
}

/** Gradientes simétricos para que el volumen metálico 3D se vea natural en cualquier rotación (0°–360°). */
function ShipDefs({ prefix }: { prefix: string }) {
  return (
    <>
      <linearGradient id={`${prefix}-hull`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#6e92ba" />
        <stop offset="28%" stopColor="#e8f3ff" />
        <stop offset="48%" stopColor="#ffffff" />
        <stop offset="72%" stopColor="#b5cfe9" />
        <stop offset="100%" stopColor="#4c6f96" />
      </linearGradient>
      <linearGradient id={`${prefix}-nose`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#1464d6" />
        <stop offset="55%" stopColor="#359dff" />
        <stop offset="100%" stopColor="#9edaff" />
      </linearGradient>
      <linearGradient id={`${prefix}-fin`} x1="100%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#58b4ff" />
        <stop offset="100%" stopColor="#174799" />
      </linearGradient>
      <linearGradient id={`${prefix}-visor`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#0b2c5e" />
        <stop offset="50%" stopColor="#2ca6ff" />
        <stop offset="100%" stopColor="#ccf6ff" />
      </linearGradient>
      <linearGradient id={`${prefix}-plume-out`} x1="100%" y1="50%" x2="0%" y2="50%">
        <stop offset="0%" stopColor="#94e6ff" stopOpacity="0.95" />
        <stop offset="48%" stopColor="#468cff" stopOpacity="0.6" />
        <stop offset="100%" stopColor="#7754ff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${prefix}-plume-in`} x1="100%" y1="50%" x2="0%" y2="50%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
        <stop offset="55%" stopColor="#baf4ff" stopOpacity="0.88" />
        <stop offset="100%" stopColor="#42a8ff" stopOpacity="0" />
      </linearGradient>
    </>
  );
}

function Ship({ prefix, plumeRef }: { prefix: string; plumeRef: React.RefObject<SVGGElement | null> }) {
  return (
    <g>
      {/* Propulsión de plasma anclada exactamente en la tobera (-13, 0) */}
      <g ref={plumeRef} transform="translate(-13 0)">
        <path d="M0 -2.8 C-5 -3.6 -10 -1.8 -17 0 C-10 1.8 -5 3.6 0 2.8 Z" fill={`url(#${prefix}-plume-out)`} />
        <path d="M0 -1.5 C-3.5 -1.8 -7 -0.8 -10.5 0 C-7 0.8 -3.5 1.8 0 1.5 Z" fill={`url(#${prefix}-plume-in)`} />
      </g>

      {/* Estabilizadores delta aerodinámicos simétricos */}
      <path d="M-2.5 -4.1 L-12.5 -10.2 L-14.2 -9.1 L-10.5 -3.5 Z" fill={`url(#${prefix}-fin)`} stroke="#8fcbff" strokeWidth="0.4" />
      <path d="M-2.5 4.1 L-12.5 10.2 L-14.2 9.1 L-10.5 3.5 Z" fill={`url(#${prefix}-fin)`} stroke="#8fcbff" strokeWidth="0.4" />

      {/* Tobera metálica */}
      <path d="M-10.5 -2.8 L-13.4 -3.4 L-13.4 3.4 L-10.5 2.8 Z" fill="#273c59" stroke="#7ea6cf" strokeWidth="0.35" />

      {/* Fuselaje aerodinámico simétrico con volumen cilíndrico */}
      <path
        d="M19 0 C14.2 -4.2 7.5 -5.1 -1.2 -4.6 L-10.8 -3.1 L-10.8 3.1 L-1.2 4.6 C7.5 5.1 14.2 4.2 19 0 Z"
        fill={`url(#${prefix}-hull)`}
        stroke="#c6e1fa"
        strokeWidth="0.45"
      />

      {/* Punta cónica azul eléctrico */}
      <path d="M19 0 C15.8 -2.7 12.8 -3.9 10.2 -4.2 L10.2 4.2 C12.8 3.9 15.8 2.7 19 0 Z" fill={`url(#${prefix}-nose)`} />

      {/* Visor panorámico estilizado de nave orbital */}
      <path
        d="M9.4 0 C7.6 -2.1 4.2 -2.4 1.6 -1.6 C1.1 -0.6 1.1 0.6 1.6 1.6 C4.2 2.4 7.6 2.1 9.4 0 Z"
        fill={`url(#${prefix}-visor)`}
        stroke="#9ad8ff"
        strokeWidth="0.45"
      />
      {/* Brillo fino de cabina y línea dorsal */}
      <path d="M7.6 -0.7 C5.8 -1.3 3.8 -1.3 2.3 -0.9" fill="none" stroke="#ffffff" strokeWidth="0.65" strokeLinecap="round" opacity="0.9" />
      <path d="M-3.2 -0.45 L-11.2 -0.35 L-11.2 0.35 L-3.2 0.45 Z" fill="#1e75eb" opacity="0.9" />
    </g>
  );
}
