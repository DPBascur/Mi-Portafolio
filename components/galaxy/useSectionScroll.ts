"use client";

import { useEffect, type RefObject } from "react";

/**
 * Motor de scroll por secciones.
 *
 * - Dentro de una sección alta (p. ej. Proyectos) el scroll es libre pero con inercia suave (lerp).
 * - Al llegar al borde de la sección, un nuevo gesto salta a la sección vecina con una animación
 *   temporizada y una curva ease-in-out, sin depender de `scroll-behavior` nativo.
 * - Los enlaces `#ancla`, el rail lateral, el dock y las teclas usan la misma animación.
 * - En pantallas táctiles o con "reducir movimiento" se respeta el scroll nativo.
 */

type Stop = { start: number; end: number };
type Snap = { from: number; to: number; started: number; duration: number; direction: number };
type Controller = { goTo: (y: number) => void; yFor: (element: HTMLElement) => number };

let controller: Controller | null = null;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function scrollToY(y: number) {
  if (controller) controller.goTo(y);
  else window.scrollTo({ top: y, behavior: "smooth" });
}

export function scrollToElement(element: HTMLElement | null) {
  if (!element) return;
  if (controller) controller.goTo(controller.yFor(element));
  else element.scrollIntoView({ behavior: "smooth" });
}

export function scrollToSection(id: string) {
  scrollToElement(document.getElementById(id));
}

