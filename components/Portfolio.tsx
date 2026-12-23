"use client";

import Image from "next/image";
import Link from "next/link";
import { projects } from "@/lib/projects";
import { FiArrowDown, FiArrowUpRight, FiCode, FiFileText, FiHome, FiMail, FiUser } from "react-icons/fi";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { SiReact, SiNextdotjs, SiTypescript, SiJavascript, SiTailwindcss, SiExpo, SiNodedotjs, SiDjango, SiPostgresql, SiSqlite, SiPython, SiOpencv, SiPytorch, SiOnnx, SiUltralytics, SiDocker, SiNginx, SiLinux, SiGit, SiFfmpeg } from "react-icons/si";
import { TbPlugConnected } from "react-icons/tb";
import type { IconType } from "react-icons";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";
import BlurText from "@/components/react-bits/BlurText";
import SiteNav from "@/components/SiteNav";
import ProjectCarousel from "@/components/ProjectCarousel";
import Dock from "@/components/react-bits/Dock";
import ShinyText from "@/components/react-bits/ShinyText";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import { StarsBackground } from "@/components/aceternity/StarsBackground";
import GitHubProjects from "@/components/GitHubProjects";

const technologies: Record<string, { icon: IconType; color: string }> = {
  "React": { icon: SiReact, color: "#61dafb" }, "React Native": { icon: SiReact, color: "#61dafb" },
  "Next.js": { icon: SiNextdotjs, color: "#ffffff" }, "TypeScript": { icon: SiTypescript, color: "#4c9be8" },
  "JavaScript": { icon: SiJavascript, color: "#f7df1e" }, "Tailwind CSS": { icon: SiTailwindcss, color: "#38bdf8" },
  "NativeWind": { icon: SiTailwindcss, color: "#38bdf8" }, "Expo": { icon: SiExpo, color: "#e9eaf1" },
  "Node.js": { icon: SiNodedotjs, color: "#83cd29" }, "Django": { icon: SiDjango, color: "#60c69e" },
  "PostgreSQL": { icon: SiPostgresql, color: "#76b5e6" }, "SQLite": { icon: SiSqlite, color: "#72bfdf" },
  "PostGIS": { icon: SiPostgresql, color: "#76b5e6" },
  "Python": { icon: SiPython, color: "#ffd343" }, "OpenCV": { icon: SiOpencv, color: "#74a5ff" },
  "YOLO": { icon: SiUltralytics, color: "#79a7ff" }, "PyTorch": { icon: SiPytorch, color: "#ff7458" },
  "ONNX Runtime": { icon: SiOnnx, color: "#a3b9ff" }, "FFmpeg": { icon: SiFfmpeg, color: "#86d869" },
  "Docker": { icon: SiDocker, color: "#49b3fa" }, "Nginx": { icon: SiNginx, color: "#52cf81" },
  "Linux": { icon: SiLinux, color: "#f6cd5d" }, "Git": { icon: SiGit, color: "#ff816d" },
  "WebSocket": { icon: TbPlugConnected, color: "#a7c7ff" },
};

function Technology({ name }: { name: string }) {
  const technology = technologies[name];
  if (!technology) return <span className="tech-chip">{name}</span>;
  const Icon = technology.icon;
  return <span className="tech-chip"><Icon aria-hidden="true" style={{ color: technology.color }} />{name}</span>;
}

const skills = [
  { title: "Interfaces", items: ["React", "Next.js", "TypeScript", "JavaScript", "Tailwind CSS"] },
  { title: "Aplicaciones móviles", items: ["React Native", "Expo", "NativeWind"] },
  { title: "Lógica y datos", items: ["Node.js", "Django", "PostgreSQL", "PostGIS", "SQLite", "WebSocket"] },
  { title: "Visión artificial", items: ["Python", "OpenCV", "YOLO", "PyTorch", "ONNX Runtime"] },
  { title: "Infraestructura", items: ["Docker", "Nginx", "Linux", "Git", "FFmpeg"] },
];

