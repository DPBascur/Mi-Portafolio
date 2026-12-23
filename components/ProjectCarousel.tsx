"use client";

import Image from "next/image";
import { useState } from "react";
import { useReducedMotion } from "motion/react";
import { FiPause, FiPlay } from "react-icons/fi";
import Carousel from "@/components/react-bits/Carousel";

export type ProjectSlide = { src: string; label: string; position?: string; scale?: number };

export default function ProjectCarousel({ name, slides, paused = false }: { name: string; slides: ProjectSlide[]; number: number; paused?: boolean }) {
  const [playing, setPlaying] = useState(true);
  const reducedMotion = useReducedMotion();
  if (slides.length === 1) {
    return <div className="project-visual project-single"><Image src={slides[0].src} alt={`${name}: ${slides[0].label}`} fill sizes="(max-width: 800px) 100vw, 55vw" className="project-image" /></div>;
  }

  return <div className="project-visual project-gallery" aria-label={`Galería de ${name}`}>
    <Carousel
      items={slides.map(slide => <div className="gallery-slide" key={slide.src}><Image src={slide.src} alt={`${name}: ${slide.label}`} fill sizes="(max-width: 800px) 100vw, 55vw" className="gallery-image" /><span className="gallery-slide-label">{slide.label}</span></div>)}
      baseWidth="100%" aspectRatio={1.4} effect="fade" frame={false} radius={0}
      indicator="counter" arrows loop draggable autoplay={playing && !paused && !reducedMotion} autoplayDelay={6500} pauseOnHover
      className="project-bits-carousel"
    />
    {!reducedMotion && <button type="button" className="gallery-autoplay" onClick={() => setPlaying(value => !value)} aria-label={`${playing ? "Pausar" : "Reanudar"} reproducción automática de ${name}`} title={playing ? "Pausar reproducción" : "Reanudar reproducción"}>{playing ? <FiPause aria-hidden="true" /> : <FiPlay aria-hidden="true" />}</button>}
  </div>;
}
