import { expect, test } from 'vitest';
import type { Edge } from '@/content/graph';
import { buildViews, leavesView, levelView } from '@/content/views';

// math { statistics { testing { p-value, power } }, derivative }, ml { rag }, history
const TOPICS = [
  { slug: 'derivative', parent: 'math' },
  { slug: 'history' },
  { slug: 'math' },
  { slug: 'ml' },
  { slug: 'p-value', parent: 'testing' },
  { slug: 'power', parent: 'testing' },
  { slug: 'rag', parent: 'ml' },
  { slug: 'statistics', parent: 'math' },
  { slug: 'testing', parent: 'statistics' },
];

const names = (view: { nodes: { slug: string; ghost: boolean }[] }, ghost = false) =>
  view.nodes.filter((node) => node.ghost === ghost).map((node) => node.slug);

test('a level holds the topics lying directly in it', () => {
  expect(names(levelView(TOPICS, [], ''))).toEqual(['history', 'math', 'ml']);
  expect(names(levelView(TOPICS, [], 'math'))).toEqual(['derivative', 'statistics']);
});

test('links of inner topics join the sections shown, and weigh more the more there are', () => {
  const edges: Edge[] = [
    ['p-value', 'rag'],
    ['derivative', 'rag'],
    ['history', 'power'],
  ];
  expect(levelView(TOPICS, edges, '').edges).toEqual([
    ['history', 'math', 1],
    ['math', 'ml', 2],
  ]);
});

test('a link inside one node of the level is not drawn', () => {
  expect(levelView(TOPICS, [['p-value', 'power']], 'statistics').edges).toEqual([]);
});

test('a link leaving the section shows the neighbour on the first level off the way here', () => {
  const view = levelView(TOPICS, [['p-value', 'derivative'], ['power', 'rag']], 'testing');
  // derivative lies beside statistics, rag under ml beside math.
  expect(names(view, true)).toEqual(['derivative', 'ml']);
  expect(view.edges).toEqual([
    ['derivative', 'p-value', 1],
    ['ml', 'power', 1],
  ]);
});

test('a topic on the way to the section is not a neighbour, nor is the section itself', () => {
  const view = levelView(TOPICS, [['p-value', 'testing'], ['p-value', 'statistics'], ['power', 'math']], 'testing');
  expect(names(view, true)).toEqual([]);
  expect(view.edges).toEqual([]);
});

test('links between two neighbours are not drawn', () => {
  const view = levelView(TOPICS, [['derivative', 'rag'], ['p-value', 'rag'], ['power', 'derivative']], 'testing');
  expect(view.edges).toEqual([
    ['derivative', 'power', 1],
    ['ml', 'p-value', 1],
  ]);
});

test('the top level has no neighbours', () => {
  expect(names(levelView(TOPICS, [['p-value', 'rag']], ''), true)).toEqual([]);
});

test('the view of all topics holds the leaves and only the links between them', () => {
  const view = leavesView(TOPICS, [['p-value', 'rag'], ['p-value', 'testing'], ['derivative', 'ml'], ['history', 'power']]);
  expect(names(view)).toEqual(['derivative', 'history', 'p-value', 'power', 'rag']);
  expect(view.edges).toEqual([
    ['p-value', 'rag', 1],
    ['history', 'power', 1],
  ]);
});

test('every screen of the map is laid out, the same on every build', () => {
  const edges: Edge[] = [['derivative', 'rag'], ['p-value', 'power']];
  const views = buildViews(TOPICS, edges);
  expect(Object.keys(views.levels).sort()).toEqual(['', 'math', 'ml', 'statistics', 'testing']);
  expect(buildViews(TOPICS, edges)).toEqual(views);
  for (const view of [...Object.values(views.levels), views.all]) {
    for (const node of view.nodes) expect(node.position.every(Number.isFinite), node.slug).toBe(true);
  }
});
