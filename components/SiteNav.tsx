"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { FiArrowUpRight, FiMenu, FiX } from "react-icons/fi";
import { useActiveSection } from "@/components/useActiveSection";

const links = [{ label: "Inicio", href: "#inicio" }, { label: "Proyectos", href: "#proyectos" }, { label: "GitHub", href: "#github" }, { label: "Sobre mí", href: "#sobre-mi" }, { label: "Tecnologías", href: "#habilidades" }];
const ids = [...links.map(link => link.href.slice(1)), "contacto"];

export default function SiteNav() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const active = useActiveSection(ids);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    let previous = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setSolid(y > 40);
      if (Math.abs(y - previous) > 6) setHidden(y > 240 && y > previous);
      previous = y;
    };
    onScroll();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return <header className="site-header" data-solid={solid} data-hidden={hidden && !open}><nav className="site-nav" aria-label="Navegación principal">
    <a href="#inicio" className="site-nav-brand" aria-label="DPBascur, volver al inicio" onClick={() => setOpen(false)}><Image src="/logo-dpbascur.png" alt="" width={62} height={48} className="site-nav-logo" /><span>DPBascur<span className="site-nav-brand-dot">.</span></span></a>
    <div className="site-nav-links">{links.map(link => <a key={link.href} href={link.href} aria-current={active === link.href.slice(1) ? "true" : undefined}>{link.label}</a>)}</div>
    <a className="site-nav-cta" href="#contacto" aria-current={active === "contacto" ? "true" : undefined}>Contacto <FiArrowUpRight aria-hidden="true" /></a>
    <button className="site-nav-toggle" type="button" aria-label={open ? "Cerrar menú" : "Abrir menú"} aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(value => !value)}>{open ? <FiX /> : <FiMenu />}</button>
    {open && <div className="site-nav-mobile" id="mobile-navigation">{links.map(link => <a key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}<FiArrowUpRight /></a>)}<a href="#contacto" onClick={() => setOpen(false)}>Hablemos <FiArrowUpRight /></a></div>}
  </nav></header>;
}
