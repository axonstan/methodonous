import { expect, test } from 'vitest';
import { f, MAX_H, MIN_H, secantSlope, tangentSlope, X_RANGE } from '@/viz/derivative/math';

test('the tangent slope is the slope of the function', () => {
  for (const x of [-3, 0, 1.5]) expect(tangentSlope(x)).toBeCloseTo((f(x + 1e-6) - f(x - 1e-6)) / 2e-6, 4);
});

test('at the smallest step the two slopes are nearly equal everywhere', () => {
  for (let x = X_RANGE[0]; x <= X_RANGE[1]; x += 0.25) {
    expect(Math.abs(secantSlope(x, MIN_H) - tangentSlope(x))).toBeLessThan(0.01);
  }
});

test('at a large step they differ, so there is something to watch', () => {
  expect(Math.abs(secantSlope(1, MAX_H) - tangentSlope(1))).toBeGreaterThan(0.3);
});
