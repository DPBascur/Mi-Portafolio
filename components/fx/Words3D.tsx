"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import { Fragment } from "react";

type Words3DProps = {
  text: string;
  by?: "word" | "letter";
  delay?: number;
  className?: string;
  /** Anima al montar en vez de esperar a que entre en pantalla. */
  immediate?: boolean;
};

/** Texto que se levanta en perspectiva, palabra a palabra o letra a letra. */
export default function Words3D({ text, by = "word", delay = 0, className = "", immediate = false }: Words3DProps) {
  const reduced = useReducedMotion();
  const words = text.split(" ");
  const container: Variants = { hidden: {}, show: { transition: { delayChildren: reduced ? 0 : delay, staggerChildren: reduced ? 0 : by === "letter" ? 0.045 : 0.09 } } };
  const part: Variants = {
    hidden: { opacity: 0, y: "0.6em", rotateX: -88, z: -60 },
    show: { opacity: 1, y: "0em", rotateX: 0, z: 0, transition: reduced ? { duration: 0 } : { type: "spring", stiffness: 130, damping: 15, mass: 0.8 } },
  };

  return (
    <motion.span
      className={`words3d ${className}`}
      variants={container}
      initial="hidden"
      {...(immediate ? { animate: "show" } : { whileInView: "show", viewport: { once: true, amount: 0.3 } })}
    >
      {words.map((word, index) => (
        <Fragment key={index}>
          <span className="words3d-word">
            {(by === "letter" ? [...word] : [word]).map((piece, position) => (
              <motion.span key={position} className="words3d-part" variants={part}>{piece}</motion.span>
            ))}
          </span>
          {index < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </motion.span>
  );
}
