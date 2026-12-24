"use client";

import Image from "next/image";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { FiChevronLeft, FiChevronRight, FiMaximize2, FiPause, FiPlay, FiX } from "react-icons/fi";
import { useHydrated } from "@/components/useHydrated";
import styles from "./ProjectCarousel.module.css";

export type ProjectSlide = { src: string; label: string };

const AUTOPLAY_SECONDS = 5.5;
const wrap = (value: number, count: number) => ((value % count) + count) % count;

function Slide({ slide, name, index, count, position, sizes }: { slide: ProjectSlide; name: string; index: number; count: number; position: MotionValue<number>; sizes: string }) {
  // Distancia al centro por el camino corto, para que el ciclo no tenga costuras.
  const offset = useTransform(position, value => {
    const distance = wrap(index - value, count);
    return distance > count / 2 ? distance - count : distance;
  });
  const x = useTransform(offset, value => `${value * 103}%`);
  const rotateY = useTransform(offset, value => Math.max(-1, Math.min(1, value)) * -34);
  const scale = useTransform(offset, value => 1 - Math.min(1, Math.abs(value)) * 0.16);
  const opacity = useTransform(offset, value => 1 - Math.min(1, Math.abs(value)) * 0.55);
  const visibility = useTransform(offset, value => (Math.abs(value) < 1.2 ? "visible" : "hidden"));

  return (
    <motion.div className={styles.slide} style={{ x, rotateY, scale, opacity, visibility, transformPerspective: 1100 }}>
      <Image src={slide.src} alt="" fill sizes="120px" className={styles.backdrop} aria-hidden="true" />
      <Image src={slide.src} alt={`${name}: ${slide.label}`} fill sizes={sizes} className={styles.picture} draggable={false} />
    </motion.div>
  );
}

type StageProps = {
  name: string;
  slides: ProjectSlide[];
  position: MotionValue<number>;
  sizes: string;
  className: string;
  onGo: (target: number) => void;
  onTap?: () => void;
};

