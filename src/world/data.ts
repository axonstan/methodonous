import type { Edge } from '../content/graph.ts';
import type { Branch } from '../content/views.ts';
import type { Route } from './route.ts';

export interface MapTopic extends Branch {
  title: string;
  state: 'article' | 'scene' | 'untranslated';
  section: boolean;
}

export interface MapData {
  topics: MapTopic[];
  links: Edge[];
}

export interface MapState {
  expanded: string[];
  mode: '2d' | '3d';
  step: number;
}

export function readMap(tree: Branch[], route: Route, search: string): MapState {
  const params = new URLSearchParams(search);
  const keys = new Set(params.getAll('e'));
  if (route.kind === 'map' && route.section) keys.add(route.section);
  const all = keys.has('*') || (route.kind === 'map' && route.all);
  // Walk upwards once to add every required ancestor, including the article's path.
  for (let i = tree.length - 1; i >= 0; i--) {
    const { slug, parent, children } = tree[i];
    if (parent && ((children.length && keys.has(slug)) || (route.kind === 'topic' && route.slug === slug))) {
      keys.add(parent);
    }
  }
  const step = params.get('s') ?? '';
  return {
    expanded: tree.filter((n) => n.children.length && (all || keys.has(n.slug))).map((n) => n.slug),
    mode: params.get('m') === '3d' ? '3d' : '2d',
    step: /^[1-5]$/.test(step) ? Number(step) : 3,
  };
}

export function mapQuery(tree: Branch[], { expanded, mode, step }: MapState) {
  const params = new URLSearchParams();
  if (expanded.length && expanded.length === tree.filter((n) => n.children.length).length) params.set('e', '*');
  else for (const slug of expanded) params.append('e', slug);
  if (mode !== '2d') params.set('m', mode);
  if (step !== 3) params.set('s', String(step));
  return params.size ? '?' + params.toString() : '';
}
