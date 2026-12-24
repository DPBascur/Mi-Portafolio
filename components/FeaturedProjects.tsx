"use client";

import Image from "next/image";
import Link from "next/link";
import { cubicBezier, motion, useMotionTemplate, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef, useState, ViewTransition, type ReactNode } from "react";
import { FiArrowUpRight } from "react-icons/fi";
import { projects, type Project } from "@/lib/projects";
import ProjectCarousel from "@/components/ProjectCarousel";
import { scrollToY } from "@/components/galaxy/useSectionScroll";
import { useHydrated } from "@/components/useHydrated";
import styles from "./FeaturedProjects.module.css";

/**
 * Las tres franjas inclinadas del boceto: la 1 se despliega hacia la derecha, la 2 hacia abajo
 * y la 3 hacia la izquierda. Cada proyecto "se desliga" de su franja siguiendo esa flecha,
 * cambiando de plano 3D mientras el anterior retrocede en profundidad.
 */
const directions = ["right", "down", "left"] as const;
type Direction = (typeof directions)[number];

const vectors: Record<Direction, [number, number]> = { right: [1, 0], down: [0, 1], left: [-1, 0] };

const SLANT = 12;
const HALF_WINDOW = 0.1;
const firstCheckpoint = 0.1;
const lastCheckpoint = 0.88;
const wipeEase = cubicBezier(0.65, 0, 0.35, 1);

type Point = [(reach: number) => number, (reach: number) => number];
const zero = () => 0;
const full = () => 100;
/** Polígono del recorte en % y los dos vértices que forman el borde luminoso. */
const shapes: Record<Direction, { points: Point[]; edge: [number, number] }> = {
  right: { points: [[zero, zero], [v => v, zero], [v => v - SLANT, full], [zero, full]], edge: [1, 2] },
  left: { points: [[v => 100 - v + SLANT, zero], [full, zero], [full, full], [v => 100 - v, full]], edge: [0, 3] },
  down: { points: [[zero, zero], [full, zero], [full, v => v], [zero, v => v - SLANT * 0.8]], edge: [3, 2] },
};

function useShift(enter: MotionValue<number>, leave: MotionValue<number>, from: [number, number], toward: [number, number], amount: number) {
  const x = useTransform([enter, leave], ([e, l]: number[]) => `${(e - 1) * from[0] * amount + l * toward[0] * amount * 0.5}%`);
  const y = useTransform([enter, leave], ([e, l]: number[]) => `${(e - 1) * from[1] * amount + l * toward[1] * amount * 0.5}%`);
  return { x, y };
}

type PanelProps = {
  project: Project;
  index: number;
  count: number;
  progress: MotionValue<number>;
  active: boolean;
  reduced: boolean;
  renderTechnology: (name: string) => ReactNode;
};

