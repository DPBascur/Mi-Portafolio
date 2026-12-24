import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FiArrowLeft, FiArrowRight, FiArrowUpRight } from "react-icons/fi";
import { ViewTransition } from "react";
import { projects } from "@/lib/projects";
import { CaseBackdrop, CaseCover, Rise } from "@/components/fx/CaseEffects";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return projects.map(project => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find(item => item.slug === slug);
  return project ? { title: `${project.name} | DPBascur`, description: project.description } : {};
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const index = projects.findIndex(item => item.slug === slug);
  if (index < 0) notFound();
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];

  return <ViewTransition enter={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }} exit={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }} default="none"><main className="case-page">
    <CaseBackdrop />
    <header className="case-header"><Link href="/#proyectos" className="case-back" transitionTypes={["nav-back"]}><FiArrowLeft /> Volver a proyectos</Link><Link href="/" className="case-brand" transitionTypes={["nav-back"]}>DPBascur<span>.</span></Link></header>
    <article className="case-wrap" key={project.slug}>
      <div className="case-intro"><div><ViewTransition name={`title-${project.slug}`} share="morph" default="none"><h1>{project.name}</h1></ViewTransition><Rise delay={0.35}><p className="case-summary">{project.summary}</p></Rise></div><Rise className="case-intro-side" delay={0.45}><p>{project.description}</p><div className="case-actions"><a href={project.github} target="_blank" rel="noopener noreferrer">Ver repositorio <FiArrowUpRight /></a>{project.demo && <a href={project.demo} target="_blank" rel="noopener noreferrer">Ver demo <FiArrowUpRight /></a>}</div></Rise></div>
      <CaseCover><ViewTransition name={`cover-${project.slug}`} share="morph" default="none"><div className="case-cover"><Image src={project.slides[0].src} alt={`${project.name}: ${project.slides[0].label}`} fill priority sizes="(max-width: 800px) 100vw, 90vw" /></div></ViewTransition></CaseCover>
      {project.note && <div className="case-note"><span aria-hidden="true" />{project.note}</div>}
      <div className="case-story"><div className="case-story-label">Contexto</div><div><Rise><h2>El problema</h2><p>{project.problem}</p></Rise><Rise><h2>La solución</h2><p>{project.solution}</p></Rise></div></div>
      <div className="case-story case-story-details"><div className="case-story-label">Dentro del proyecto</div><div><h2>Cómo funciona</h2><ul>{project.details.map((detail, order) => <li key={detail}><Rise delay={order * 0.1}>{detail}</Rise></li>)}</ul></div></div>
      <div className="case-stack"><h2>Tecnologías</h2><div>{project.tags.map((tag, order) => <Rise className="case-tag" delay={order * 0.05} key={tag}><span>{tag}</span></Rise>)}</div></div>
      {project.slides.length > 1 && <div className="case-gallery"><h2>Una mirada al proyecto</h2><div className="case-gallery-grid">{project.slides.slice(1).map((slide, order) => <Rise key={slide.src} delay={(order % 2) * 0.12}><figure><div><Image src={slide.src} alt={`${project.name}: ${slide.label}`} fill sizes="(max-width: 800px) 100vw, 50vw" /></div><figcaption>{slide.label}</figcaption></figure></Rise>)}</div></div>}
      <Link href={`/proyectos/${next.slug}`} className="case-next" transitionTypes={["nav-forward"]}><span>Siguiente proyecto</span><strong>{next.name}</strong><FiArrowRight /></Link>
    </article>
    <footer className="case-footer"><span>© {new Date().getFullYear()} Daniel Peña Bascur</span><Link href="/#contacto" transitionTypes={["nav-back"]}>Contacto <FiArrowUpRight /></Link></footer>
  </main></ViewTransition>;
}
