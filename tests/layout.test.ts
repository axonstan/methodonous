import { expect, test } from 'vitest';
import { layoutGraph } from '@/content/layout';
import { fileURLToPath } from 'node:url';
import { buildGraph, type Edge } from '@/content/graph';
import { loadNotes } from '@/content/load';
import { buildViews, type PlacedView } from '@/content/views';

const slugs = ['derivative', 'history', 'llm', 'math', 'prompt-injection', 'rag'];
const edges: Edge[] = [['derivative', 'math'], ['llm', 'prompt-injection'], ['llm', 'rag'], ['prompt-injection', 'rag']];

test('two runs give the same coordinates, whatever the input order', () => {
  const first = layoutGraph(slugs, edges);
  expect(layoutGraph(slugs, edges)).toEqual(first);
  expect(layoutGraph([...slugs].reverse(), [...edges].reverse())).toEqual(first);
});

test('every topic gets its own place, spread in all three dimensions', () => {
  const places = Object.values(layoutGraph(slugs, edges));
  expect(places).toHaveLength(slugs.length);
  expect(new Set(places.map(String)).size).toBe(slugs.length);
  for (const axis of [0, 1, 2]) {
    const values = places.map((place) => place[axis]);
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.5);
  }
});

test('the map fits a fixed radius however many topics there are', () => {
  const many = Array.from({ length: 60 }, (_, i) => `t${String(i).padStart(2, '0')}`);
  const radius = Math.max(...Object.values(layoutGraph(many, [])).map((p) => Math.hypot(...p)));
  expect(radius).toBeCloseTo(10, 5);
});

test('one topic sits in the middle and no topics give no places', () => {
  expect(layoutGraph(['only'], [])).toEqual({ only: [0, 0, 0] });
  expect(layoutGraph([], [])).toEqual({});
});

/** The closest two topics as the camera sees them from the front. */
function closest(places: [number, number, number][]) {
  let min = Infinity;
  places.forEach((a, i) => places.slice(i + 1).forEach((b) => (min = Math.min(min, Math.hypot(a[0] - b[0], a[1] - b[1])))));
  return min;
}

test('topics stay apart on screen even when some have no links', () => {
  const positions = layoutGraph(['alpha', 'beta', 'gamma', 'history'], [['alpha', 'beta'], ['alpha', 'gamma']]);
  expect(closest(Object.values(positions))).toBeGreaterThan(4);
});

test('every screen of the map of the published notes keeps its labels apart', () => {
  const notes = loadNotes(fileURLToPath(new URL('../content/notes', import.meta.url)));
  const views = buildViews(notes.map((note) => ({ slug: note.slug, parent: note.parent })), buildGraph(notes).edges);
  const apart = (view: PlacedView) => closest(view.nodes.map((node) => node.position));
  for (const [section, view] of Object.entries(views.levels)) expect(apart(view), `level "${section}"`).toBeGreaterThan(3);
  // All leaf topics at once are tight by nature: this is the floor below which labels collide.
  expect(apart(views.all), 'all leaf topics').toBeGreaterThan(1.5);
});
