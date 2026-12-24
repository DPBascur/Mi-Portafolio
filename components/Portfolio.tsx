"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { FiArrowDown, FiArrowUpRight, FiCode, FiFileText, FiHome, FiMail, FiUser } from "react-icons/fi";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { SiDjango, SiOpencv, SiReact } from "react-icons/si";
import { motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import BlurText from "@/components/react-bits/BlurText";
import { Technology } from "@/components/tech";
import Words3D from "@/components/fx/Words3D";
import Magnetic from "@/components/fx/Magnetic";
import CursorGlow from "@/components/fx/CursorGlow";
import HeroChips from "@/components/fx/HeroChips";
import SkillsShowcase from "@/components/fx/SkillsShowcase";
import TechMarquee from "@/components/fx/TechMarquee";
import Timeline from "@/components/fx/Timeline";
import CopyEmail from "@/components/fx/CopyEmail";
import SiteNav from "@/components/SiteNav";
import FeaturedProjects from "@/components/FeaturedProjects";
import Dock from "@/components/react-bits/Dock";
import { StarsBackground } from "@/components/aceternity/StarsBackground";
import GitHubProjects from "@/components/GitHubProjects";
import { OrbitRoute, OrbitStop, useWebGL } from "@/components/galaxy/Orbit";
import { scrollToSection } from "@/components/galaxy/useSectionScroll";
import SectionRail from "@/components/SectionRail";
import Tilt3D from "@/components/Tilt3D";

const HeroScene3D = dynamic(() => import("@/components/galaxy/HeroScene3D"), { ssr: false });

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
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const tiltX = useSpring(pointerX, { stiffness: 55, damping: 14 });
  const tiltY = useSpring(pointerY, { stiffness: 55, damping: 14 });
  const scrollTurn = useTransform(scrollY, [0, 700], [0, -22]);
  const rotateY = useTransform([scrollTurn, tiltX], ([turn, x]: number[]) => turn + x * 17);
  const rotateX = useTransform(tiltY, value => value * -11);
  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointerX.set((event.clientX / window.innerWidth) * 2 - 1);
      pointerY.set((event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [pointerX, pointerY]);
  return (
    <motion.div
      className="hero-logo"
      aria-hidden="true"
      style={reducedMotion ? undefined : { y, scale, rotateX, rotateY, transformPerspective: 1100 }}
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
    <div className="portrait-stage">
    <div className="portrait-ring" aria-hidden="true"><i /><i /></div>
    <Tilt3D className="about-photo-tilt" maxTilt={8} scaleOnHover={1.02}>
      <div className="about-photo" ref={ref}>
        <motion.div className="portrait-motion" style={reducedMotion ? undefined : { y }}>
          <Image src="/Daniel.PNG" alt="Daniel Peña Bascur" fill sizes="(max-width: 800px) 100vw, 40vw" className="portrait" />
        </motion.div>
      </div>
    </Tilt3D>
    <div className="portrait-badges" aria-hidden="true">
      <span><SiReact /> Front-end</span>
      <span><SiDjango /> Back-end</span>
      <span><SiOpencv /> Visión artificial</span>
    </div>
    </div>
  );
}

export default function Portfolio() {
  const go = (id: string) => scrollToSection(id);
  return (
    <div className="site-shell">
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <SiteNav />
      <SectionRail />
      <CursorGlow />

      <main id="contenido">
        <OrbitRoute>
        <section id="inicio" className="hero section-wrap">
          <div className="hero-aurora" aria-hidden="true" />
          <StarBackdrop />
          <Hero3DBackdrop />
          <HeroLogoPlane />
          <HeroChips />
          <HeroDrift className="hero-copy-fx"><div className="hero-copy">
            <h1 aria-label="Ideas que toman forma digital."><Words3D text="Ideas que toman" immediate delay={0.15} /> <Words3D text="forma digital." by="letter" className="words3d-glow" immediate delay={0.5} /></h1>
            <Reveal delay={0.45}><p className="hero-description">Hola, soy Daniel Peña Bascur. Creo experiencias web y móviles donde el diseño y la tecnología trabajan juntos.</p></Reveal>
            <Reveal className="hero-actions" delay={0.45}><Magnetic><a className="button button-primary" href="#proyectos">Explorar proyectos <FiArrowUpRight /></a></Magnetic><Magnetic><a className="button button-secondary" href="/CV_DanielBascur.pdf" download>Descargar CV <FiArrowDown /></a></Magnetic></Reveal>
          </div></HeroDrift>
          <ScrollCue />
        </section>

        <section id="proyectos" className="section-wrap projects-section">
          <StarBackdrop />
          <OrbitStop world="projects" title="Proyectos"><p>Una selección de aplicaciones móviles, visión artificial y sistemas en tiempo real.</p></OrbitStop>
          <FeaturedProjects renderTechnology={name => <Technology key={name} name={name} />} />
        </section>

        <section id="github" className="section-wrap" aria-labelledby="github-heading">
          <Plane3D><GitHubProjects /></Plane3D>
        </section>

        <section id="sobre-mi" className="about-section"><StarBackdrop /><div className="section-wrap"><OrbitStop world="profile" title="Sobre mí"><p>Mi formación y experiencia en desarrollo de software, soporte TI y automatización.</p></OrbitStop></div><Plane3D className="section-wrap"><div className="about-grid"><AboutPortrait /><div className="about-copy"><h2 aria-label="Curiosidad que se convierte en código."><Words3D text="Curiosidad que se convierte en" /> <em><Words3D text="código." by="letter" delay={0.45} /></em></h2><BlurText text="Me gusta construir cosas que resuelven problemas reales." className="about-lead" delay={70} /><p>Soy estudiante de último año de Ingeniería Civil en Informática, mención en Desarrollo de Software, y me apasiona crear aplicaciones web y móviles. Disfruto transformar ideas en productos funcionales, cuidando tanto la experiencia de las personas como los detalles técnicos.</p><Timeline /><a className="text-link" href="#contacto">Conversemos sobre tu próximo proyecto <FiArrowUpRight /></a></div></div></Plane3D></section>

        <section id="habilidades" className="section-wrap skills-section"><StarBackdrop /><OrbitStop world="skills" title="Tecnologías"><p>Las herramientas que uso para llevar un proyecto de la interfaz a la infraestructura.</p></OrbitStop><SkillsShowcase /><TechMarquee /></section>

        <section id="contacto" className="contact-section"><div className="contact-grid" aria-hidden="true" /><div className="contact-orbs" aria-hidden="true"><i /><i /><i /></div><Plane3D className="section-wrap"><div className="contact-inner"><h2 aria-label="Hagamos algo extraordinario."><Words3D text="Hagamos algo" /> <em><Words3D text="extraordinario." by="letter" delay={0.25} /></em></h2><p>Siempre hay espacio para una buena conversación. Cuéntame qué tienes en mente.</p><div className="contact-main"><a className="contact-email" href="mailto:dpbascur.dev@gmail.com">dpbascur.dev@gmail.com <FiArrowUpRight /></a><Magnetic strength={0.4}><CopyEmail email="dpbascur.dev@gmail.com" /></Magnetic></div><div className="contact-links"><Magnetic><a href="https://github.com/DPBascur" target="_blank" rel="noopener noreferrer"><FaGithub aria-hidden="true" /> GitHub <FiArrowUpRight /></a></Magnetic><Magnetic><a href="https://www.linkedin.com/in/daniel-felipe-pe%C3%B1a-bascur-0ba014384/" target="_blank" rel="noopener noreferrer"><FaLinkedin aria-hidden="true" /> LinkedIn <FiArrowUpRight /></a></Magnetic><Magnetic><a href="tel:+56992940729">+56 9 9294 0729</a></Magnetic></div></div></Plane3D></section>
        </OrbitRoute>
      </main>
      <footer className="section-wrap footer">© {new Date().getFullYear()} Daniel Peña Bascur</footer>
      <div className="dock-host"><Dock items={[{ icon: <FiHome />, label: "Inicio", onClick: () => go("inicio") }, { icon: <FiCode />, label: "Proyectos", onClick: () => go("proyectos") }, { icon: <FiUser />, label: "Sobre mí", onClick: () => go("sobre-mi") }, { icon: <FiMail />, label: "Contacto", onClick: () => go("contacto") }, { icon: <FiFileText />, label: "Descargar CV", onClick: () => { window.location.href = "/CV_DanielBascur.pdf"; } }, { icon: <FaGithub />, label: "GitHub", onClick: () => window.open("https://github.com/DPBascur", "_blank", "noopener,noreferrer") }, { icon: <FaLinkedin />, label: "LinkedIn", onClick: () => window.open("https://www.linkedin.com/in/daniel-felipe-pe%C3%B1a-bascur-0ba014384/", "_blank", "noopener,noreferrer") }]} baseItemSize={40} magnification={55} panelHeight={55} gap={7} accentColor="#1685ff" showLabels /></div>
    </div>
  );
}
