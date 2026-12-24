"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useState } from "react";

/** Halo de luz y anillo que siguen al ratón; crecen sobre elementos interactivos. */
export default function CursorGlow() {
  const reduced = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [hot, setHot] = useState(false);
  const x = useMotionValue(-600);
  const y = useMotionValue(-600);
  const glowX = useSpring(x, { stiffness: 90, damping: 22, mass: 0.6 });
  const glowY = useSpring(y, { stiffness: 90, damping: 22, mass: 0.6 });
  const ringX = useSpring(x, { stiffness: 420, damping: 32, mass: 0.35 });
  const ringY = useSpring(y, { stiffness: 420, damping: 32, mass: 0.35 });

  useEffect(() => {
    const media = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setEnabled(media.matches);
    sync();
    media.addEventListener("change", sync);
    const move = (event: PointerEvent) => { x.set(event.clientX); y.set(event.clientY); };
    const over = (event: Event) => setHot(event.target instanceof Element && Boolean(event.target.closest("a, button, input, select, [data-hot]")));
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerover", over, { passive: true });
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", over);
    };
  }, [x, y]);

  if (!enabled || reduced) return null;

  return (
    <div aria-hidden="true">
      <motion.div className="cursor-glow" style={{ x: glowX, y: glowY }} />
      <motion.div className="cursor-ring" data-hot={hot} style={{ x: ringX, y: ringY }} />
    </div>
  );
}