function ProjectPanel({ project, index, count, progress, active, reduced, renderTechnology }: PanelProps) {
  const direction = directions[index % directions.length];
  const nextDirection = directions[(index + 1) % directions.length];
  const vector = vectors[direction];
  const nextVector = vectors[nextDirection];
  const hydrated = useHydrated();
  const segment = 1 / (count - 1);
  const first = index === 0;
  const last = index === count - 1;

  const enter = useTransform(
    progress,
    first ? [0, 1] : [(index - 0.5) * segment - HALF_WINDOW, (index - 0.5) * segment + HALF_WINDOW],
    first ? [1, 1] : [0, 1],
    { clamp: true, ease: wipeEase },
  );
  const leave = useTransform(
    progress,
    last ? [0, 1] : [(index + 0.5) * segment - HALF_WINDOW, (index + 0.5) * segment + HALF_WINDOW],
    last ? [0, 0] : [0, 1],
    { clamp: true, ease: wipeEase },
  );

  const reach = useTransform(enter, [0, 1], [0, 100 + SLANT]);
  const shape = shapes[direction];
  const p0x = useTransform(reach, shape.points[0][0]);
  const p0y = useTransform(reach, shape.points[0][1]);
  const p1x = useTransform(reach, shape.points[1][0]);
  const p1y = useTransform(reach, shape.points[1][1]);
  const p2x = useTransform(reach, shape.points[2][0]);
  const p2y = useTransform(reach, shape.points[2][1]);
  const p3x = useTransform(reach, shape.points[3][0]);
  const p3y = useTransform(reach, shape.points[3][1]);
  const xs = [p0x, p1x, p2x, p3x];
  const ys = [p0y, p1y, p2y, p3y];
  const clip = useMotionTemplate`polygon(${p0x}% ${p0y}%, ${p1x}% ${p1y}%, ${p2x}% ${p2y}%, ${p3x}% ${p3y}%)`;
  const [edgeA, edgeB] = shape.edge;
  const edgeOpacity = useTransform(enter, [0, 0.03, 0.97, 1], [0, 1, 1, 0]);

  const gallery = useShift(enter, leave, vector, nextVector, 10);
  const copy = useShift(enter, leave, vector, nextVector, 20);
  // Cambio de plano 3D: el panel saliente retrocede e inclina en perspectiva mientras el entrante corta limpio en primer plano
  const scale = useTransform(leave, [0, 1], [1, 0.9]);
  const rotateX = useTransform(leave, value => (nextDirection === "down" ? -value * 7 : 0));
  const rotateY = useTransform(leave, value => (nextDirection === "left" ? value * 8 : nextDirection === "right" ? -value * 8 : 0));
  const opacity = useTransform(leave, [0, 1], [1, 0.16]);
  const filter = useTransform(leave, value => `blur(${value * 6}px)`);

  return (
    <div className={styles.panel} style={{ zIndex: index + 1 }} inert={!active} aria-hidden={!active}>
      <motion.article
        className={styles.widget}
        aria-labelledby={`featured-title-${project.slug}`}
        data-direction={direction}
        style={reduced ? { opacity: active ? 1 : 0 } : { clipPath: clip, scale, rotateX, rotateY, opacity, filter, transformPerspective: 1300 }}
      >
        <motion.div className={styles.galleryWrap} style={reduced ? undefined : gallery}>
          <ViewTransition name={active ? `cover-${project.slug}` : undefined} share="morph" default="none">
            <div className={styles.gallery}>
              <ProjectCarousel name={project.name} slides={project.slides} paused={!active} />
            </div>
          </ViewTransition>
        </motion.div>
        <motion.div className={styles.copy} style={reduced ? undefined : copy}>
          <span className={styles.kicker}>{String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
          <ViewTransition name={active ? `title-${project.slug}` : undefined} share="morph" default="none">
            <h3 id={`featured-title-${project.slug}`}>{project.name}</h3>
          </ViewTransition>
          <p>{project.description}</p>
          <div className="tags">{project.tags.map(renderTechnology)}</div>
          <div className={styles.links}>
            <Link href={`/proyectos/${project.slug}`} transitionTypes={["nav-forward"]}>Ver proyecto <FiArrowUpRight aria-hidden="true" /></Link>
            <a href={project.github} target="_blank" rel="noopener noreferrer">Ver código <FiArrowUpRight aria-hidden="true" /></a>
            {project.demo && <a href={project.demo} target="_blank" rel="noopener noreferrer">Ver demo <FiArrowUpRight aria-hidden="true" /></a>}
          </div>
        </motion.div>
      </motion.article>
      {!(hydrated && reduced) && (
        <motion.svg className={styles.edge} style={{ opacity: edgeOpacity }} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <motion.line x1={xs[edgeA]} y1={ys[edgeA]} x2={xs[edgeB]} y2={ys[edgeB]} />
        </motion.svg>
      )}
    </div>
  );
}

export default function FeaturedProjects({ renderTechnology }: { renderTechnology: (name: string) => ReactNode }) {
  const [selected, setSelected] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const reduced = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({
    target: stage,
    offset: [`start ${firstCheckpoint}`, `end ${lastCheckpoint}`],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 150, damping: 28, mass: 0.35, restDelta: 0.0004 });
  const progress = reduced ? scrollYProgress : smooth;
  const count = projects.length;

  useMotionValueEvent(scrollYProgress, "change", value => {
    setSelected(Math.round(Math.min(1, Math.max(0, value)) * (count - 1)));
  });

  function goToProject(index: number) {
    const bounds = stage.current?.getBoundingClientRect();
    if (!bounds) return;
    // Mantiene el panel elegido y el siguiente gesto de la rueda sobre la misma línea de tiempo.
    const start = bounds.top + window.scrollY - window.innerHeight * firstCheckpoint;
    const end = bounds.bottom + window.scrollY - window.innerHeight * lastCheckpoint;
    scrollToY(start + (end - start) * index / (count - 1));
  }

  return (
    <div className={styles.stage} ref={stage}>
      <div className={`${styles.board} glow-board`} data-selected={directions[selected % directions.length]}>
        <div className={styles.previews} aria-label="Proyectos destacados" role="group">
          {projects.map((item, index) => {
            const direction = directions[index % directions.length];
            return (
              <div className={styles.preview} data-direction={direction} key={item.slug}>
                <div className={styles.art} aria-hidden="true">
                  <div className={styles.photo}>
                    <Image src={item.slides[0].src} alt="" fill sizes="(max-width: 700px) 85vw, 55vw" />
                  </div>
                </div>
                <button
                  className={styles.trigger}
                  type="button"
                  aria-pressed={selected === index}
                  aria-controls="featured-project-detail"
                  onClick={() => goToProject(index)}
                >
                  <span className={styles.label}>
                    <span className={styles.number} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                    <span className={styles.name}>{item.name}</span>
                  </span>
                </button>
              </div>
            );
          })}
          <motion.span className={styles.progress} style={{ scaleX: progress }} aria-hidden="true" />
        </div>

        <div className={styles.details} id="featured-project-detail">
          {projects.map((item, index) => (
            <ProjectPanel
              key={item.slug}
              project={item}
              index={index}
              count={count}
              progress={progress}
              active={selected === index}
              reduced={reduced}
              renderTechnology={renderTechnology}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