/** Lámina arrastrable. El gesto vertical se deja pasar para que la página siga haciendo scroll. */
function Stage({ name, slides, position, sizes, className, onGo, onTap }: StageProps) {
  const gesture = useRef<{ x: number; y: number; from: number; locked: boolean; lastX: number; time: number; speed: number } | null>(null);
  const many = slides.length > 1;
  const dragged = useRef(false);

  function down(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    dragged.current = false;
    position.stop();
    gesture.current = { x: event.clientX, y: event.clientY, from: position.get(), locked: false, lastX: event.clientX, time: event.timeStamp, speed: 0 };
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const current = gesture.current;
    if (!current || !many) return;
    const dx = event.clientX - current.x;
    if (!current.locked) {
      const dy = event.clientY - current.y;
      if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
      if (Math.abs(dy) > Math.abs(dx)) { gesture.current = null; onGo(Math.round(position.get())); return; }
      current.locked = true;
      dragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    current.speed = (event.clientX - current.lastX) / Math.max(1, event.timeStamp - current.time);
    current.lastX = event.clientX;
    current.time = event.timeStamp;
    const travel = Math.max(-1, Math.min(1, -dx / event.currentTarget.clientWidth));
    position.set(current.from + travel);
  }

  function up() {
    const current = gesture.current;
    gesture.current = null;
    if (!current) return;
    if (!current.locked) {
      onGo(Math.round(position.get()));
      return;
    }
    // Un golpe rápido basta para pasar de imagen aunque el recorrido sea corto.
    const flick = Math.abs(current.speed) > 0.35 ? -Math.sign(current.speed) * 0.45 : 0;
    const start = Math.round(current.from);
    onGo(Math.max(start - 1, Math.min(start + 1, Math.round(position.get() + flick))));
  }

  function cancel() {
    if (!gesture.current) return;
    gesture.current = null;
    onGo(Math.round(position.get()));
  }

  return (
    <div className={className} data-tap={onTap ? true : undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}
      // Se abre con `click` y no con `pointerup`: en táctil, el click posterior cerraría la ventana recién abierta.
      onClick={() => { if (!dragged.current) onTap?.(); }}>
      {slides.map((slide, index) => <Slide key={slide.src} slide={slide} name={name} index={index} count={slides.length} position={position} sizes={sizes} />)}
    </div>
  );
}

export default function ProjectCarousel({ name, slides, paused = false }: { name: string; slides: ProjectSlide[]; paused?: boolean }) {
  const count = slides.length;
  const many = count > 1;
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const inView = useInView(root, { amount: 0.5 });
  const hydrated = useHydrated();
  const reduced = Boolean(useReducedMotion());
  const position = useMotionValue(0);
  const progress = useMotionValue(0);
  const [target, setTarget] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const [open, setOpen] = useState(false);
  const index = wrap(target, count);

  const go = useCallback((next: number) => {
    setTarget(next);
    if (reduced) position.set(next);
    else animate(position, next, { type: "spring", stiffness: 240, damping: 30, mass: 0.7 });
  }, [position, reduced]);

  useEffect(() => { progress.set(0); }, [target, progress]);

  const running = many && playing && inView && !paused && !held && !open && !reduced;
  useEffect(() => {
    if (!running) return;
    const controls = animate(progress, 1, { duration: AUTOPLAY_SECONDS * (1 - progress.get()), ease: "linear", onComplete: () => go(target + 1) });
    return () => controls.stop();
  }, [running, target, progress, go]);

  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    // El motor de scroll por secciones ignora los eventos ya cancelados.
    const block = (event: WheelEvent) => { if (!event.ctrlKey) event.preventDefault(); };
    element.addEventListener("wheel", block, { passive: false });
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      element.removeEventListener("wheel", block);
      root.style.overflow = overflow;
    };
  }, [open]);

  function keys(event: KeyboardEvent) {
    if (!many) return;
    if (event.key === "ArrowLeft") go(target - 1);
    else if (event.key === "ArrowRight") go(target + 1);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  const arrows = (step: -1 | 1) => (
    <button type="button" className={styles.arrow} onClick={() => go(target + step)} aria-label={`${step < 0 ? "Imagen anterior" : "Imagen siguiente"} de ${name}`}>
      {step < 0 ? <FiChevronLeft aria-hidden="true" /> : <FiChevronRight aria-hidden="true" />}
    </button>
  );

  const controls = (
    <div className={styles.bar}>
      {many && arrows(-1)}
      <div className={styles.info}>
        <p className={styles.caption} aria-live={running ? "off" : "polite"}>
          <span>{slides[index].label}</span>
          {many && <em>{index + 1}/{count}</em>}
        </p>
        {many && (
          <div className={styles.segments}>
            {slides.map((slide, position) => (
              <button type="button" key={slide.src} aria-label={`Ver ${slide.label}`} aria-current={position === index ? "true" : undefined} onClick={() => go(target + position - index)}>
                <i><motion.b style={position === index ? { scaleX: running || progress.get() > 0 ? progress : 1 } : { scaleX: 0 }} /></i>
              </button>
            ))}
          </div>
        )}
      </div>
      {many && arrows(1)}
    </div>
  );

  return (
    <div
      ref={root}
      className={styles.carousel}
      role="group"
      aria-roledescription="carrusel"
      aria-label={`Imágenes de ${name}`}
      onKeyDown={keys}
      onPointerEnter={event => { if (event.pointerType === "mouse") setHeld(true); }}
      onPointerLeave={() => setHeld(false)}
    >
      <div className={styles.frame}>
        <Stage name={name} slides={slides} position={position} sizes="(max-width: 800px) 100vw, 55vw" className={styles.stage} onGo={go} onTap={() => setOpen(true)} />
        <div className={styles.tools}>
          {many && !(hydrated && reduced) && (
            <button type="button" onClick={() => setPlaying(value => !value)} aria-label={`${playing ? "Pausar" : "Reanudar"} reproducción automática de ${name}`}>
              {playing ? <FiPause aria-hidden="true" /> : <FiPlay aria-hidden="true" />}
            </button>
          )}
          <button type="button" onClick={() => setOpen(true)} aria-label={`Ampliar imágenes de ${name}`}><FiMaximize2 aria-hidden="true" /></button>
        </div>
      </div>
      {controls}
      {open && createPortal(
        <dialog ref={dialog} className={styles.lightbox} aria-label={`${name}, vista ampliada`} onClose={() => setOpen(false)} onKeyDown={keys} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
          <div className={styles.lightboxBody}>
            <header>
              <strong>{name}</strong>
              <button type="button" onClick={() => dialog.current?.close()} aria-label="Cerrar vista ampliada" autoFocus><FiX aria-hidden="true" /></button>
            </header>
            <Stage name={name} slides={slides} position={position} sizes="100vw" className={`${styles.stage} ${styles.lightboxStage}`} onGo={go} />
            {controls}
          </div>
        </dialog>,
        document.body,
      )}
    </div>
  );
}
