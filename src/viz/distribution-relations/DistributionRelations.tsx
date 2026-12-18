'use client';

import { useId } from 'react';
import type { VizProps } from '../types';
import { makeScale } from '../stats/plot';
import { Plot } from '../stats/ui';

const NODES = {
  ber: [80, 38],
  bin: [300, 38],
  poi: [520, 38],
  stu: [80, 128],
  nor: [300, 128],
  exp: [520, 128],
  uni: [520, 214],
} as const;
type Node = keyof typeof NODES;

const EDGES: readonly (readonly [Node, Node, string])[] = [
  ['ber', 'bin', 'sum'],
  ['bin', 'poi', 'rare'],
  ['bin', 'nor', 'clt'],
  ['stu', 'nor', 'df'],
  ['poi', 'exp', 'gaps'],
  ['uni', 'exp', 'ppf'],
];

/** The arrow stops at the border of the boxes (66 wide, 17 high on each side of the centre). */
function Edge({ from, to, label, arrow }: { from: Node; to: Node; label: string; arrow: string }) {
  const [x1, y1] = NODES[from];
  const [x2, y2] = NODES[to];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const k = Math.min(dx ? 66 / Math.abs(dx) : Infinity, dy ? 17 / Math.abs(dy) : Infinity);
  const sx = x1 + dx * k;
  const sy = y1 + dy * k;
  const ex = x2 - dx * k;
  const ey = y2 - dy * k;
  const vertical = !dx;
  return (
    <g>
      <line className="line" x1={sx} y1={sy} x2={ex} y2={ey} markerEnd={`url(#${arrow})`} />
      <text className="lab" x={vertical ? sx + 7 : (sx + ex) / 2} y={vertical ? (sy + ey) / 2 + 4 : sy - 6} textAnchor={vertical ? 'start' : 'middle'}>
        {label}
      </text>
    </g>
  );
}

export default function DistributionRelations({ labels }: VizProps) {
  const id = useId();
  const scale = makeScale({ x: [0, 1], y: [0, 1], height: 240 });
  return (
    <div className="stats">
      <Plot scale={scale} label={labels.plot}>
        <defs>
          <marker id={`${id}arrow`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0L8 4L0 8Z" fill="var(--text)" />
          </marker>
        </defs>
        {EDGES.map(([from, to, key]) => (
          <Edge key={`${from}${to}`} from={from} to={to} label={labels[key]} arrow={`${id}arrow`} />
        ))}
        {(Object.keys(NODES) as Node[]).map((key) => {
          const [x, y] = NODES[key];
          return (
            <g key={key}>
              <rect x={x - 66} y={y - 17} width={132} height={34} rx={8} fill="var(--bg)" stroke="var(--text)" />
              <text className="note" x={x} y={y + 4} textAnchor="middle">
                {labels[key]}
              </text>
            </g>
          );
        })}
      </Plot>
    </div>
  );
}
