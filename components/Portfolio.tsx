"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { FiArrowDown, FiArrowUpRight, FiCode, FiFileText, FiHome, FiMail, FiUser } from "react-icons/fi";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { SiReact, SiNextdotjs, SiTypescript, SiJavascript, SiTailwindcss, SiExpo, SiNodedotjs, SiDjango, SiPostgresql, SiSqlite, SiPython, SiOpencv, SiPytorch, SiOnnx, SiUltralytics, SiDocker, SiNginx, SiLinux, SiGit, SiFfmpeg } from "react-icons/si";
import { TbPlugConnected } from "react-icons/tb";
import type { IconType } from "react-icons";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import BlurText from "@/components/react-bits/BlurText";
import SiteNav from "@/components/SiteNav";
import FeaturedProjects from "@/components/FeaturedProjects";
import Dock from "@/components/react-bits/Dock";
import ShinyText from "@/components/react-bits/ShinyText";
import { StarsBackground } from "@/components/aceternity/StarsBackground";
import GitHubProjects from "@/components/GitHubProjects";
import { OrbitRoute, OrbitStop, useWebGL } from "@/components/galaxy/Orbit";
import { scrollToSection } from "@/components/galaxy/useSectionScroll";
import SectionRail from "@/components/SectionRail";
import Tilt3D from "@/components/Tilt3D";

const HeroScene3D = dynamic(() => import("@/components/galaxy/HeroScene3D"), { ssr: false });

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
  return <motion.div className={className} initial={reducedMotion ? false : { opacity: 0, y: 36, filter: "blur(4px)" }} whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }} viewport={{ once: true, amount: 0.12 }} transition={{ duration: 0.75, delay: reducedMotion ? 0 : Math.min(delay, 0.45), ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
}

/**
 * Cambio de plano 3D al avanzar con scroll:
 * el bloque emerge inclinado desde el fondo hacia el plano de lectura y retrocede suavemente al salir.
 */
function Plane3D({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 801px) and (pointer: fine)");
    const sync = () => setDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 96%", "start 42%"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [7, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.95, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [26, 0]);
  const opacity = useTransform(scrollYProgress, [0, 1], [0.55, 1]);

  return (
    <div ref={ref} className={`plane3d-wrap ${className}`}>
      <motion.div
        className="plane3d-inner"
        style={reducedMotion || !desktop ? undefined : { rotateX, scale, y, opacity, transformPerspective: 1200 }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/** Escena WebGL 3D del héroe (solo activa mientras el héroe está cerca de la pantalla). */
function Hero3DBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "120px" });
  const reducedMotion = useReducedMotion();
  const webGL = useWebGL();
  return (
    <div ref={ref} className="hero-3d-canvas" aria-hidden="true">
      {webGL && !reducedMotion && <HeroScene3D active={inView} />}
    </div>
  );
}

/** El logo de fondo se desplaza en un plano Z más profundo que el titular. */
function HeroLogoPlane() {
  const reducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 700], [0, 68]);
  const scale = useTransform(scrollY, [0, 700], [1, 1.08]);
  const rotateY = useTransform(scrollY, [0, 700], [0, -12]);
  return (
    <motion.div
      className="hero-logo"
      aria-hidden="true"
      style={reducedMotion ? undefined : { y, scale, rotateY, transformPerspective: 1100 }}
    >
      <div className="logo-art">
        <Image src="/logo-dpbascur.png" alt="" fill sizes="(max-width: 800px) 80vw, 50vw" priority />
        <Image src="/logo-dpbascur.png" alt="" fill sizes="(max-width: 800px) 80vw, 50vw" className="logo-wordmark-original" />
      </div>
    </motion.div>
  );
}

/** El contenido del héroe se aleja suavemente (sube, se inclina en 3D y se desvanece) mientras se hace scroll. */
function HeroDrift({ children, className }: { children: ReactNode; className?: string }) {
  const reducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 700], [0, -110]);
  const opacity = useTransform(scrollY, [60, 520], [1, 0]);
  const scale = useTransform(scrollY, [0, 700], [1, 0.94]);
  const rotateX = useTransform(scrollY, [0, 550], [0, 10]);
  const filter = useTransform(scrollY, [60, 520], ["blur(0px)", "blur(6px)"]);
  return <motion.div className={className} style={reducedMotion ? undefined : { y, opacity, scale, rotateX, filter, transformPerspective: 1200 }}>{children}</motion.div>;
}

function ScrollCue() {
  const { scrollY } = useScroll();
  const opacity = useTransform(scrollY, [0, 160], [1, 0]);
  return <motion.a className="scroll-cue" href="#proyectos" style={{ opacity }} aria-label="Ir a proyectos"><span>Desliza</span><i aria-hidden="true" /></motion.a>;
}

function StarBackdrop() {
  return <div className="space-stars" aria-hidden="true"><StarsBackground starDensity={0.00016} allStarsTwinkle={false} twinkleProbability={0} /></div>;
}

function AboutPortrait() {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [-28, 28]);
  return (
    <Tilt3D className="about-photo-tilt" maxTilt={8} scaleOnHover={1.02}>
      <div className="about-photo" ref={ref}>
        <motion.div className="portrait-motion" style={reducedMotion ? undefined : { y }}>
          <Image src="/Daniel.PNG" alt="Daniel Peña Bascur" fill sizes="(max-width: 800px) 100vw, 40vw" className="portrait" />
        </motion.div>
      </div>
    </Tilt3D>
  );
}

