import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { loadNotes } from '@/content/load';
import { notesDir } from './helpers/notes.ts';

function examples(): Record<string, string> {
  const readme = readFileSync(new URL('../content/README.md', import.meta.url), 'utf8');
  const blocks = readme.matchAll(/<!-- example: (\S+) -->\n(`{3,})\w*\n([\s\S]*?)\n\2\n/g);
  return Object.fromEntries([...blocks].map((match) => [match[1], `${match[3]}\n`]));
}

test('the examples in content/README.md load as written', () => {
  const files = examples();
  expect(Object.keys(files)).toHaveLength(6);
  const notes = loadNotes(notesDir(files));
  expect(notes.map((note) => note.slug)).toEqual(['my-history', 'my-subtopic', 'my-topic', 'with-viz']);
  expect(notes.find((note) => note.slug === 'my-subtopic')?.parent).toBe('my-topic');
  expect(notes.find((note) => note.slug === 'my-topic')?.locales).toEqual(['ru', 'en']);
});
