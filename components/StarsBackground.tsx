"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";

// Capas inspiradas en Stars Background de Animate UI:
// https://animate-ui.com/docs/backgrounds/stars
function createStars(seed: number, count: number) {
  let value = seed;
  const random = () => { value = (value * 16807) % 2147483647; return (value - 1) / 2147483646; };
  return Array.from({ length: count }, () => ({ x: random() * 1600, y: random() * 1000, opacity: 0.25 + random() * 0.65 }));
}

const layers = [
  { stars: createStars(1347, 115), radius: 0.8, name: "distant" },
  { stars: createStars(7273, 42), radius: 1.4, name: "middle" },
  { stars: createStars(9271, 12), radius: 2, name: "near" },
];

export default function StarsBackground() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reducedMotion = useReducedMotion();
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const update = () => setPageVisible(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  return <div ref={ref} className="space-stars" data-playing={inView && pageVisible && !reducedMotion} aria-hidden="true">
    {layers.map(layer => <svg key={layer.name} className={`space-stars-layer space-stars-${layer.name}`} viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
      {layer.stars.map((star, index) => <circle key={index} cx={star.x} cy={star.y} r={layer.radius} opacity={star.opacity} />)}
    </svg>)}
    <span className="space-shooting-star" />
  </div>;
}
