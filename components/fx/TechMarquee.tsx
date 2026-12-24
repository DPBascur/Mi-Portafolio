import { skills, technologies } from "@/components/tech";

const names = skills.flatMap(skill => skill.items);
const half = Math.ceil(names.length / 2);

function Row({ items, reverse = false }: { items: string[]; reverse?: boolean }) {
  return (
    <div className="marquee-row" data-reverse={reverse}>
      {/* La lista va duplicada para que el ciclo no tenga costuras. */}
      {[...items, ...items].map((name, index) => {
        const technology = technologies[name];
        const Icon = technology?.icon;
        return (
          <span className="marquee-item" data-copy={index >= items.length} key={index}>
            {Icon && <Icon style={{ color: technology.color }} />}
            {name}
          </span>
        );
      })}
    </div>
  );
}

/** Dos cintas cruzadas en perspectiva. Decorativas: la lista real está en las tarjetas. */
export default function TechMarquee() {
  return (
    <div className="marquee3d" aria-hidden="true">
      <div className="marquee-plane">
        <Row items={names.slice(0, half)} />
        <Row items={names.slice(half)} reverse />
      </div>
    </div>
  );
}
