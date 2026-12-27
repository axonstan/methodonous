import { expect, test } from 'vitest';
import type { Edge } from '@/content/graph';
import { nodeRadius, buildTree, toggleBranch, visibleTree } from '@/content/views';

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

const tree = buildTree(TOPICS);
const links: Edge[] = [
  ['p-value', 'rag'],
  ['rag', 'power'],
  ['power', 'p-value'],
];
const view = (...expanded: string[]) => visibleTree(tree, links, expanded);

test('nearest visible ancestors absorb links without loops', () => {
  expect(view().nodes.map((n) => n.slug)).toEqual(['history', 'math', 'ml']);
  expect(view().edges).toEqual([['math', 'ml', 2]]);
  expect(view('math').edges).toEqual([['ml', 'statistics', 2]]);
  expect(tree.find((n) => n.slug === 'math')).toMatchObject({ leaves: 3, depth: 1 });
  expect(tree.find((n) => n.slug === 'power')).toMatchObject({ leaves: 1, depth: 4 });
});

test('closing a branch forgets its descendants and preserves the other branch', () => {
  const all = ['math', 'ml', 'statistics', 'testing'];
  expect(view(...all)).toEqual(view(...[...all].reverse()));
  expect(view(...all).nodes).toHaveLength(9);
  expect(view(...all).edges).toHaveLength(3);
  const closed = toggleBranch(tree, all, 'math');
  expect(closed).toEqual(['ml']);
  expect(view(...toggleBranch(tree, closed, 'math')).hierarchy).toEqual([
    ['math', 'derivative'],
    ['math', 'statistics'],
    ['ml', 'rag'],
  ]);
});

test('radius is bounded, grows with leaf count and never exceeds the parent', () => {
  const size = (depth: number, leaves: number) => nodeRadius({ depth, leaves });
  expect(size(1, 1)).toBe(0.45);
  expect(size(100, 1)).toBeCloseTo(0.45 * 0.45);
  expect(size(1, 8)).toBeGreaterThan(size(1, 7));
  expect(size(1, 100)).toBeCloseTo(0.45 * 1.8);
  expect(size(1, 1000)).toBe(size(1, 100));
  for (const child of tree) {
    const parent = tree.find((n) => n.slug === child.parent);
    if (parent) expect(nodeRadius(parent)).toBeGreaterThanOrEqual(nodeRadius(child));
  }
});
