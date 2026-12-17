// Build-time access to the content. Server components only: it reads the disk.
import { resolve } from 'node:path';
import { buildGraph, type Edge } from './graph';
import { layoutGraph, type Position } from './layout';
import { loadNotes, type Note } from './load';

export interface Site {
  notes: Note[];
  bySlug: Map<string, Note>;
  edges: Edge[];
  positions: Record<string, Position>;
}

export const contentDir = () => resolve(/* turbopackIgnore: true */ process.env.CONTENT_DIR ?? 'content/notes');

let cached: Site | undefined;

export function getSite(): Site {
  // In development the notes change while the server runs.
  if (cached && process.env.NODE_ENV === 'production') return cached;
  const notes = loadNotes(contentDir());
  const { edges, warnings } = buildGraph(notes);
  for (const warning of warnings) console.warn(warning);
  cached = {
    notes,
    bySlug: new Map(notes.map((note) => [note.slug, note])),
    edges,
    positions: layoutGraph(notes.map((note) => note.slug), edges),
  };
  return cached;
}
