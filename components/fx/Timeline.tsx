"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useRef } from "react";

const steps = [
  { when: "2022 — Actualidad", what: "Ingeniería Civil en Informática, mención en Desarrollo de Software · Universidad Católica de Temuco." },
  { when: "2026 · Práctica en Coca-Cola Embonor", what: "Soporte TI y automatización de procesos con Excel y VBA." },
  { when: "2026 · Trabajo de título", what: "Operix: visión artificial aplicada al análisis preventivo de riesgos." },
];

/** Trayectoria con una línea que se dibuja a medida que se avanza. */
export default function Timeline() {
  const ref = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 92%", "end 55%"] });
  const draw = useSpring(scrollYProgress, { stiffness: 90, damping: 22 });

  return (
    <ol className="timeline" ref={ref}>
      <motion.span className="timeline-line" style={{ scaleY: reduced ? 1 : draw }} aria-hidden="true" />
      {steps.map((step, index) => (
        <motion.li
          key={step.when}
          initial={{ opacity: 0, x: 46, rotateY: 24, transformPerspective: 900 }}
          whileInView={{ opacity: 1, x: 0, rotateY: 0, transformPerspective: 900 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 110, damping: 18, delay: index * 0.09 }}
        >
          <motion.i
            aria-hidden="true"
            initial={{ scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 14, delay: 0.2 + index * 0.09 }}
          />
          <strong>{step.when}</strong>
          <span>{step.what}</span>
        </motion.li>
      ))}
    </ol>
  );
}
