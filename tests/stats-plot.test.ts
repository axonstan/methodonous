import { expect, test } from 'vitest';
import { areaPath, grid, linePath, makeScale, ticks } from '@/viz/stats/plot';

const frame = { width: 100, height: 50, margin: { left: 10, right: 10, top: 5, bottom: 5 } };

test('scale maps the data range onto the inner box and back', () => {
  const s = makeScale({ x: [0, 10], y: [0, 1], ...frame });
  expect(s.px(0)).toBe(10);
  expect(s.px(10)).toBe(90);
  expect(s.py(0)).toBe(45);
  expect(s.py(1)).toBe(5);
  expect(s.ix(s.px(3.5))).toBeCloseTo(3.5, 12);
  expect(s.iy(s.py(0.25))).toBeCloseTo(0.25, 12);
});

test('ticks start at a multiple of the step and stay inside the range', () => {
  expect(ticks(0.5, 5, 1)).toEqual([1, 2, 3, 4, 5]);
  expect(ticks(-1, 1, 0.5)).toEqual([-1, -0.5, 0, 0.5, 1]);
  expect(ticks(0, 0.3, 0.1)).toEqual([0, 0.1, 0.2, 0.3]);
});

test('grid has n + 1 evenly spaced points including both ends', () => {
  expect(grid(0, 1, 4)).toEqual([0, 0.25, 0.5, 0.75, 1]);
});

test('line path draws M then L through the scaled points', () => {
  const s = makeScale({ x: [0, 10], y: [0, 1], ...frame });
  expect(linePath([0, 10], (x) => x / 10, s)).toBe('M10.0 45.0L90.0 5.0');
});

test('area path closes down to the x axis', () => {
  const s = makeScale({ x: [0, 10], y: [0, 1], ...frame });
  const d = areaPath(0, 10, () => 1, s, 2);
  expect(d.startsWith('M10.0 5.0')).toBe(true);
  expect(d.endsWith('L90.0 45.0L10.0 45.0Z')).toBe(true);
});
