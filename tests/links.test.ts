import { toHtml } from 'hast-util-to-html';
import { expect, test } from 'vitest';
import { buildGraph } from '@/content/graph';
import { loadNotes } from '@/content/load';
import { renderArticle } from '@/content/render';
import { note, notesDir } from './helpers/notes.ts';

const render = (body: string, topics = ['rag', 'llm']) =>
  toHtml(renderArticle(body, { locale: 'en', topics: new Set(topics) }).tree);

test('a link with its own text points at the topic in the same language', () => {
  expect(render('Есть [[rag|поиск по документам]].')).toContain(
    '<a href="/en/knowledge/rag" data-topic="rag">поиск по документам</a>',
  );
});

test('a link without text shows the name as written', () => {
  expect(render('См. [[llm]].')).toContain('<a href="/en/knowledge/llm" data-topic="llm">llm</a>');
});

test('a link to an unwritten note is plain text', () => {
  const html = render('См. [[agents|агенты]] и [[mcp]].');
  expect(html).toContain('См. агенты и mcp.');
  expect(html).not.toContain('<a');
});

test('brackets inside code stay as written', () => {
  expect(render('`[[rag]]`')).toContain('<code>[[rag]]</code>');
});

test('repeated and mutual links make one connection', () => {
  const dir = notesDir({
    'llm.md': note('LLM', '[[rag]], ещё раз [[rag|поиск]], и сама [[llm]].'),
    'rag.md': note('RAG', 'Назад к [[llm]].'),
  });
  expect(buildGraph(loadNotes(dir)).edges).toEqual([['llm', 'rag']]);
});

test('a link to an unwritten note warns and adds no connection', () => {
  const graph = buildGraph(loadNotes(notesDir({ 'llm.md': note('LLM', '[[agents]] и `[[llm]]`') })));
  expect(graph.edges).toEqual([]);
  expect(graph.warnings).toEqual([expect.stringMatching(/llm\.md.*agents/)]);
});

test('connections come only from the Russian originals', () => {
  const dir = notesDir({
    'llm.md': note('LLM', 'Без ссылок.'),
    'llm.en.md': note('LLM', 'See [[rag]].'),
    'rag.md': note('RAG'),
  });
  expect(buildGraph(loadNotes(dir)).edges).toEqual([]);
});
