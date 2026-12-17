import type { Edge } from './graph.ts';
import { layoutGraph, type Position } from './layout.ts';

/** The part of a note that places it on the map. */
export interface Topic {
  slug: string;
  parent?: string;
}

/** Two nodes and how many links between topics the line stands for. */
export type WeightedEdge = [string, string, number];

/** What one screen of the map holds. */
export interface View {
  /** A ghost is a neighbour from outside the section, drawn muted. */
  nodes: { slug: string; ghost: boolean }[];
  edges: WeightedEdge[];
}

/** The key of the top level: not a slug, so no topic can take it. */
export const TOP = '';

/** The topic itself and every section around it, inner first. */
function pathOf(parents: Map<string, string | undefined>, slug: string): string[] {
  const path: string[] = [];
  for (let at: string | undefined = slug; at !== undefined; at = parents.get(at)) path.push(at);
  return path;
}

/** The topics lying directly in a section, and the links seen from there. */
export function levelView(topics: Topic[], edges: Edge[], section: string): View {
  const parents = new Map(topics.map((topic) => [topic.slug, topic.parent]));
  const members = topics.filter((topic) => (topic.parent ?? TOP) === section).map((topic) => topic.slug);
  const inside = new Set(members);
  const way = new Set(section === TOP ? [] : pathOf(parents, section));

  /** The node that stands for a topic on this screen, or nothing for one on the way here. */
  const shown = (slug: string) => {
    const path = pathOf(parents, slug);
    const member = path.find((at) => inside.has(at));
    if (member) return member;
    if (way.has(slug)) return undefined;
    // The first section, going up, that hangs off the way to here.
    return path.find((at) => way.has(parents.get(at) ?? TOP) || parents.get(at) === undefined);
  };

  const ghosts = new Set<string>();
  const lines = new Map<string, WeightedEdge>();
  for (const [a, b] of edges) {
    const [x, y] = [shown(a), shown(b)];
    if (!x || !y || x === y || (!inside.has(x) && !inside.has(y))) continue;
    for (const end of [x, y]) if (!inside.has(end)) ghosts.add(end);
    const [first, second] = [x, y].sort();
    const key = `${first} ${second}`;
    lines.set(key, [first, second, (lines.get(key)?.[2] ?? 0) + 1]);
  }

  return {
    nodes: [
      ...members.map((slug) => ({ slug, ghost: false })),
      ...[...ghosts].sort().map((slug) => ({ slug, ghost: true })),
    ],
    edges: [...lines.keys()].sort().map((key) => lines.get(key)!),
  };
}

/** Every leaf topic at once: sections are not drawn, nor are links to them. */
export function leavesView(topics: Topic[], edges: Edge[]): View {
  const sections = new Set(topics.map((topic) => topic.parent));
  const leaves = topics.map((topic) => topic.slug).filter((slug) => !sections.has(slug));
  const shown = new Set(leaves);
  return {
    nodes: leaves.map((slug) => ({ slug, ghost: false })),
    edges: edges.filter(([a, b]) => shown.has(a) && shown.has(b)).map(([a, b]) => [a, b, 1]),
  };
}

export interface PlacedView {
  nodes: { slug: string; ghost: boolean; position: Position }[];
  edges: WeightedEdge[];
}

export interface Views {
  /** By the slug of the section; the top level under `TOP`. */
  levels: Record<string, PlacedView>;
  all: PlacedView;
}

function place(view: View): PlacedView {
  const at = layoutGraph(view.nodes.map((node) => node.slug), view.edges.map(([a, b]) => [a, b]));
  return { nodes: view.nodes.map((node) => ({ ...node, position: at[node.slug] })), edges: view.edges };
}

/** All screens of the map, laid out at build time: a place never depends on the way there. */
export function buildViews(topics: Topic[], edges: Edge[]): Views {
  const sections = [TOP, ...new Set(topics.flatMap((topic) => topic.parent ?? []))];
  return {
    levels: Object.fromEntries(sections.map((section) => [section, place(levelView(topics, edges, section))])),
    all: place(leavesView(topics, edges)),
  };
}
