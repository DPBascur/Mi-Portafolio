import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FiArrowLeft, FiArrowRight, FiArrowUpRight } from "react-icons/fi";
import { projects } from "@/lib/projects";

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

  return <main className="case-page">
    <header className="case-header"><Link href="/#proyectos" className="case-back"><FiArrowLeft /> Volver a proyectos</Link><Link href="/" className="case-brand">DPBascur<span>.</span></Link></header>
    <article className="case-wrap">
      <div className="case-intro"><div><h1>{project.name}</h1><p className="case-summary">{project.summary}</p></div><div className="case-intro-side"><p>{project.description}</p><div className="case-actions"><a href={project.github} target="_blank" rel="noopener noreferrer">Ver repositorio <FiArrowUpRight /></a>{project.demo && <a href={project.demo} target="_blank" rel="noopener noreferrer">Ver demo <FiArrowUpRight /></a>}</div></div></div>
      <div className="case-cover"><Image src={project.slides[0].src} alt={`${project.name}: ${project.slides[0].label}`} fill priority sizes="(max-width: 800px) 100vw, 90vw" /></div>
      {project.note && <div className="case-note"><span aria-hidden="true" />{project.note}</div>}
      <div className="case-story"><div className="case-story-label">Contexto</div><div><h2>El problema</h2><p>{project.problem}</p><h2>La solución</h2><p>{project.solution}</p></div></div>
      <div className="case-story case-story-details"><div className="case-story-label">Dentro del proyecto</div><div><h2>Cómo funciona</h2><ul>{project.details.map(detail => <li key={detail}>{detail}</li>)}</ul></div></div>
      <div className="case-stack"><h2>Tecnologías</h2><div>{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div></div>
      {project.slides.length > 1 && <div className="case-gallery"><h2>Una mirada al proyecto</h2><div className="case-gallery-grid">{project.slides.slice(1).map(slide => <figure key={slide.src}><div><Image src={slide.src} alt={`${project.name}: ${slide.label}`} fill sizes="(max-width: 800px) 100vw, 50vw" /></div><figcaption>{slide.label}</figcaption></figure>)}</div></div>}
      <Link href={`/proyectos/${next.slug}`} className="case-next"><span>Siguiente proyecto</span><strong>{next.name}</strong><FiArrowRight /></Link>
    </article>
    <footer className="case-footer"><span>© {new Date().getFullYear()} Daniel Peña Bascur</span><Link href="/#contacto">Contacto <FiArrowUpRight /></Link></footer>
  </main>;
}
