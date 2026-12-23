"use client";

import { useEffect, useState } from "react";
import { FiArrowDown, FiArrowUp, FiArrowUpRight, FiGitBranch, FiStar } from "react-icons/fi";
import { FaGithub } from "react-icons/fa";

type Repository = {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  fork: boolean;
};

export default function GitHubProjects() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("Todos");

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

  return <div className="github-projects">
    <div className="github-heading"><div><h2 id="github-heading">Más en GitHub<span>.</span></h2><p>Una mirada a lo que he estado construyendo.</p></div><a href="https://github.com/DPBascur?tab=repositories" target="_blank" rel="noopener noreferrer" className="github-profile-link"><FaGithub /> @DPBascur <FiArrowUpRight /></a></div>
    {status === "loading" && <p className="github-status" role="status">Cargando repositorios de GitHub…</p>}
    {status === "error" && <div className="github-status" role="status">No se pudieron cargar los repositorios en este momento. <button type="button" onClick={() => setAttempt(value => value + 1)}>Reintentar</button> o <a href="https://github.com/DPBascur?tab=repositories" target="_blank" rel="noopener noreferrer">verlos en GitHub</a>.</div>}
    {status === "ready" && repositories.length === 0 && <p className="github-status">No hay repositorios públicos disponibles.</p>}
    {status === "ready" && repositories.length > 0 && <><div className="repo-filters"><label><span>Buscar repositorio</span><input type="search" placeholder="Buscar por nombre o descripción" value={query} onChange={event => { setQuery(event.target.value); setShowAll(false); }} /></label><label><span>Lenguaje</span><select value={language} onChange={event => { setLanguage(event.target.value); setShowAll(false); }}><option value="Todos">Todos los lenguajes</option>{languages.map(item => <option key={item} value={item}>{item}</option>)}</select></label></div><div className="repo-list" id="repositorios-github">{(showAll ? filtered : filtered.slice(0, 6)).map(repo => <a className="repo-row" href={repo.html_url} key={repo.id} target="_blank" rel="noopener noreferrer"><div className="repo-main"><h4>{repo.name}</h4>{repo.description && <p>{repo.description}</p>}</div><div className="repo-meta">{repo.language && <span><i />{repo.language}</span>}{repo.fork && <span><FiGitBranch /> Fork</span>}{repo.stargazers_count > 0 && <span><FiStar /> {repo.stargazers_count}</span>}</div><FiArrowUpRight className="repo-arrow" aria-hidden="true" /></a>)}{filtered.length === 0 && <p className="github-status" role="status">No se encontraron repositorios. Prueba otra búsqueda o lenguaje.</p>}</div>{filtered.length > 6 && <button className="repo-more" type="button" aria-expanded={showAll} aria-controls="repositorios-github" onClick={() => setShowAll(value => !value)}>{showAll ? "Mostrar menos" : `Ver todos los repositorios (${filtered.length})`}{showAll ? <FiArrowUp /> : <FiArrowDown />}</button>}</>}
  </div>;
}
