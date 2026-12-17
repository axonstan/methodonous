import { toHtml } from 'hast-util-to-html';
import { expect, test } from 'vitest';
import { loadNotes } from '@/content/load';
import { renderArticle } from '@/content/render';
import { note, notesDir } from './helpers/notes.ts';

const load = (body: string, files: Record<string, string> = {}) =>
  loadNotes(notesDir({ 'a.md': note('A', body), ...files }));

test('an image from the assets folder is served by the site', () => {
  const { tree } = renderArticle('![схема](assets/my%20plan.svg)', { locale: 'ru', topics: new Set() });
  expect(toHtml(tree)).toContain('<img src="/content-assets/my%20plan.svg" alt="схема">');
  expect(() => load('![x](assets/my%20plan.svg)', { 'assets/my plan.svg': '<svg/>' })).not.toThrow();
});

test('a missing image stops the build', () => {
  expect(() => load('![x](assets/none.png)')).toThrow(/a\.md.*assets\/none\.png/s);
});

test('an image from another server stops the build', () => {
  expect(() => load('![x](https://example.com/a.png)')).toThrow(/a\.md.*example\.com/s);
});

test('an image outside the assets folder stops the build', () => {
  expect(() => load('![x](assets/../../secret.png)')).toThrow(/assets/);
});

test('an Obsidian embed is reported instead of being published as text', () => {
  expect(() => load('![[scheme.png]]')).toThrow(/a\.md.*!\[\[scheme\.png\]\]/s);
  expect(() => load('`![[scheme.png]]`')).not.toThrow();
});

test('translations are checked too', () => {
  expect(() => load('Текст.', { 'a.en.md': note('A', '![x](assets/none.png)') })).toThrow(/a\.en\.md/);
});
