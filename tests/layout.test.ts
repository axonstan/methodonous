import { expect, test } from 'vitest';
import { layoutGraph, simulation } from '@/content/layout';
import { fileURLToPath } from 'node:url';
import { buildGraph } from '@/content/graph';
import { loadNotes } from '@/content/load';
import { buildTree } from '@/content/views';
import type { MapData, MapState } from '@/world/data';
import { createProjection } from '@/world/projection';

const notes = loadNotes(fileURLToPath(new URL('../content/notes', import.meta.url)));
const data: MapData = {
  links: buildGraph(notes).edges,
  topics: buildTree(notes).map((n) => ({ ...n, section: !!n.children.length, state: 'article', title: n.slug })),
};
const expanded = data.topics.filter((n) => n.section).map((n) => n.slug);
const state: MapState = { expanded, mode: '2d', step: 3 };

test('opening a second branch continues the first animation and reduced motion finishes immediately', () => {
  const project = createProjection();
  const controls = { yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0 };
  const roots = data.topics.filter((n) => n.section && !n.parent);
  const first = roots[0];
  const second = roots[1] ?? data.topics.find((n) => n.parent === first.slug && n.section)!;
  const frame = (expanded: string[], still: boolean) =>
    project(layoutGraph(data, { ...state, expanded }), 960, 720, controls, still).at;
  frame([], true);
  const start = frame([first.slug], false).get(first.children[0])!;
  const next = frame([first.slug, second.slug], false);
  const child = next.get(second.children[0])!;
  expect(start.opacity).toBeGreaterThan(0);
  expect(next.get(first.children[0])!.opacity).toBeGreaterThan(start.opacity);
  expect(child.opacity).toBeLessThan(1);
  const end = frame([first.slug, second.slug], true).get(second.children[0])!;
  expect(end.opacity).toBe(1);
  expect(end.r).toBeGreaterThan(child.r);
});

test('both layouts keep the published tree and links across languages and opening orders', () => {
  const flat = layoutGraph(data, state);
  const other = { ...data, topics: data.topics.map((n) => ({ ...n, title: 'translated' })) };
  const deep = layoutGraph(other, { expanded: [...expanded].reverse(), mode: '3d', step: 5 });
  expect(flat.nodes).toHaveLength(notes.length);
  expect(flat.nodes.map((n) => n.slug)).toEqual(deep.nodes.map((n) => n.slug));
  expect(flat.hierarchy).toEqual(deep.hierarchy);
  expect(flat.edges).toEqual(deep.edges);
  for (const node of [...flat.nodes, ...deep.nodes]) expect(node.position.every(Number.isFinite)).toBe(true);
  const sim = simulation(flat.nodes, flat.hierarchy, 3);
  sim.advance(500);
  for (const p of sim.bodies.values()) expect(Number.isFinite(p.x + p.y)).toBe(true);
  expect(deep.rings.map((r) => r.id).sort()).toEqual([...expanded].sort());
  for (const [a, b] of deep.hierarchy) expect(deep.positions.get(a)![1] - deep.positions.get(b)![1]).toBe(10);
});

test('both views work with no topics or a single topic', () => {
  for (const mode of ['2d', '3d'] as const) {
    for (const count of [0, 1]) {
      const topics = data.topics.slice(0, count);
      const view = layoutGraph({ topics, links: [] }, { mode, step: 3, expanded: [] });
      expect(view.nodes).toHaveLength(count);
      if (count) expect(view.nodes[0].position.every(Number.isFinite)).toBe(true);
    }
  }
});

test('only hierarchy affects placement and increasing spacing stretches the branches', () => {
  const graph = layoutGraph(data, state);
  const noLinks = layoutGraph({ ...data, links: [] }, state);
  const settle = (view: typeof graph, step: number) => {
    const sim = simulation(view.nodes, view.hierarchy, step);
    sim.advance(510);
    return sim.bodies;
  };
  expect(settle(graph, 3)).toEqual(settle(noLinks, 3));
  const length = (step: number) => {
    const at = settle(graph, step);
    return graph.hierarchy.reduce((sum, [a, b]) => {
      const p = at.get(a)!,
        q = at.get(b)!;
      return sum + Math.hypot(p.x - q.x, p.y - q.y);
    }, 0);
  };
  expect(length(5)).toBeGreaterThan(length(1));
});

test('each open section has a disc enclosing its direct children one level down', () => {
  const graph = layoutGraph(data, { ...state, mode: '3d' });
  for (const ring of graph.rings) {
    const parent = graph.nodes.find((n) => n.slug === ring.id)!;
    expect(ring.depth).toBe(parent.depth + 1);
    for (const slug of parent.children) {
      const [x, , z] = graph.positions.get(slug)!;
      expect(Math.hypot(x - ring.x, z - ring.y)).toBeLessThan(ring.r);
    }
  }
});
