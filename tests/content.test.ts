import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { buildGraph } from '@/content/graph';
import { loadNotes } from '@/content/load';

const notes = loadNotes(fileURLToPath(new URL('../content/notes', import.meta.url)));

test('the published notes load and every link leads to a written topic', () => {
  expect(notes.length).toBeGreaterThan(0);
  expect(buildGraph(notes).warnings).toEqual([]);
});