function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reducedMotion = useReducedMotion();
  return <motion.div className={className} initial={reducedMotion ? false : { opacity: 0, y: 64, scale: 0.985 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.95, delay: reducedMotion ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
}

function StarBackdrop() {
  return <div className="space-stars" aria-hidden="true"><StarsBackground starDensity={0.00016} allStarsTwinkle={false} twinkleProbability={0} /></div>;
}

function AboutPortrait() {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [-28, 28]);
  return <div className="about-photo" ref={ref}><motion.div className="portrait-motion" style={reducedMotion ? undefined : { y }}><Image src="/Daniel.PNG" alt="Daniel Peña Bascur" fill sizes="(max-width: 800px) 100vw, 40vw" className="portrait" /></motion.div></div>;
}

export default function Portfolio() {
  const { scrollYProgress } = useScroll();
  const scrollProgress = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  return (
    <div className="site-shell">
      <motion.div className="scroll-progress" style={{ scaleX: scrollProgress }} aria-hidden="true" />
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <SiteNav />

      <main id="contenido">
        <section id="inicio" className="hero section-wrap">
          <div className="hero-aurora" aria-hidden="true" />
          <StarBackdrop />
          <div className="hero-logo" aria-hidden="true"><div className="logo-art"><Image src="/logo-dpbascur.png" alt="" fill sizes="(max-width: 800px) 80vw, 50vw" priority /><Image src="/logo-dpbascur.png" alt="" fill sizes="(max-width: 800px) 80vw, 50vw" className="logo-wordmark-original" /></div></div>
          <Reveal className="hero-copy">
            <h1>Ideas que toman <ShinyText text="forma digital." color="#67b8ff" shineColor="#ffffff" speed={3} delay={2} /></h1>
            <p className="hero-description">Hola, soy Daniel Peña Bascur. Creo experiencias web y móviles donde el diseño y la tecnología trabajan juntos.</p>
            <div className="hero-actions"><a className="button button-primary" href="#proyectos">Explorar proyectos <FiArrowUpRight /></a><a className="button button-secondary" href="/CV_DanielBascur.pdf" download>Descargar CV <FiArrowDown /></a></div>
          </Reveal>
        </section>

        <section id="proyectos" className="section-wrap projects-section"><div className="orbit-line" aria-hidden="true" />
          <StarBackdrop />
          <Reveal className="section-heading"><div><h2>Proyectos que <em>conectan.</em></h2></div><p>Ideas convertidas en experiencias digitales útiles, desde aplicaciones móviles hasta sistemas en tiempo real.</p></Reveal>
          <div className="project-list">
            {projects.map((project, index) => <Reveal key={project.name} delay={index * 0.08}><SpotlightCard className="project-card" spotlightColor="#1685ff" intensity={0.18} borderGlow={0.45}>
              <ProjectCarousel name={project.name} slides={project.slides} number={index} />
              <div className="project-info"><h3>{project.name}</h3><p>{project.description}</p><div className="tags">{project.tags.map(tag => <Technology key={tag} name={tag} />)}</div><div className="project-links"><Link href={`/proyectos/${project.slug}`}>Ver proyecto <FiArrowUpRight /></Link><a href={project.github} target="_blank" rel="noopener noreferrer">Ver código <FiArrowUpRight /></a>{project.demo && <a href={project.demo} target="_blank" rel="noopener noreferrer">Ver demo <FiArrowUpRight /></a>}</div></div>
            </SpotlightCard></Reveal>)}
          </div>
          <Reveal><GitHubProjects /></Reveal>
        </section>

        <section id="sobre-mi" className="about-section"><StarBackdrop /><Reveal className="section-wrap about-grid"><AboutPortrait /><div className="about-copy"><h2>Curiosidad que se convierte en <em>código.</em></h2><BlurText text="Me gusta construir cosas que resuelven problemas reales." className="about-lead" delay={70} /><p>Soy estudiante de último año de Ingeniería Civil en Informática, mención en Desarrollo de Software, y me apasiona crear aplicaciones web y móviles. Disfruto transformar ideas en productos funcionales, cuidando tanto la experiencia de las personas como los detalles técnicos.</p><div className="about-journey"><div><strong>2022 — Actualidad</strong><span>Ingeniería Civil en Informática, mención en Desarrollo de Software · Universidad Católica de Temuco.</span></div><div><strong>2026 · Práctica en Coca-Cola Embonor</strong><span>Soporte TI y automatización de procesos con Excel y VBA.</span></div><div><strong>2026 · Trabajo de título</strong><span>Operix: visión artificial aplicada al análisis preventivo de riesgos.</span></div></div><a className="text-link" href="#contacto">Conversemos sobre tu próximo proyecto <FiArrowUpRight /></a></div></Reveal></section>

        <section id="habilidades" className="section-wrap skills-section"><div className="orbit-line orbit-line-skills" aria-hidden="true" /><StarBackdrop /><Reveal className="section-heading"><div><h2>De la idea a la <em>acción.</em></h2></div><p>Tecnologías y herramientas que utilizo para diseñar, desarrollar y poner en marcha proyectos.</p></Reveal><div className="skills-list">{skills.map((skill, index) => <Reveal className="skill-row" key={skill.title} delay={index * 0.08}><h3>{skill.title}</h3><div className="skill-items">{skill.items.map(item => <Technology key={item} name={item} />)}</div><FiArrowUpRight aria-hidden="true" /></Reveal>)}</div></section>

        <section id="contacto" className="contact-section"><Reveal className="section-wrap contact-inner"><h2>Hagamos algo <em>extraordinario.</em></h2><p>Siempre hay espacio para una buena conversación. Cuéntame qué tienes en mente.</p><a className="contact-email" href="mailto:dpbascur.dev@gmail.com">dpbascur.dev@gmail.com <FiArrowUpRight /></a><div className="contact-links"><a href="https://github.com/DPBascur" target="_blank" rel="noopener noreferrer">GitHub <FiArrowUpRight /></a><a href="https://www.linkedin.com/in/daniel-felipe-pe%C3%B1a-bascur-0ba014384/" target="_blank" rel="noopener noreferrer">LinkedIn <FiArrowUpRight /></a><a href="tel:+56992940729">+56 9 9294 0729</a></div></Reveal></section>
      </main>
      <footer className="section-wrap footer"><span>© {new Date().getFullYear()} DANIEL PEÑA BASCUR</span><span>HECHO CON CURIOSIDAD EN TEMUCO, CHILE</span><a href="#inicio">VOLVER ARRIBA ↑</a></footer>
      <Dock items={[{ icon: <FiHome />, label: "Inicio", onClick: () => go("inicio") }, { icon: <FiCode />, label: "Proyectos", onClick: () => go("proyectos") }, { icon: <FiUser />, label: "Sobre mí", onClick: () => go("sobre-mi") }, { icon: <FiMail />, label: "Contacto", onClick: () => go("contacto") }, { icon: <FiFileText />, label: "Descargar CV", onClick: () => { window.location.href = "/CV_DanielBascur.pdf"; } }, { icon: <FaGithub />, label: "GitHub", onClick: () => window.open("https://github.com/DPBascur", "_blank", "noopener,noreferrer") }, { icon: <FaLinkedin />, label: "LinkedIn", onClick: () => window.open("https://www.linkedin.com/in/daniel-felipe-pe%C3%B1a-bascur-0ba014384/", "_blank", "noopener,noreferrer") }]} baseItemSize={40} magnification={55} panelHeight={55} gap={7} accentColor="#1685ff" showLabels />
    </div>
  );
}
