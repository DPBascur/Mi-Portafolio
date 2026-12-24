"use client";

import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";
import Tilt3D from "@/components/Tilt3D";

/** Entrada en perspectiva al aparecer en pantalla. */
export function Rise({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 46, rotateX: -16, transformPerspective: 1000 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0, transformPerspective: 1000 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 95, damping: 18, delay }}
    >
      {children}
    </motion.div>
  );
}

/** La portada empieza recostada y se endereza con el scroll; además sigue al cursor. */
export function CaseCover({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 95%", "start 25%"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 110, damping: 24 });
  const rotateX = useTransform(smooth, [0, 1], [13, 0]);
  const scale = useTransform(smooth, [0, 1], [0.93, 1]);

  return (
    <div ref={ref} className="case-cover-stage">
      <motion.div style={reduced ? undefined : { rotateX, scale, transformPerspective: 1400 }}>
        <Tilt3D maxTilt={4} scaleOnHover={1.008}>{children}</Tilt3D>
      </motion.div>
    </div>
  );
}

/** Nebulosas en deriva y barra de lectura. */
export function CaseBackdrop() {
  const { scrollYProgress } = useScroll();
  return (
    <>
      <motion.div className="case-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />
      <div className="case-sky" aria-hidden="true"><i /><i /><i /></div>
    </>
  );
}
