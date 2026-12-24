"use client";

import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect } from "react";
import { technologies } from "@/components/tech";

/** `depth` define cuánto se desplaza cada ficha: más alto = más cerca de la cámara. */
const chips = [
  { name: "React", left: "56%", top: "17%", depth: 1.3 },
  { name: "TypeScript", left: "87%", top: "24%", depth: 0.7 },
  { name: "Python", left: "58%", top: "74%", depth: 0.9 },
  { name: "Next.js", left: "85%", top: "71%", depth: 1.6 },
  { name: "Django", left: "72%", top: "84%", depth: 0.55 },
];

function Chip({ chip, index, x, y, scroll, reduced }: { chip: (typeof chips)[number]; index: number; x: MotionValue<number>; y: MotionValue<number>; scroll: MotionValue<number>; reduced: boolean }) {
  const technology = technologies[chip.name];
  const Icon = technology.icon;
  const moveX = useTransform(x, value => value * 34 * chip.depth);
  const moveY = useTransform([y, scroll], ([py, sy]: number[]) => py * 24 * chip.depth - sy * 0.22 * chip.depth);
  const rotateY = useTransform(x, value => value * 24);
  const rotateX = useTransform(y, value => value * -20);

  return (
    <motion.div className="hero-chip" style={{ left: chip.left, top: chip.top, ...(reduced ? {} : { x: moveX, y: moveY, rotateX, rotateY, transformPerspective: 700 }) }}>
      <motion.span
        initial={{ opacity: 0, scale: 0.3 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 140, damping: 13, delay: 0.7 + index * 0.13 }}
      >
        <span style={{ animationDelay: `${index * -1.4}s`, scale: String(0.82 + chip.depth * 0.16) }}>
          <Icon style={{ color: technology.color }} />
          {chip.name}
        </span>
      </motion.span>
    </motion.div>
  );
}

export default function HeroChips() {
  const reduced = Boolean(useReducedMotion());
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, { stiffness: 60, damping: 16 });
  const y = useSpring(pointerY, { stiffness: 60, damping: 16 });
  const { scrollY } = useScroll();

  useEffect(() => {
    const move = (event: PointerEvent) => {
      pointerX.set((event.clientX / window.innerWidth) * 2 - 1);
      pointerY.set((event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [pointerX, pointerY]);

  return (
    <div className="hero-chips" aria-hidden="true">
      {chips.map((chip, index) => <Chip key={chip.name} chip={chip} index={index} x={x} y={y} scroll={scrollY} reduced={reduced} />)}
    </div>
  );
}
