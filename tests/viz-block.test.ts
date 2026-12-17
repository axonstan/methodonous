import { toHtml } from 'hast-util-to-html';
import { expect, test } from 'vitest';
import { loadNotes } from '@/content/load';
import { renderArticle } from '@/content/render';
import { note, notesDir } from './helpers/notes.ts';

const block = (inner: string) => `\`\`\`viz\n${inner}\n\`\`\``;
const load = (body: string) => loadNotes(notesDir({ 'a.md': note('A', body) }));

test('a viz block becomes a visualization between the paragraphs around it', () => {
  const body = `До.\n\n${block('id: derivative')}\n\nПосле.`;
  const html = toHtml(renderArticle(body, { locale: 'ru', topics: new Set() }).tree);
  expect(html).toContain('<p>До.</p>\n<viz-slot data-viz="derivative"></viz-slot>\n<p>После.</p>');
});

test('the same visualization may stand on a page twice', () => {
  const body = `${block('id: derivative')}\n\n${block('id: derivative')}`;
  const html = toHtml(renderArticle(body, { locale: 'ru', topics: new Set() }).tree);
  expect(html.match(/<viz-slot /g)).toHaveLength(2);
});

test('an unknown visualization stops the build with the file and the id', () => {
  expect(() => load(block('id: derivativ'))).toThrow(/a\.md.*derivativ/s);
});

test('a viz block without an id line stops the build', () => {
  expect(() => load(block('derivative'))).toThrow(/a\.md.*id:/s);
});

test('an unknown id in a translation is reported for that file', () => {
  const dir = notesDir({ 'a.md': note('A'), 'a.en.md': note('A', block('id: nothing')) });
  expect(() => loadNotes(dir)).toThrow(/a\.en\.md.*nothing/s);
});
