"use client";

import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { FiArrowDown, FiArrowUp, FiArrowUpRight, FiGitBranch, FiStar } from "react-icons/fi";
import { FaGithub } from "react-icons/fa";
import Words3D from "@/components/fx/Words3D";
import { technologies } from "@/components/tech";

type Repository = {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  fork: boolean;
  pushed_at: string | null;
};

const fallbackColors = ["#49a9ff", "#9a85ff", "#5fd6b4", "#ffb86b", "#ff7fbf"];
const languageColor = (language: string, index: number) => technologies[language]?.color ?? fallbackColors[index % fallbackColors.length];

/** Número que sube desde cero la primera vez que aparece. */
function Count({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (reduced) { node.textContent = String(value); return; }
    const controls = animate(0, value, { duration: 1.4, ease: [0.16, 1, 0.3, 1], onUpdate: latest => { node.textContent = String(Math.round(latest)); } });
    return () => controls.stop();
  }, [value, reduced]);
  return <span ref={ref}>{value}</span>;
}

function Stats({ repositories }: { repositories: Repository[] }) {
  const counts = new Map<string, number>();
  repositories.forEach(repo => { if (repo.language) counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1); });
  const ranking = [...counts].sort((a, b) => b[1] - a[1]);
  const total = ranking.reduce((sum, [, count]) => sum + count, 0);
  const cards = [
    { label: "Repositorios públicos", value: repositories.length },
    { label: "Lenguajes", value: counts.size },
    { label: "Activos en el último año", value: repositories.filter(repo => repo.pushed_at && Date.now() - Date.parse(repo.pushed_at) < 365 * 864e5).length },
  ];

  return (
    <div className="github-stats">
      <div className="stat-cards">
        {cards.map((card, index) => (
          <motion.div
            className="stat-card"
            key={card.label}
            initial={{ opacity: 0, rotateY: 70, transformPerspective: 800 }}
            whileInView={{ opacity: 1, rotateY: 0, transformPerspective: 800 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 90, damping: 15, delay: index * 0.1 }}
          >
            <strong><Count value={card.value} /></strong>
            <span>{card.label}</span>
          </motion.div>
        ))}
      </div>
      {total > 0 && (
        <div className="language-meter">
          <motion.div className="language-bar" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} aria-hidden="true">
            {ranking.map(([name, count], index) => <i key={name} style={{ flexGrow: count, background: languageColor(name, index) }} />)}
          </motion.div>
          <ul>
            {ranking.slice(0, 5).map(([name, count], index) => <li key={name}><i style={{ background: languageColor(name, index) }} aria-hidden="true" />{name} <span>{Math.round((count / total) * 100)}%</span></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function GitHubProjects() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("Todos");
  const reduced = useReducedMotion();
  const interacted = useRef(false);

  useEffect(() => {
    const mark = () => { interacted.current = true; };
    const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    events.forEach(name => window.addEventListener(name, mark, { passive: true, once: true }));
    return () => events.forEach(name => window.removeEventListener(name, mark));
  }, []);

  // La lista llega tarde y empuja lo que está debajo: si se entró por un enlace a esas secciones, se recoloca.
  useEffect(() => {
    const hash = window.location.hash;
    if (status !== "ready" || interacted.current || !["#sobre-mi", "#habilidades", "#contacto"].includes(hash)) return;
    const frame = requestAnimationFrame(() => document.querySelector(hash)?.scrollIntoView({ behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [status]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setStatus("loading");
      try {
        const result: Repository[] = [];
        let page = 1;
        let hasNext = true;
        while (hasNext) {
          const response = await fetch(`https://api.github.com/users/DPBascur/repos?type=owner&sort=updated&per_page=100&page=${page}`, { signal: controller.signal, headers: { Accept: "application/vnd.github+json" } });
          if (!response.ok) throw new Error("No se pudieron cargar los repositorios");
          const batch: Repository[] = await response.json();
          result.push(...batch);
          hasNext = batch.length === 100;
          page += 1;
        }
        setRepositories(result);
        setStatus("ready");
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  const languages = Array.from(new Set(repositories.map(repo => repo.language).filter((value): value is string => Boolean(value)))).sort();
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filtered = repositories.filter(repo => (language === "Todos" || repo.language === language) && `${repo.name} ${repo.description ?? ""}`.toLocaleLowerCase().includes(normalizedQuery));
  const shown = showAll ? filtered : filtered.slice(0, 6);

  return <div className="github-projects">
    <div className="github-heading"><div><h2 id="github-heading" aria-label="Más en GitHub."><Words3D text="Más en GitHub." /></h2><p>Una mirada a lo que he estado construyendo.</p></div><a href="https://github.com/DPBascur?tab=repositories" target="_blank" rel="noopener noreferrer" className="github-profile-link"><FaGithub /> @DPBascur <FiArrowUpRight /></a></div>
    {status === "loading" && <div className="github-status" role="status">Cargando repositorios de GitHub…<div className="repo-skeleton" aria-hidden="true"><i /><i /><i /></div></div>}
    {status === "error" && <div className="github-status" role="status">No se pudieron cargar los repositorios en este momento. <button type="button" onClick={() => setAttempt(value => value + 1)}>Reintentar</button> o <a href="https://github.com/DPBascur?tab=repositories" target="_blank" rel="noopener noreferrer">verlos en GitHub</a>.</div>}
    {status === "ready" && repositories.length === 0 && <p className="github-status">No hay repositorios públicos disponibles.</p>}
    {status === "ready" && repositories.length > 0 && <>
      <Stats repositories={repositories} />
      <div className="repo-filters"><label><span>Buscar repositorio</span><input type="search" placeholder="Buscar por nombre o descripción" value={query} onChange={event => { setQuery(event.target.value); setShowAll(false); }} /></label><label><span>Lenguaje</span><select value={language} onChange={event => { setLanguage(event.target.value); setShowAll(false); }}><option value="Todos">Todos los lenguajes</option>{languages.map(item => <option key={item} value={item}>{item}</option>)}</select></label></div>
      <div className="repo-list" id="repositorios-github">
        <AnimatePresence mode="popLayout">
          {shown.map((repo, index) => (
            <motion.div
              key={repo.id}
              layout={reduced ? false : "position"}
              initial={{ opacity: 0, x: -50, rotateX: -35, transformPerspective: 900 }}
              whileInView={{ opacity: 1, x: 0, rotateX: 0, transformPerspective: 900 }}
              exit={{ opacity: 0, x: 60, transition: { duration: reduced ? 0 : 0.18 } }}
              viewport={{ once: true }}
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 140, damping: 20, delay: Math.min(index % 6, 5) * 0.06 }}
            >
              <a className="repo-row" href={repo.html_url} target="_blank" rel="noopener noreferrer"><div className="repo-main"><h4>{repo.name}</h4>{repo.description && <p>{repo.description}</p>}</div><div className="repo-meta">{repo.language && <span><i />{repo.language}</span>}{repo.fork && <span><FiGitBranch /> Fork</span>}{repo.stargazers_count > 0 && <span><FiStar /> {repo.stargazers_count}</span>}</div><FiArrowUpRight className="repo-arrow" aria-hidden="true" /></a>
            </motion.div>
          ))}
        </AnimatePresence>
        {filtered.length === 0 && <p className="github-status" role="status">No se encontraron repositorios. Prueba otra búsqueda o lenguaje.</p>}
      </div>
      {filtered.length > 6 && <button className="repo-more" type="button" aria-expanded={showAll} aria-controls="repositorios-github" onClick={() => setShowAll(value => !value)}>{showAll ? "Mostrar menos" : `Ver todos los repositorios (${filtered.length})`}{showAll ? <FiArrowUp /> : <FiArrowDown />}</button>}
    </>}
  </div>;
}
