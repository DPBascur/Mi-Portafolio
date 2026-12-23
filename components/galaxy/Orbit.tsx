"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import type { World } from "./Planet";
import { useSectionScroll } from "./useSectionScroll";

const Planet = dynamic(() => import("./Planet"), { ssr: false });
let webGLAvailable: boolean | undefined;

function useWebGL() {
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

export function OrbitStop({ world, children }: { world: World; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { margin: "110px" });
  const onScreen = useInView(ref);
  const reduced = useReducedMotion();
  const webGL = useWebGL();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const drift = useTransform(scrollYProgress, [0, .45, 1], [12, -9, 4]);

  return (
    <div className={`orbit-stop orbit-stop--${world}`}>
      <div className="orbit-world" ref={ref} data-orbit-world aria-hidden="true">
        <motion.div className="orbit-world-drift" style={{ y: reduced ? 0 : drift }}>
          <div className="orbit-halo" />
          <div className="orbit-fallback" />
          {visible && webGL && <Planet world={world} animate={onScreen && !reduced} />}
        </motion.div>
      </div>
      <motion.div className="orbit-copy" initial={false}
        whileInView={reduced ? undefined : { opacity: [0.54, 1], y: [21, 0] }}
        viewport={{ once: true, amount: 0.35 }} transition={{ duration: 0.65, ease: "easeOut" }}>
        {children}
      </motion.div>
    </div>
  );
}

export function OrbitRoute({ children }: { children: ReactNode }) {
  const region = useRef<HTMLDivElement>(null);
  useSectionScroll(region);
  const blackHole = useRef<HTMLDivElement>(null);
  const track = useRef<SVGPathElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const rearViewport = useRef<SVGSVGElement>(null);
  const frontViewport = useRef<SVGSVGElement>(null);
  const chapterProgress = useRef<HTMLDivElement>(null);
  const aftShip = useRef<SVGGElement>(null);
  const foreShip = useRef<SVGGElement>(null);
  const aftWake = useRef<SVGPathElement>(null);
  const foreWake = useRef<SVGPathElement>(null);
  const wakeLight = useRef<SVGLinearGradientElement>(null);

  useEffect(() => {
    const regionEl = region.current;
    const path = track.current;
    const active = trail.current;
    const aft = aftShip.current;
    const fore = foreShip.current;
    const rearWake = aftWake.current;
    const frontWake = foreWake.current;
    const gradient = wakeLight.current;
    const rearLayer = rearViewport.current;
    const frontLayer = frontViewport.current;
    const progressBar = chapterProgress.current;
    const hero = regionEl?.querySelector(".hero");
    const logo = hero?.querySelector(".logo-art");
    const contact = regionEl?.querySelector(".contact-section");
    const core = blackHole.current;
    if (!regionEl || !hero || !logo || !contact || !core || !path || !active || !aft || !fore || !rearWake || !frontWake || !gradient || !progressBar || !rearLayer || !frontLayer) return;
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
    let chapterStarts: number[] = [];
    let previousScroll = -1;
    let launch = { x: 0, y: 0, rx: 1, ry: 1 };
    let exitX = 0;
    let sink = { x: 0, y: 0, radius: 1 };
    let samples: DOMPoint[] = [];
    let flybys: { start: number; end: number }[] = [];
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
      return Array.from({ length: 9 }, (_, index) => {
        const point = sample(start + (end - start) * index / 8);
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
      gradient.setAttribute("x1", String(tail.x));
      gradient.setAttribute("y1", String(tail.y));
      gradient.setAttribute("x2", String(head.x));
      gradient.setAttribute("y2", String(head.y));
    };
    const positionShip = (ship: SVGGElement, point: { x: number; y: number }, angle: number, scale = 1) => {
      ship.setAttribute("transform", `translate(${point.x} ${point.y}) rotate(${angle}) scale(${scale})`);
      ship.style.visibility = "visible";
      (ship === fore ? aft : fore).style.visibility = "hidden";
    };
    const draw = (now = performance.now()) => {
      frame = 0;
      if (!length) return;
      const scroll = Math.max(0, window.scrollY - top);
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
      fore.style.opacity = "";
      frontWake.style.opacity = "";
      if (capture >= 1 || reduced.matches) {
        aft.style.visibility = "hidden";
        fore.style.visibility = "hidden";
        rearWake.setAttribute("d", "");
        frontWake.setAttribute("d", "");
        return;
      }
      if (scroll <= 1) {
        if (departureAngle !== undefined) {
          departureAngle = undefined;
          idleAngle = -.65;
          idleFrame = now;
        }
        idleAngle = (idleAngle + Math.min(Math.max(0, now - (idleFrame || now)), 50) * orbitTurn / 5900) % orbitTurn;
        idleFrame = now;
        const angle = idleAngle;
        const point = orbitPoint(angle);
        const heading = Math.atan2(Math.cos(angle) * launch.ry, -Math.sin(angle) * launch.rx);
        const behind = Math.min(.95, 82 / Math.min(launch.rx, launch.ry));
        lightWake(orbitPoint(angle - behind), point);
        positionShip(fore, point, heading * 180 / Math.PI, 1.08 + Math.sin(angle) * .13);
        rearWake.setAttribute("d", "");
        frontWake.setAttribute("d", wakePath(angle - behind, angle - .065, orbitPoint));
        schedule();
        return;
      }
      departureAngle ??= idleAngle;
      if (scroll <= launchDistance) {
        const fraction = (scroll - 1) / (launchDistance - 1);
        const point = flightPoint(fraction);
        const before = flightPoint(Math.max(0, fraction - .01));
        const after = flightPoint(Math.min(1, fraction + .01));
        const heading = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
        const scale = 1.08 + Math.sin(departureAngle) * .13 * (1 - fraction);
        positionShip(fore, point, heading, scale);
        lightWake(launchWakePoint(fraction - .28), point);
        rearWake.setAttribute("d", "");
        frontWake.setAttribute("d", wakePath(fraction - .28, fraction - .055, launchWakePoint));
        return;
      }
      if (target >= flightEnd) {
        const point = spiralPoint(capture);
        const ahead = spiralPoint(Math.min(1, capture + .012));
        const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI;
        const scale = 1.2 * (1 - capture ** 1.7);
        positionShip(fore, point, angle, scale);
        fore.style.opacity = String(Math.min(1, (1 - capture) * 5));
        rearWake.setAttribute("d", "");
        const entryPoint = (phase: number) => phase < 0 ? pointAtDistance(length + phase * 400) : spiralPoint(phase);
        const start = capture - .22 * (1 - capture);
        lightWake(entryPoint(start), point);
        frontWake.setAttribute("d", wakePath(start, capture - .012, entryPoint));
        frontWake.style.opacity = fore.style.opacity;
        return;
      }
      const point = pointAtDistance(progress);
      const before = pointAtDistance(progress - 4);
      const after = pointAtDistance(progress + 4);
      const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
      const frontPass = flybys.find(pass => target >= pass.start && target <= pass.end);
      const foreground = progress < 150 || target >= finaleStart || Boolean(frontPass);
      const ship = foreground ? fore : aft;
      const flybyScale = frontPass
        ? Math.sin(Math.PI * (target - frontPass.start) / (frontPass.end - frontPass.start)) * .3
        : 0;
      positionShip(ship, point, angle, 1.08 + flybyScale);
      const head = progress - 16;
      const tail = Math.max(-70, head - 138);
      const departureWakePoint = (distance: number) => distance < 0
        ? launchWakePoint(1 + distance / 216)
        : pointAtDistance(distance);
      lightWake(departureWakePoint(tail), point);
      rearWake.setAttribute("d", progress < 150 || target >= finaleStart ? "" : wakePath(Math.max(0, tail), head));
      const front = frontSegments.find(pass => pass.start < head && pass.end > tail);
      frontWake.setAttribute("d", progress < 150 || target >= finaleStart
        ? wakePath(tail, head, departureWakePoint)
        : tail < 0
        ? wakePath(tail, head, departureWakePoint)
        : front ? wakePath(Math.max(front.start, tail), Math.min(front.end, head)) : "");
    };
    const schedule = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(draw); };
    const measure = () => {
      const rect = regionEl.getBoundingClientRect();
      top = rect.top + window.scrollY;
      const mobile = rect.width < 700;
      const logoRect = logo.getBoundingClientRect();
      const heroRect = hero.getBoundingClientRect();
      const coreRect = core.getBoundingClientRect();
      const centerX = Math.min(logoRect.left + logoRect.width * .53 - rect.left, rect.width * (mobile ? .72 : .80));
      launch = {
        x: centerX,
        y: heroRect.top - rect.top + heroRect.height * (mobile ? .32 : .46),
        rx: Math.min(logoRect.width * .43, rect.width - centerX - 25),
        ry: Math.min(logoRect.height * .40, mobile ? 89 : 168),
      };
      sink = {
        x: coreRect.left + coreRect.width / 2 - rect.left,
        y: coreRect.top + coreRect.height / 2 - rect.top,
        radius: Math.min(108, coreRect.width * .32),
      };
      flightStart = launch.y + launch.ry + (mobile ? 64 : 91);
      exitX = Math.min(rect.width - 25, launch.x + launch.rx * .4);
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
        const reach = radius + (mobile ? 21 : 43);
        return {
          x: mobile ? 17 : Math.max(23, Math.min(rect.width - 23, center + (right ? reach : -reach))),
          farX: Math.max(23, Math.min(rect.width - 23, center + (right ? -reach : reach))),
          y: world.top + world.height / 2 - rect.top,
          radius,
        };
      });
      flybys = stops.map(stop => ({ start: stop.y + stop.radius * .06, end: stop.y + stop.radius * 1.36 }));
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
      const arrivalX = sink.x - (mobile ? 65 : 148);
      d += ` L ${previous.x} ${gap - 10}
        C ${previous.x} ${gap + 38}, ${arrivalX} ${flightEnd - 174}, ${arrivalX} ${flightEnd - 90}
        C ${arrivalX} ${flightEnd - 12}, ${sink.x - 46} ${flightEnd}, ${sink.x} ${flightEnd}`;
      path.setAttribute("d", d);
      active.setAttribute("d", d);
      length = path.getTotalLength();
      active.style.strokeDasharray = String(length);
      samples = Array.from({ length: 513 }, (_, index) => path.getPointAtLength(length * index / 512));
      frontSegments = flybys.map(pass => ({ start: distanceAtY(pass.start), end: distanceAtY(pass.end) }));
      previousScroll = -1;
      cancelAnimationFrame(frame);
      draw();
    };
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

  return (
    <div className="orbit-journey" ref={region}>
      <div className="scroll-progress" ref={chapterProgress} aria-hidden="true" />
      <svg className="orbit-map" aria-hidden="true">
        <path ref={track} className="orbit-track" />
      </svg>
      <svg className="orbit-map orbit-map--viewport" ref={rearViewport} aria-hidden="true">
        <defs>
          <linearGradient id="ship-wake-light" ref={wakeLight} gradientUnits="userSpaceOnUse">
            <stop stopColor="#577ff6" stopOpacity="0" />
            <stop offset=".43" stopColor="#776cf6" stopOpacity=".38" />
            <stop offset=".82" stopColor="#6ecaff" stopOpacity=".88" />
            <stop offset="1" stopColor="#dcf8ff" />
          </linearGradient>
        </defs>
        <path ref={trail} className="orbit-trail" />
        <path ref={aftWake} className="orbit-wake" />
        <g ref={aftShip} className="orbit-ship"><Ship /></g>
      </svg>
      <svg className="orbit-map orbit-map--viewport orbit-map--foreground" ref={frontViewport} aria-hidden="true">
        <path ref={foreWake} className="orbit-wake" />
        <g ref={foreShip} className="orbit-ship"><Ship /></g>
      </svg>
      {children}
      <section id="final-del-viaje" className="orbit-finale" aria-label="Final del viaje">
        <div className="black-hole" ref={blackHole} aria-hidden="true">
          <div className="black-hole-lens" />
          <div className="black-hole-disc" />
          <div className="black-hole-shadow" />
          <div className="black-hole-near-disc" />
        </div>
        <a className="orbit-restart" href="#inicio">Reiniciar viaje <span aria-hidden="true">↑</span></a>
      </section>
    </div>
  );
}

function Ship() {
  return (
    <>
      <path d="M-9 -2.3 -31 0 -9 2.3Z" className="ship-exhaust" />
      <path d="M-8 -3 -13 -7 -5 -6 -1 -3 M-8 3 -13 7 -5 6 -1 3" fill="#6789ad" />
      <path d="M13 0C8 -4 1 -4.8 -5 -4L-10 -2V2L-5 4C1 4.8 8 4 13 0Z" fill="#eff5f8" stroke="#8ca6bf" strokeWidth=".65" />
      <path d="M-2 1.1H10L13 0C9 3.2 1 4.8 -5 4L-10 2Z" fill="#a2b9d0" />
      <path d="M1 -2.5Q4 -2.7 7 -1L1 -.65Z" fill="#254568" />
      <path d="M-10 -1.45V1.45" stroke="#aee4ff" strokeWidth="1.8" />
    </>
  );
}
