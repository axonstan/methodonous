// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { DotBoard, PRESETS, XMAX, dotStats } from '@/viz/stats/DotBoard';

afterEach(cleanup);

test('every preset has twelve points inside the board', () => {
  for (const xs of Object.values(PRESETS)) {
    expect(xs).toHaveLength(12);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThanOrEqual(XMAX);
  }
});

test('statistics of the points: moments, median and shape', () => {
  const st = dotStats([2, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 9, 13, 17]);
  expect(st.mean).toBeCloseTo(6.625, 10);
  expect(st.median).toBeCloseTo(5.25, 10);
  expect(st.variance).toBeCloseTo(17.8385, 3);
  expect(st.central3).toBeCloseTo(98.2148, 3);
  expect(st.skew).toBeCloseTo(1.3036, 3);
  expect(st.kurt).toBeCloseTo(0.6852, 3);
  expect(st.raw3).toBeCloseTo(743.53, 2);
});

test('a point is a slider that moves with the arrow keys and stops at the edges', () => {
  const onChange = vi.fn();
  render(<DotBoard xs={[1, 19.9]} onChange={onChange} label={(i) => `Точка ${i + 1}`} caption="Точки на оси" />);
  const first = screen.getByRole('slider', { name: 'Точка 1' });
  expect(first.getAttribute('aria-valuenow')).toBe('1');
  fireEvent.keyDown(first, { key: 'ArrowRight' });
  expect(onChange).toHaveBeenLastCalledWith([1.25, 19.9]);
  fireEvent.keyDown(first, { key: 'ArrowLeft' });
  expect(onChange).toHaveBeenLastCalledWith([0.75, 19.9]);
  fireEvent.keyDown(screen.getByRole('slider', { name: 'Точка 2' }), { key: 'ArrowRight' });
  expect(onChange).toHaveBeenLastCalledWith([1, XMAX]);
});
