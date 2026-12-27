import { nodeRadius, visibleTree } from './views.ts';
import type { MapData, MapState, MapTopic } from '../world/data.ts';
import type { Edge } from './graph.ts';

export type Position = [number, number, number];
export const MAP_RADIUS = 10;
const spacing = [0.5, 0.75, 1, 1.5, 2.2];
const layers = [1.5, 3, 5, 7.5, 10];

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  top: boolean;
}

// Same spring, repulsion, damping and velocity limit as prototype L.
export function simulation(nodes: MapTopic[], hierarchy: Edge[], step: number, previous = new Map<string, Body>()) {
  const bodies = new Map<string, Body>();
  const roots = nodes.filter((n) => !n.parent);
  const space = spacing[step - 1];
  for (const n of nodes) {
    const parent = bodies.get(n.parent ?? '');
    const a = (roots.indexOf(n) / roots.length) * 2 * Math.PI;
    let hash = 0;
    for (const char of n.slug) hash = (Math.imul(hash, 31) + char.codePointAt(0)!) | 0;
    const angle = hash * 2.399963229728653;
    bodies.set(
      n.slug,
      previous.get(n.slug) ?? {
        x: (parent?.x ?? Math.cos(a) * 3) + 0.3 * Math.cos(angle),
        y: (parent?.y ?? Math.sin(a) * 3) + 0.3 * Math.sin(angle),
        vx: 0,
        vy: 0,
        r: 0.05,
        top: !parent,
      },
    );
  }
  const live = [...bodies.values()];
  const radii = nodes.map(nodeRadius);
  const springs = hierarchy.map(([a, b]) => [bodies.get(a)!, bodies.get(b)!]);
  let alpha = 1;
  function tick() {
    for (let i = 0; i < live.length; i++)
      for (let j = i + 1; j < live.length; j++) {
        const p = live[i],
          q = live[j];
        const dx = p.x - q.x,
          dy = p.y - q.y;
        const d2 = dx * dx + dy * dy + 0.01,
          d = Math.sqrt(d2),
          min = p.r + q.r + 0.55 * Math.sqrt(space);
        const f = ((3 / d2 + Math.max(0, min - d) * 0.9) / d) * alpha;
        p.vx += dx * f;
        p.vy += dy * f;
        q.vx -= dx * f;
        q.vy -= dy * f;
      }
    for (const [p, q] of springs) {
      const dx = q.x - p.x,
        dy = q.y - p.y,
        d = Math.hypot(dx, dy) + 0.001;
      const f = ((d - (p.r + q.r + 1.4) * space) * 0.09 * alpha) / d;
      p.vx += dx * f;
      p.vy += dy * f;
      q.vx -= dx * f;
      q.vy -= dy * f;
    }
    live.forEach((b, i) => {
      const gravity = (b.top ? 0.02 : 0.004) * alpha;
      b.vx = (b.vx - b.x * gravity) * 0.8;
      b.vy = (b.vy - b.y * gravity) * 0.8;
      const limit = Math.max(1, Math.hypot(b.vx, b.vy) / 1.2);
      b.vx /= limit;
      b.vy /= limit;
      b.x += b.vx;
      b.y += b.vy;
      b.r += (radii[i] - b.r) * 0.12;
    });
    alpha *= 0.993;
  }
  return {
    bodies,
    advance(count: number) {
      for (let i = 0; i < count && alpha > 0.03; i++) tick();
    },
  };
}

type Plan = { id: string; ext: number[]; kids: Plan[]; dx: number; dy: number; plane: number };
export interface Ring {
  id: string;
  x: number;
  y: number;
  depth: number;
  r: number;
}

// Each extent is the reach of a subtree on one layer. Only peers at equal depth collide.
function layered(nodes: MapTopic[], gap: number) {
  const byId = new Map(nodes.map((n) => [n.slug, n]));
  const roots = nodes.filter((n) => !n.parent).map((n) => n.slug);
  function plan(id: string): Plan {
    const node = byId.get(id);
    const r = node ? 2.2 * nodeRadius(node) : 0;
    const kids = (node ? node.children.filter((k) => byId.has(k)) : roots).map(plan);
    const ext = [r + (node?.section ? 0.6 : 0.35)];
    const result = { id, ext, kids, dx: 0, dy: 0, plane: 0 };
    if (!kids.length) return result;
    const widths = kids.map((k) => 2 * Math.max(...k.ext) + 0.8);
    const total = widths.reduce((a, b) => a + b, 0);
    let offset = 0;
    const angles = widths.map((w) => {
      const angle = -Math.PI / 2 + ((offset + w / 2) / total) * 2 * Math.PI;
      offset += w;
      return angle;
    });
    let radius = r + Math.max(...kids.map((k) => k.ext[0])) + 0.4;
    for (const [i, a] of kids.entries())
      for (let j = 0; j < i; j++) {
        const b = kids[j];
        const need = 0.8 + Math.max(...a.ext.slice(0, b.ext.length).map((e, d) => e + b.ext[d]));
        const chord = 2 * Math.sin((angles[i] - angles[j]) / 2);
        while (radius * chord < need) radius *= 1.04;
      }
    kids.forEach((k, i) => {
      k.dx = Math.cos(angles[i]) * radius;
      k.dy = Math.sin(angles[i]) * radius;
      k.ext.forEach((e, j) => {
        ext[j + 1] = Math.max(ext[j + 1] ?? 0, radius + e);
      });
    });
    result.plane = radius + Math.max(...kids.map((k) => 2.2 * nodeRadius(byId.get(k.id)!))) + 0.5;
    return result;
  }
  const positions = new Map<string, Position>();
  const rings: Ring[] = [];
  const middle = (1 + Math.max(1, ...nodes.map((n) => n.depth))) / 2;
  function assign(p: Plan, x: number, y: number, depth: number) {
    if (p.id) {
      positions.set(p.id, [x, (middle - depth) * gap, y]);
      if (p.kids.length) rings.push({ id: p.id, x, y, depth: depth + 1, r: p.plane });
    }
    for (const k of p.kids) assign(k, x + k.dx, y + k.dy, depth + 1);
  }
  assign(plan(''), 0, 0, 0);
  return { positions, rings };
}

export function layoutGraph(data: MapData, state: MapState) {
  const view = visibleTree(data.topics, data.links, state.expanded);
  const gap = layers[state.step - 1];
  const { positions, rings } = layered(view.nodes, gap);
  const scale = MAP_RADIUS / Math.max(5, ...Array.from(positions.values(), (p) => Math.hypot(...p)));
  const nodes = view.nodes.map((node) => ({
    ...node,
    radius: nodeRadius(node),
    position: positions.get(node.slug)!.map((v) => v * scale) as Position,
  }));
  return {
    ...view,
    nodes,
    positions,
    rings,
    gap,
    state,
    groups: new Set(data.topics.filter((n) => n.section).map((n) => n.slug)),
  };
}
export type Layout = ReturnType<typeof layoutGraph>;
