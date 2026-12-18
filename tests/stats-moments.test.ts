import { expect, test } from 'vitest';
import {
  centralMoment,
  excessKurtosis,
  histogram,
  mean,
  median,
  quantile,
  rawMoment,
  sd,
  skewness,
  variance,
} from '@/viz/stats/moments';
import { mulberry32, randExp, randn } from '@/viz/stats/sample';

test('mean, median and variance of a small set', () => {
  const xs = [1, 2, 3, 4];
  expect(mean(xs)).toBe(2.5);
  expect(median(xs)).toBe(2.5);
  expect(median([5, 1, 3])).toBe(3);
  expect(variance(xs, 0)).toBeCloseTo(1.25, 12);
  expect(variance(xs, 1)).toBeCloseTo(5 / 3, 12);
  expect(sd(xs, 0)).toBeCloseTo(Math.sqrt(1.25), 12);
});

test('quantile interpolates between order statistics', () => {
  expect(quantile([1, 2, 3, 4, 5], 0.5)).toBe(3);
  expect(quantile([0, 10], 0.25)).toBe(2.5);
});

test('raw and central moments satisfy E[X²] - μ² = σ²', () => {
  const xs = [2, 3, 5, 7, 11];
  expect(rawMoment(xs, 1)).toBeCloseTo(mean(xs), 12);
  expect(centralMoment(xs, 1)).toBeCloseTo(0, 12);
  expect(centralMoment(xs, 2)).toBeCloseTo(variance(xs, 0), 12);
  expect(rawMoment(xs, 2) - mean(xs) ** 2).toBeCloseTo(variance(xs, 0), 12);
});

test('skewness is zero for symmetric data and positive with a long right tail', () => {
  expect(skewness([1, 2, 3, 4, 5])).toBeCloseTo(0, 12);
  expect(skewness([1, 1, 1, 2, 10])).toBeGreaterThan(0.5);
  expect(skewness([4, 4, 4])).toBe(0);
});

test('excess kurtosis: uniform is -1.2, normal is 0', () => {
  const rng = mulberry32(7);
  const uniform = Array.from({ length: 40000 }, rng);
  expect(excessKurtosis(uniform)).toBeCloseTo(-1.2, 1);
  const normal = Array.from({ length: 40000 }, () => randn(rng));
  expect(excessKurtosis(normal)).toBeCloseTo(0, 1);
});

test('the generators have the advertised mean and spread', () => {
  const rng = mulberry32(11);
  const normal = Array.from({ length: 20000 }, () => randn(rng));
  expect(mean(normal)).toBeCloseTo(0, 1);
  expect(sd(normal)).toBeCloseTo(1, 1);
  const waits = Array.from({ length: 20000 }, () => randExp(rng, 0.5));
  expect(mean(waits)).toBeCloseTo(2, 1);
});

test('the same seed gives the same sequence', () => {
  expect(mulberry32(3)()).toBe(mulberry32(3)());
  expect(mulberry32(3)()).not.toBe(mulberry32(4)());
});

test('histogram counts only values inside the range and its density integrates to the share inside', () => {
  const h = histogram([0.1, 0.2, 0.9, 1.5, -3], 0, 1, 2);
  expect(h.counts).toEqual([2, 1]);
  const area = h.density.reduce((a, d) => a + d * h.width, 0);
  expect(area).toBeCloseTo(3 / 5, 12);
  expect(h.centers).toEqual([0.25, 0.75]);
});

test('categorical draw follows the given probabilities', async () => {
  const { randCategorical } = await import('@/viz/stats/sample');
  const rng = mulberry32(5);
  const hits = [0, 0, 0];
  for (let i = 0; i < 30000; i++) hits[randCategorical(rng, [0.2, 0.3, 0.5])]++;
  expect(hits[0] / 30000).toBeCloseTo(0.2, 1);
  expect(hits[2] / 30000).toBeCloseTo(0.5, 1);
  expect(randCategorical(() => 0.999999, [0.5, 0.5])).toBe(1);
});
