import { expect, test } from 'vitest';
import { loadNotes } from '@/content/load';
import { note, notesDir } from './helpers/notes.ts';

const EVENT = `- year: -44
  lat: 41.9
  lon: 12.5
  title: { ru: Иды марта, en: Ides of March }
  text: { ru: Убийство Цезаря, en: Caesar is killed }
`;

test('a note without a title fails with the file name and reason', () => {
  const dir = notesDir({ 'rag.md': '---\ndraft: false\n---\nтекст' });
  expect(() => loadNotes(dir)).toThrow(/rag\.md.*title/s);
});

test('a note without frontmatter fails the same way', () => {
  const dir = notesDir({ 'rag.md': 'просто текст' });
  expect(() => loadNotes(dir)).toThrow(/rag\.md.*title/s);
});

test('a draft is hidden together with its translations', () => {
  const dir = notesDir({
    'rag.md': note('RAG', 'Текст.', 'draft: true\n'),
    'rag.en.md': note('RAG'),
    'llm.md': note('LLM'),
  });
  expect(loadNotes(dir).map((n) => n.slug)).toEqual(['llm']);
});

test('a translation file makes the topic available in that language', () => {
  const dir = notesDir({ 'rag.md': note('Поиск'), 'rag.en.md': note('Retrieval') });
  const [rag] = loadNotes(dir);
  expect(rag.locales).toEqual(['ru', 'en']);
  expect(rag.texts.en?.title).toBe('Retrieval');
});

test('without a translation the topic is available only in Russian', () => {
  const [rag] = loadNotes(notesDir({ 'rag.md': note('Поиск') }));
  expect(rag.locales).toEqual(['ru']);
  expect(rag.texts.en).toBeUndefined();
});

test('a file name that is not a latin slug fails', () => {
  expect(() => loadNotes(notesDir({ 'Поиск.md': note('Поиск') }))).toThrow(/Поиск\.md/);
});

test('an unknown scene fails with its id', () => {
  const dir = notesDir({ 'history.md': note('История', 'Текст.', 'scene: moon\n') });
  expect(() => loadNotes(dir)).toThrow(/history\.md.*moon/s);
});

test('a scene note without its data file fails', () => {
  const dir = notesDir({ 'history.md': note('История', 'Текст.', 'scene: globe-timeline\n') });
  expect(() => loadNotes(dir)).toThrow(/history\.events\.yaml/);
});

test('an event without a required field fails with the file and field', () => {
  const dir = notesDir({
    'history.md': note('История', 'Текст.', 'scene: globe-timeline\n'),
    'history.events.yaml': EVENT.replace('  lat: 41.9\n', ''),
  });
  expect(() => loadNotes(dir)).toThrow(/history\.events\.yaml.*lat/s);
});

test('a scene topic needs every event translated to be available in a language', () => {
  const dir = notesDir({
    'history.md': note('История', 'Текст.', 'scene: globe-timeline\n'),
    'history.en.md': note('History'),
    'history.he.md': note('היסטוריה'),
    'history.events.yaml': EVENT,
  });
  const [history] = loadNotes(dir);
  expect(history.locales).toEqual(['ru', 'en']);
  expect(history.events?.[0]?.year).toBe(-44);
});

const parents = (dir: string) => Object.fromEntries(loadNotes(dir).map((n) => [n.slug, n.parent]));

test('a topic lies in the section its note names, and on the top level without one', () => {
  const dir = notesDir({
    'math.md': note('Математика'),
    'statistics.md': note('Статистика', 'Текст.', 'parent: math\n'),
  });
  expect(parents(dir)).toEqual({ math: undefined, statistics: 'math' });
});

test('the section is taken from the original, not from a translation', () => {
  const dir = notesDir({
    'math.md': note('Математика'),
    'ml.md': note('ML'),
    'rag.md': note('RAG', 'Текст.', 'parent: ml\n'),
    'rag.en.md': note('RAG', 'Text.', 'parent: math\n'),
  });
  expect(parents(dir).rag).toBe('ml');
});

test('a section that has no file fails with the file and the name', () => {
  const dir = notesDir({ 'rag.md': note('RAG', 'Текст.', 'parent: nowhere\n') });
  expect(() => loadNotes(dir)).toThrow(/rag\.md.*nowhere/s);
});

test('sections naming each other fail with the topics of the circle', () => {
  const dir = notesDir({
    'math.md': note('Математика', 'Текст.', 'parent: statistics\n'),
    'statistics.md': note('Статистика', 'Текст.', 'parent: math\n'),
  });
  expect(() => loadNotes(dir)).toThrow(/math\.md.*math.*statistics/s);
});

test('a topic naming itself as its section fails', () => {
  const dir = notesDir({ 'rag.md': note('RAG', 'Текст.', 'parent: rag\n') });
  expect(() => loadNotes(dir)).toThrow(/rag\.md.*circle/s);
});

test('a topic of a draft section moves up to the nearest published one', () => {
  const dir = notesDir({
    'math.md': note('Математика'),
    'statistics.md': note('Статистика', 'Текст.', 'parent: math\ndraft: true\n'),
    'testing.md': note('Гипотезы', 'Текст.', 'parent: statistics\ndraft: true\n'),
    'p-value.md': note('p-value', 'Текст.', 'parent: testing\n'),
  });
  expect(parents(dir)).toEqual({ math: undefined, 'p-value': 'math' });
});

test('a topic of a draft section without a published one above is on the top level', () => {
  const dir = notesDir({
    'ml.md': note('ML', 'Текст.', 'draft: true\n'),
    'rag.md': note('RAG', 'Текст.', 'parent: ml\n'),
  });
  expect(parents(dir)).toEqual({ rag: undefined });
});
