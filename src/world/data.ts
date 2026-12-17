import type { Edge } from '../content/graph.ts';
import type { Position } from '../content/layout.ts';

export interface MapNode {
  slug: string;
  /** In the current language; the Russian one when there is no translation. */
  title: string;
  state: 'article' | 'scene' | 'untranslated';
  position: Position;
}

export interface MapData {
  nodes: MapNode[];
  edges: Edge[];
}
