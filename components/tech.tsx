import type { IconType } from "react-icons";
import { SiReact, SiNextdotjs, SiTypescript, SiJavascript, SiTailwindcss, SiExpo, SiNodedotjs, SiDjango, SiPostgresql, SiSqlite, SiPython, SiOpencv, SiPytorch, SiOnnx, SiUltralytics, SiDocker, SiNginx, SiLinux, SiGit, SiFfmpeg } from "react-icons/si";
import { TbPlugConnected } from "react-icons/tb";

export const technologies: Record<string, { icon: IconType; color: string }> = {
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

export const skills = [
  { title: "Interfaces", items: ["React", "Next.js", "TypeScript", "JavaScript", "Tailwind CSS"] },
  { title: "Aplicaciones móviles", items: ["React Native", "Expo", "NativeWind"] },
  { title: "Lógica y datos", items: ["Node.js", "Django", "PostgreSQL", "PostGIS", "SQLite", "WebSocket"] },
  { title: "Visión artificial", items: ["Python", "OpenCV", "YOLO", "PyTorch", "ONNX Runtime"] },
  { title: "Infraestructura", items: ["Docker", "Nginx", "Linux", "Git", "FFmpeg"] },
];

export function Technology({ name }: { name: string }) {
  const technology = technologies[name];
  if (!technology) return <span className="tech-chip">{name}</span>;
  const Icon = technology.icon;
  return <span className="tech-chip"><Icon aria-hidden="true" style={{ color: technology.color }} />{name}</span>;
}
