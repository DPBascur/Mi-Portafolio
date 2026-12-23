"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { FiArrowUpRight, FiMenu, FiX } from "react-icons/fi";

const links = [{ label: "Inicio", href: "#inicio" }, { label: "Proyectos", href: "#proyectos" }, { label: "Sobre mí", href: "#sobre-mi" }, { label: "Tecnologías", href: "#habilidades" }];

export default function SiteNav() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return <header className="site-header"><nav className="site-nav" aria-label="Navegación principal">
    <a href="#inicio" className="site-nav-brand" aria-label="DPBascur, volver al inicio" onClick={() => setOpen(false)}><Image src="/logo-dpbascur.png" alt="" width={62} height={48} className="site-nav-logo" /><span>DPBascur<span className="site-nav-brand-dot">.</span></span></a>
    <div className="site-nav-links">{links.map(link => <a key={link.href} href={link.href}>{link.label}</a>)}</div>
    <a className="site-nav-cta" href="#contacto">Contacto <FiArrowUpRight aria-hidden="true" /></a>
    <button className="site-nav-toggle" type="button" aria-label={open ? "Cerrar menú" : "Abrir menú"} aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(value => !value)}>{open ? <FiX /> : <FiMenu />}</button>
    {open && <div className="site-nav-mobile" id="mobile-navigation">{links.map(link => <a key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}<FiArrowUpRight /></a>)}<a href="#contacto" onClick={() => setOpen(false)}>Hablemos <FiArrowUpRight /></a></div>}
  </nav></header>;
}