export function useSectionScroll(region: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const root = region.current;
    if (!root) return;

    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const narrow = window.matchMedia("(max-width: 800px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isEnabled = () => fine.matches && !narrow.matches && !reduced.matches;

    const sections = [...root.querySelectorAll<HTMLElement>(":scope > section[id]")];
    let stops: Stop[] = [];
    let maxScroll = 0;

    let pos = window.scrollY;
    let target = pos;
    let written = pos;
    let frame = 0;
    let lastFrame = 0;
    let snap: Snap | undefined;

    let gesture = 0;
    let lastWheel = 0;
    let accumulated = 0;
    let held = -1;
    let snapGesture = -1;

    function measure() {
      const viewportHeight = window.innerHeight;
      maxScroll = Math.max(0, document.documentElement.scrollHeight - viewportHeight);
      stops = sections.map(section => {
        const margin = Number.parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
        const bounds = section.getBoundingClientRect();
        const start = clamp(bounds.top + window.scrollY - margin, 0, maxScroll);
        return { start, end: Math.max(start, Math.min(maxScroll, bounds.bottom + window.scrollY - viewportHeight)) };
      });
    }

    function indexAt(y: number) {
      let index = 0;
      stops.forEach((stop, i) => { if (stop.start <= y + 6) index = i; });
      return index;
    }

    function yFor(element: HTMLElement) {
      const index = sections.indexOf(element);
      if (index >= 0 && stops[index]) return stops[index].start;
      return clamp(element.getBoundingClientRect().top + window.scrollY - 24, 0, maxScroll);
    }

    function write(y: number) {
      written = y;
      window.scrollTo({ top: y, left: 0, behavior: "instant" });
    }

    function tick(now: number) {
      frame = 0;
      const dt = Math.min(48, now - lastFrame || 16);
      lastFrame = now;
      if (snap) {
        const progress = clamp((now - snap.started) / snap.duration, 0, 1);
        pos = snap.from + (snap.to - snap.from) * easeInOut(progress);
        if (progress >= 1) { pos = target = snap.to; snap = undefined; }
      } else {
        pos += (target - pos) * (1 - Math.exp(-dt / 105));
        if (Math.abs(target - pos) < 0.3) pos = target;
      }
      write(pos);
      if (snap || pos !== target) frame = requestAnimationFrame(tick);
    }

    function run() {
      if (frame) return;
      lastFrame = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function snapTo(y: number, direction: number) {
      const destination = clamp(y, 0, maxScroll);
      const distance = Math.abs(destination - pos);
      if (distance < 2) return;
      snap = { from: pos, to: destination, started: performance.now(), duration: clamp(520 + Math.sqrt(distance) * 11, 620, 1150), direction };
      target = destination;
      run();
    }

    function goTo(y: number) {
      if (!isEnabled()) {
        window.scrollTo({ top: clamp(y, 0, maxScroll), behavior: "smooth" });
        return;
      }
      gesture += 1;
      held = gesture;
      snapGesture = gesture;
      const destination = clamp(y, 0, maxScroll);
      snap = undefined;
      snapTo(destination, destination >= pos ? 1 : -1);
    }

    /** Avanza `amount` px dentro de la sección o salta a la vecina si ya estamos en su borde. */
    function step(direction: number, amount: number) {
      if (!stops.length) return;
      if (snap) {
        if (direction === snap.direction || gesture === snapGesture) return;
        snap = undefined;
        target = pos;
      }

      const index = indexAt(target);
      const stop = stops[index];

      if (direction > 0) {
        if (target < stop.end - 1) {
          target = Math.min(stop.end, target + amount);
          if (target >= stop.end - 1) held = gesture;
          run();
          return;
        }
        const next = stops[index + 1];
        if (!next || held === gesture || accumulated < 28) return;
        held = snapGesture = gesture;
        snapTo(next.start, 1);
        return;
      }

      if (target > stop.start + 1) {
        target = Math.max(stop.start, target - amount);
        if (target <= stop.start + 1) held = gesture;
        run();
        return;
      }
      const previous = stops[index - 1];
      if (!previous || held === gesture || accumulated < 28) return;
      held = snapGesture = gesture;
      snapTo(previous.end, -1);
    }

    function hasNativeScroller(node: EventTarget | null, deltaY: number) {
      for (let element = node instanceof Element ? node : null; element && element !== document.body && element !== document.documentElement; element = element.parentElement) {
        if (!/(auto|scroll)/.test(getComputedStyle(element).overflowY) || element.scrollHeight <= element.clientHeight + 1) continue;
        const atTop = element.scrollTop <= 0;
        const atBottom = element.scrollTop + element.clientHeight >= element.scrollHeight - 1;
        if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) return true;
      }
      return false;
    }

    function onWheel(event: WheelEvent) {
      if (!isEnabled()) return;
      if (event.ctrlKey || event.defaultPrevented || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (hasNativeScroller(event.target, event.deltaY)) return;
      event.preventDefault();

      const now = performance.now();
      if (now - lastWheel > 80) { gesture += 1; accumulated = 0; }
      lastWheel = now;

      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      const delta = event.deltaY * unit;
      if (!delta) return;
      accumulated += Math.abs(delta);
      step(Math.sign(delta), Math.abs(delta));
    }

    function onKey(event: KeyboardEvent) {
      if (!isEnabled()) return;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const element = event.target instanceof Element ? event.target : null;
      if (element?.closest("input, select, textarea, [contenteditable='true'], [role='slider']")) return;

      let direction = 0;
      let amount = 0;
      switch (event.key) {
        case "PageDown": direction = 1; amount = window.innerHeight * 0.85; break;
        case "PageUp": direction = -1; amount = window.innerHeight * 0.85; break;
        case " ":
          if (element?.closest("button, a, summary")) return;
          direction = event.shiftKey ? -1 : 1;
          amount = window.innerHeight * 0.85;
          break;
        case "ArrowDown": direction = 1; amount = 100; break;
        case "ArrowUp": direction = -1; amount = 100; break;
        case "Home": event.preventDefault(); goTo(0); return;
        case "End": event.preventDefault(); goTo(maxScroll); return;
        default: return;
      }
      event.preventDefault();
      if (!event.repeat) { gesture += 1; accumulated = 0; }
      accumulated += 200;
      step(direction, amount);
    }

    function onClick(event: MouseEvent) {
      if (!isEnabled()) return;
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href^='#']") : null;
      if (!link || link.classList.contains("skip-link")) return;
      const id = decodeURIComponent(link.getAttribute("href")!.slice(1));
      const element = id ? document.getElementById(id) : null;
      if (id && !element) return;
      event.preventDefault();
      goTo(!id || id === "inicio" ? 0 : yFor(element!));
      history.replaceState(null, "", id ? `#${id}` : window.location.pathname);
    }

    function onScroll() {
      if (Math.abs(window.scrollY - written) <= 3) return;
      // Algo externo movió la página (barra de scroll, foco, buscar en la página…): lo adoptamos.
      cancelAnimationFrame(frame);
      frame = 0;
      snap = undefined;
      pos = target = written = window.scrollY;
    }

    controller = { goTo, yFor };
    const resize = new ResizeObserver(measure);
    resize.observe(root);
    sections.forEach(section => resize.observe(section));
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick);
    return () => {
      if (controller?.goTo === goTo) controller = null;
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick);
    };
  }, [region]);
}
