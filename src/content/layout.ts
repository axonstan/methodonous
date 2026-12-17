import { forceCenter, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationNode } from 'd3-force-3d';
import type { Edge } from './graph.ts';

export type Position = [number, number, number];

export const MAP_RADIUS = 10;

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const DEPTH = 0.35;

/** A number in [-1, 1] that depends only on the topic's name. */
function depthOf(slug: string) {
  let hash = 2166136261;
  for (const char of slug) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  return (hash / 4294967295) * 2 - 1;
}

/**
 * Force layout with a fixed seed: the same notes always give the same map.
 * Forces act in the plane facing the camera, so labels do not hide each other;
 * depth comes from the name and shows when the map is turned.
 */
export function layoutGraph(slugs: string[], edges: Edge[]): Record<string, Position> {
  const nodes: SimulationNode[] = [...slugs].sort().map((id) => ({ id }));
  const links = edges.map(([source, target]) => ({ source, target })).sort((a, b) =>
    `${a.source} ${a.target}`.localeCompare(`${b.source} ${b.target}`, 'en'),
  );

  forceSimulation(nodes, 2)
    .randomSource(seededRandom(7))
    .force('charge', forceManyBody().strength(-30))
    .force('link', forceLink(links).id((node) => node.id).distance(6))
    // Keeps topics without links from drifting away and shrinking the rest.
    .force('x', forceX(0).strength(0.1))
    .force('y', forceY(0).strength(0.1))
    .force('center', forceCenter(0, 0))
    .stop()
    .tick(300);

  const spread = Math.max(0, ...nodes.map((node) => Math.hypot(node.x ?? 0, node.y ?? 0)));
  const flat = nodes.map((node) => [node.x ?? 0, node.y ?? 0, depthOf(node.id) * spread * DEPTH]);
  const middle = flat.reduce((sum, [, , z]) => sum + z, 0) / (flat.length || 1);
  const centered = flat.map(([x, y, z]) => [x, y, z - middle]);

  const radius = Math.max(0, ...centered.map((place) => Math.hypot(...place)));
  const scale = radius > 1e-6 ? MAP_RADIUS / radius : 0;
  return Object.fromEntries(
    nodes.map((node, i) => [node.id, centered[i].map((v) => v * scale || 0) as Position]),
  );
}
