"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { skills, technologies, Technology } from "@/components/tech";
import Tilt3D from "@/components/Tilt3D";

const names = skills.flatMap(skill => skill.items);

/** Reparto uniforme sobre una esfera (espiral de Fibonacci). */
const points = names.map((_, index) => {
  const y = 1 - ((index + 0.5) / names.length) * 2;
  const radius = Math.sqrt(1 - y * y);
  const angle = index * Math.PI * (3 - Math.sqrt(5));
  return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
});

/** Esfera de tecnologías: gira sola, se arrastra con inercia y resalta el grupo elegido. */
function TechSphere({ highlight }: { highlight: string[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const nodes = useRef<(HTMLSpanElement | null)[]>([]);
  const visible = useInView(stage, { margin: "120px" });
  const reduced = useReducedMotion();
  const motionState = useRef({ rx: -0.25, ry: 0, vx: 0.0012, vy: 0.0042, dragging: false, x: 0, y: 0 });

  useEffect(() => {
    const element = stage.current;
    if (!element || !visible) return;
    let frame = 0;
    let last = performance.now();
    let radius = element.clientWidth * 0.39;
    const resize = new ResizeObserver(() => { radius = element.clientWidth * 0.39; });
    resize.observe(element);

    const draw = (now: number) => {
      const steps = Math.min(3, (now - last) / 16.67);
      last = now;
      const s = motionState.current;
      if (!reduced) {
        s.rx += s.vx * steps;
        s.ry += s.vy * steps;
        if (!s.dragging) {
          s.vx += (0.0012 - s.vx) * 0.025 * steps;
          s.vy += (0.0042 - s.vy) * 0.025 * steps;
        }
      }
      const cosY = Math.cos(s.ry), sinY = Math.sin(s.ry), cosX = Math.cos(s.rx), sinX = Math.sin(s.rx);
      points.forEach((point, index) => {
        const node = nodes.current[index];
        if (!node) return;
        const x = point.x * cosY - point.z * sinY;
        const z0 = point.x * sinY + point.z * cosY;
        const y = point.y * cosX - z0 * sinX;
        const z = point.y * sinX + z0 * cosX;
        const depth = (z + 1) / 2;
        node.style.transform = `translate(-50%, -50%) translate3d(${x * radius}px, ${y * radius}px, 0) scale(${0.6 + depth * 0.55})`;
        node.style.opacity = String(0.28 + depth * 0.72);
        node.style.zIndex = String(Math.round(depth * 100));
      });
      if (!reduced) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [visible, reduced]);

  function down(event: PointerEvent<HTMLDivElement>) {
    const s = motionState.current;
    s.dragging = true;
    s.x = event.clientX;
    s.y = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const s = motionState.current;
    if (!s.dragging) return;
    s.vy = (event.clientX - s.x) * -0.0042;
    s.vx = (event.clientY - s.y) * 0.0042;
    s.x = event.clientX;
    s.y = event.clientY;
  }

  const release = () => { motionState.current.dragging = false; };

  return (
    <div className="tech-sphere" ref={stage} data-hot onPointerDown={down} onPointerMove={move} onPointerUp={release} onPointerCancel={release}>
      <div className="tech-sphere-core" aria-hidden="true"><i /><i /><i /></div>
      {names.map((name, index) => {
        const technology = technologies[name];
        const Icon = technology?.icon;
        const state = !highlight.length ? undefined : highlight.includes(name) ? "on" : "off";
        return (
          <span className="tech-node" key={name} ref={node => { nodes.current[index] = node; }}>
            <span className="tech-node-body" data-state={state} style={{ "--node": technology?.color ?? "#8ecbff" } as CSSProperties}>
              {Icon && <Icon aria-hidden="true" />}
              <b>{name}</b>
            </span>
          </span>
        );
      })}
    </div>
  );
}

export default function SkillsShowcase() {
  const [highlight, setHighlight] = useState<string[]>([]);
  const reduced = useReducedMotion();

  return (
    <div className="skills-showcase">
      {/* La esfera repite la información de las tarjetas, por eso se oculta a lectores de pantalla. */}
      <div className="tech-sphere-wrap" aria-hidden="true">
        <TechSphere highlight={highlight} />
        <span className="tech-sphere-hint">Arrastra para girar</span>
      </div>
      <div className="skill-cards">
        {skills.map((skill, index) => (
          <motion.div
            key={skill.title}
            className="skill-card-slot"
            initial={{ opacity: 0, rotateY: -28, x: 70, transformPerspective: 1100 }}
            whileInView={{ opacity: 1, rotateY: 0, x: 0, transformPerspective: 1100 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 17, delay: index * 0.08 }}
            onPointerEnter={() => setHighlight(skill.items)}
            onPointerLeave={() => setHighlight([])}
          >
            <Tilt3D maxTilt={6} scaleOnHover={1.02} className="skill-card-tilt">
              <article className="skill-card">
                <h3>{skill.title}</h3>
                <div className="skill-items">{skill.items.map(item => <Technology key={item} name={item} />)}</div>
              </article>
            </Tilt3D>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
