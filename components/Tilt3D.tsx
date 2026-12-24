"use client";

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useRef, type MouseEvent, type ReactNode } from "react";

type Tilt3DProps = {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  scaleOnHover?: number;
};

/**
 * Contenedor 3D interactivo con perspectiva real, inclinación suavizada por resorte
 * y reflejo especular que sigue al cursor. En dispositivos táctiles o con movimiento reducido
 * permanece estático para no interferir con el scroll.
 */
export default function Tilt3D({
  children,
  className = "",
  maxTilt = 9,
  glare = true,
  scaleOnHover = 1.015,
}: Tilt3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawScale = useMotionValue(1);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacity = useMotionValue(0);

  const springConfig = { stiffness: 220, damping: 24, mass: 0.5 };
  const rotateX = useSpring(rawRotateX, springConfig);
  const rotateY = useSpring(rawRotateY, springConfig);
  const scale = useSpring(rawScale, springConfig);
  const smoothGlareOpacity = useSpring(glareOpacity, { stiffness: 180, damping: 26 });

  const glareBg = useMotionTemplate`radial-gradient(420px circle at ${glareX}% ${glareY}%, rgba(145, 206, 255, 0.24), rgba(130, 110, 255, 0.08) 42%, transparent 72%)`;

  function handleMove(event: MouseEvent<HTMLDivElement>) {
    if (reduced || !ref.current) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const rect = ref.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    rawRotateY.set((px - 0.5) * maxTilt * 2);
    rawRotateX.set((0.5 - py) * maxTilt * 2);
    rawScale.set(scaleOnHover);
    glareX.set(px * 100);
    glareY.set(py * 100);
    glareOpacity.set(1);
  }

  function handleLeave() {
    rawRotateX.set(0);
    rawRotateY.set(0);
    rawScale.set(1);
    glareOpacity.set(0);
  }

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={ref}
      className={`tilt3d-stage ${className}`}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      <motion.div
        className="tilt3d-body"
        style={{
          rotateX,
          rotateY,
          scale,
          transformStyle: "preserve-3d",
        }}
      >
        {children}
        {glare && (
          <motion.div
            className="tilt3d-glare"
            aria-hidden="true"
            style={{
              background: glareBg,
              opacity: smoothGlareOpacity,
            }}
          />
        )}
      </motion.div>
    </div>
  );
}
