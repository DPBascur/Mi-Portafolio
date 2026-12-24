"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { FiCheck, FiCopy } from "react-icons/fi";

const sparks = Array.from({ length: 14 }, (_, index) => {
  const angle = (index / 14) * Math.PI * 2;
  const reach = 42 + (index % 3) * 16;
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
});

/** Copia el correo y lanza un destello de confirmación. */
export default function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      window.prompt("Copia este correo:", email);
    }
  }

  return (
    <span className="copy-email">
      <button type="button" onClick={copy}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={String(copied)} initial={{ rotateX: -90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} exit={{ rotateX: 90, opacity: 0 }} transition={{ duration: reduced ? 0 : 0.18 }}>
            {copied ? <><FiCheck aria-hidden="true" /> Correo copiado</> : <><FiCopy aria-hidden="true" /> Copiar correo</>}
          </motion.span>
        </AnimatePresence>
      </button>
      <span className="sr-only" role="status">{copied ? "Correo copiado al portapapeles" : ""}</span>
      {copied && !reduced && sparks.map((spark, index) => (
        <motion.i key={index} aria-hidden="true" initial={{ x: 0, y: 0, scale: 1, opacity: 1 }} animate={{ x: spark.x, y: spark.y, scale: 0, opacity: 0 }} transition={{ duration: 0.75, ease: "easeOut" }} />
      ))}
    </span>
  );
}
