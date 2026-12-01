import type { Collaborator } from "@/lib/openalex/author";

type Props = {
  center: string;
  collaborators: Collaborator[];
};

const SIZE = 320;
const MIDDLE = SIZE / 2;
const RADIUS = 118;
const SHOWN = 12;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function lastName(name: string): string {
  const parts = name.trim().split(/\s+/);
  const last = parts[parts.length - 1] ?? name;
  return last.length > 12 ? `${last.slice(0, 11)}.` : last;
}

export function CollabGraph({ center, collaborators }: Props) {
  const people = collaborators.slice(0, SHOWN);
  const most = Math.max(1, ...people.map((person) => person.papers));
  const nodes = people.map((person, index) => {
    const angle = (index / people.length) * Math.PI * 2 - Math.PI / 2;
    return {
      ...person,
      x: round(MIDDLE + Math.cos(angle) * RADIUS),
      y: round(MIDDLE + Math.sin(angle) * RADIUS),
      share: round(person.papers / most),
    };
  });

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mac-card mx-auto w-full max-w-[360px]" aria-hidden="true">
      {nodes.map((node) => (
        <line
          key={`edge-${node.name}`}
          x1={MIDDLE}
          y1={MIDDLE}
          x2={node.x}
          y2={node.y}
          stroke="#000"
          strokeOpacity={0.25 + 0.6 * node.share}
          strokeWidth={1 + 4 * node.share}
        />
      ))}
      {nodes.map((node) => (
        <g key={`node-${node.name}`}>
          <circle cx={node.x} cy={node.y} r={6 + 6 * node.share} fill="#fff" stroke="#000" strokeWidth={2} />
          <text
            x={node.x}
            y={node.y + (node.y >= MIDDLE ? 24 : -16)}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="#000"
          >
            {lastName(node.name)}
          </text>
        </g>
      ))}
      <circle cx={MIDDLE} cy={MIDDLE} r={22} fill="#000" />
      <text x={MIDDLE} y={MIDDLE + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">
        {lastName(center)}
      </text>
    </svg>
  );
}
