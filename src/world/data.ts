import type { Edge } from '../content/graph.ts';
import type { PlacedView, Views } from '../content/views.ts';
import type { Route } from './route.ts';

export interface MapTopic {
  slug: string;
  /** In the current language; the Russian one when there is no translation. */
  title: string;
  state: 'article' | 'scene' | 'untranslated';
  /** Holds other topics: the map opens it as a level of its own. */
  section: boolean;
  parent?: string;
}

export interface MapData extends Views {
  topics: MapTopic[];
  /** Links between the topics themselves, whatever section they lie in. */
  links: Edge[];
}

/** The key of the view of all topics: not a slug, so no section can take it. */
export const ALL = '*';

/** The level a topic lies on; '' is the top one. */
export const levelOf = (data: MapData, slug: string) => data.topics.find((topic) => topic.slug === slug)?.parent ?? '';

export const placedView = (data: MapData, key: string): PlacedView => (key === ALL ? data.all : data.levels[key]);

/**
 * The view of the map for an address. Beside an article the view that was
 * `shown` stays while it holds the node of the topic.
 */
export function viewFor(data: MapData, route: Route, shown?: string): string {
  if (route.kind === 'map') {
    if (route.all) return ALL;
    return route.section && data.levels[route.section] ? route.section : '';
  }
  if (route.kind !== 'topic') return '';
  const held = shown !== undefined && placedView(data, shown)?.nodes.some((node) => node.slug === route.slug && !node.ghost);
  return held ? shown : levelOf(data, route.slug);
}