export default function Portfolio() {
  const go = (id: string) => scrollToSection(id);
  return (
    <div className="site-shell">
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <SiteNav />
      <SectionRail />

      <main id="contenido">
        <OrbitRoute>
        <section id="inicio" className="hero section-wrap">
          <div className="hero-aurora" aria-hidden="true" />
          <StarBackdrop />
          <Hero3DBackdrop />
          <HeroLogoPlane />
          <HeroDrift className="hero-copy-fx"><Reveal className="hero-copy">
            <h1>Ideas que toman <ShinyText text="forma digital." color="#67b8ff" shineColor="#ffffff" speed={3} delay={2} /></h1>
            <p className="hero-description">Hola, soy Daniel Peña Bascur. Creo experiencias web y móviles donde el diseño y la tecnología trabajan juntos.</p>
            <div className="hero-actions"><a className="button button-primary" href="#proyectos">Explorar proyectos <FiArrowUpRight /></a><a className="button button-secondary" href="/CV_DanielBascur.pdf" download>Descargar CV <FiArrowDown /></a></div>
          </Reveal></HeroDrift>
          <ScrollCue />
        </section>

        <section id="proyectos" className="section-wrap projects-section">
          <StarBackdrop />
          <OrbitStop world="projects"><h2>Proyectos</h2><p>Una selección de aplicaciones móviles, visión artificial y sistemas en tiempo real.</p></OrbitStop>
          <FeaturedProjects renderTechnology={name => <Technology key={name} name={name} />} />
        </section>

        <section id="github" className="section-wrap" aria-labelledby="github-heading">
          <Plane3D><GitHubProjects /></Plane3D>
        </section>

        <section id="sobre-mi" className="about-section"><StarBackdrop /><div className="section-wrap"><OrbitStop world="profile"><h2>Sobre mí</h2><p>Mi formación y experiencia en desarrollo de software, soporte TI y automatización.</p></OrbitStop></div><Plane3D className="section-wrap"><div className="about-grid"><AboutPortrait /><div className="about-copy"><h2>Curiosidad que se convierte en <em>código.</em></h2><BlurText text="Me gusta construir cosas que resuelven problemas reales." className="about-lead" delay={70} /><p>Soy estudiante de último año de Ingeniería Civil en Informática, mención en Desarrollo de Software, y me apasiona crear aplicaciones web y móviles. Disfruto transformar ideas en productos funcionales, cuidando tanto la experiencia de las personas como los detalles técnicos.</p><div className="about-journey"><div><strong>2022 — Actualidad</strong><span>Ingeniería Civil en Informática, mención en Desarrollo de Software · Universidad Católica de Temuco.</span></div><div><strong>2026 · Práctica en Coca-Cola Embonor</strong><span>Soporte TI y automatización de procesos con Excel y VBA.</span></div><div><strong>2026 · Trabajo de título</strong><span>Operix: visión artificial aplicada al análisis preventivo de riesgos.</span></div></div><a className="text-link" href="#contacto">Conversemos sobre tu próximo proyecto <FiArrowUpRight /></a></div></div></Plane3D></section>

        <section id="habilidades" className="section-wrap skills-section"><StarBackdrop /><OrbitStop world="skills"><h2>Tecnologías</h2><p>Las herramientas que uso para llevar un proyecto de la interfaz a la infraestructura.</p></OrbitStop><Plane3D><div className="skills-list">{skills.map((skill, index) => <Reveal className="skill-row" key={skill.title} delay={index * 0.08}><h3>{skill.title}</h3><div className="skill-items">{skill.items.map(item => <Technology key={item} name={item} />)}</div><FiArrowUpRight aria-hidden="true" /></Reveal>)}</div></Plane3D></section>

        <section id="contacto" className="contact-section"><Plane3D className="section-wrap"><div className="contact-inner"><h2>Hagamos algo <em>extraordinario.</em></h2><p>Siempre hay espacio para una buena conversación. Cuéntame qué tienes en mente.</p><a className="contact-email" href="mailto:dpbascur.dev@gmail.com">dpbascur.dev@gmail.com <FiArrowUpRight /></a><div className="contact-links"><a href="https://github.com/DPBascur" target="_blank" rel="noopener noreferrer">GitHub <FiArrowUpRight /></a><a href="https://www.linkedin.com/in/daniel-felipe-pe%C3%B1a-bascur-0ba014384/" target="_blank" rel="noopener noreferrer">LinkedIn <FiArrowUpRight /></a><a href="tel:+56992940729">+56 9 9294 0729</a></div></div></Plane3D></section>
        </OrbitRoute>
      </main>
      <footer className="section-wrap footer">© {new Date().getFullYear()} Daniel Peña Bascur</footer>
      <div className="dock-host"><Dock items={[{ icon: <FiHome />, label: "Inicio", onClick: () => go("inicio") }, { icon: <FiCode />, label: "Proyectos", onClick: () => go("proyectos") }, { icon: <FiUser />, label: "Sobre mí", onClick: () => go("sobre-mi") }, { icon: <FiMail />, label: "Contacto", onClick: () => go("contacto") }, { icon: <FiFileText />, label: "Descargar CV", onClick: () => { window.location.href = "/CV_DanielBascur.pdf"; } }, { icon: <FaGithub />, label: "GitHub", onClick: () => window.open("https://github.com/DPBascur", "_blank", "noopener,noreferrer") }, { icon: <FaLinkedin />, label: "LinkedIn", onClick: () => window.open("https://www.linkedin.com/in/daniel-felipe-pe%C3%B1a-bascur-0ba014384/", "_blank", "noopener,noreferrer") }]} baseItemSize={40} magnification={55} panelHeight={55} gap={7} accentColor="#1685ff" showLabels /></div>
    </div>
  );
}
