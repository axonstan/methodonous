// Build-time access to the content. Server components only: it reads the disk.
import { resolve } from 'node:path';
import { buildGraph, type Edge } from './graph';
import { loadNotes, type Note } from './load';
import { buildViews, type Views } from './views';

export interface Site {
  notes: Note[];
  bySlug: Map<string, Note>;
  edges: Edge[];
  views: Views;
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
    views: buildViews(notes, edges),
  };
  return cached;
}
