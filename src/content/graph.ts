import { remarkWikilinks } from './wikilinks.ts';
import { parseMarkdown } from './markdown.ts';
import type { Note } from './load.ts';

export type Edge = [string, string];

export interface Graph {
  edges: Edge[];
  warnings: string[];
}

function linkTargets(body: string): string[] {
  const targets: string[] = [];
  remarkWikilinks({ href: ({ target }) => void targets.push(target) })(parseMarkdown(body));
  return targets;
}

/** Connections between published notes, taken from the Russian originals only. */
export function buildGraph(notes: Note[]): Graph {
  const slugs = new Set(notes.map((note) => note.slug));
  const edges = new Map<string, Edge>();
  const warnings: string[] = [];

  for (const note of notes) {
    for (const target of new Set(linkTargets(note.texts.ru.body))) {
      if (!slugs.has(target)) {
        warnings.push(`${note.texts.ru.file}: link to an unwritten note "${target}"`);
        continue;
      }
      if (target === note.slug) continue;
      const edge = [note.slug, target].sort() as Edge;
      edges.set(edge.join(' '), edge);
    }
  }

  return { edges: [...edges.keys()].sort().map((key) => edges.get(key)!), warnings };
}
