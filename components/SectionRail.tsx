"use client";

import { useActiveSection } from "@/components/useActiveSection";

const items = [
  { id: "inicio", label: "Inicio" },
  { id: "proyectos", label: "Proyectos" },
  { id: "github", label: "GitHub" },
  { id: "sobre-mi", label: "Sobre mí" },
  { id: "habilidades", label: "Tecnologías" },
  { id: "contacto", label: "Contacto" },
];

export default function SectionRail() {
  const active = useActiveSection(items.map(item => item.id));
  return (
    <nav className="section-rail" aria-label="Secciones">
      {items.map(item => (
        <a key={item.id} href={`#${item.id}`} aria-label={item.label} aria-current={active === item.id ? "true" : undefined}>
          <span>{item.label}</span>
        </a>
      ))}
    </nav>
  );
}
