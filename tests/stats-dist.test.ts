import { expect, test } from 'vitest';
import {
  binomCdf,
  binomPmf,
  expCdf,
  expPpf,
  lgamma,
  normCdf,
  normPdf,
  normPpf,
  poisCdf,
  poisPmf,
  tCdf,
  tPpf,
  tTwoTail,
  unifCdf,
  unifPdf,
  unifPpf,
} from '@/viz/stats/dist';

const range = (n: number) => Array.from({ length: n + 1 }, (_, k) => k);
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

test('log-gamma matches the factorial', () => {
  expect(lgamma(5)).toBeCloseTo(Math.log(24), 8);
});

test('normal density and distribution function at known points', () => {
  expect(normPdf(0)).toBeCloseTo(0.3989423, 6);
  expect(normCdf(1.96)).toBeCloseTo(0.9750021, 5);
  expect(normCdf(0)).toBeCloseTo(0.5, 7);
  expect(normCdf(3) - normCdf(-3)).toBeCloseTo(0.9973, 4);
});

test('normal quantile inverts the distribution function', () => {
  expect(normPpf(0.975)).toBeCloseTo(1.959964, 4);
  expect(normPpf(0.5)).toBeCloseTo(0, 6);
  expect(normPpf(0.84, 10, 2)).toBeCloseTo(10 + 2 * normPpf(0.84), 8);
});

test('Student: tails against reference values', () => {
  expect(tTwoTail(2, 5)).toBeCloseTo(0.1019, 4);
  expect(tPpf(0.975, 5)).toBeCloseTo(2.571, 3);
  expect(tPpf(0.975, 2)).toBeCloseTo(4.303, 3);
  expect(tPpf(0.975, 30)).toBeCloseTo(2.042, 3);
  expect(tCdf(0, 7)).toBeCloseTo(0.5, 10);
  expect(tCdf(-1.3, 7) + tCdf(1.3, 7)).toBeCloseTo(1, 10);
});

test('binomial probabilities sum to one and match a hand calculation', () => {
  expect(binomPmf(10, 3, 0.5)).toBeCloseTo(0.1171875, 10);
  expect(sum(range(20).map((k) => binomPmf(20, k, 0.3)))).toBeCloseTo(1, 10);
  expect(binomPmf(5, 0, 0)).toBe(1);
  expect(binomPmf(5, 5, 1)).toBe(1);
  expect(binomCdf(10, 3, 0.5)).toBeCloseTo(0.171875, 10);
});

test('Poisson probabilities sum to one and match a hand calculation', () => {
  expect(poisPmf(2, 3)).toBeCloseTo((Math.exp(-3) * 9) / 2, 10);
  expect(sum(range(60).map((k) => poisPmf(k, 4)))).toBeCloseTo(1, 10);
  expect(poisCdf(1, 3)).toBeCloseTo(Math.exp(-3) * 4, 10);
});

test('exponential: distribution function and quantile are inverse', () => {
  expect(expCdf(2, 0.5)).toBeCloseTo(1 - Math.exp(-1), 12);
  expect(expPpf(expCdf(1.7, 2), 2)).toBeCloseTo(1.7, 10);
  expect(expCdf(-1, 2)).toBe(0);
});

test('uniform: density, distribution function and quantile', () => {
  expect(unifPdf(0.2, 0, 0.5)).toBe(2);
  expect(unifPdf(0.6, 0, 0.5)).toBe(0);
  expect(unifCdf(0.25, 0, 0.5)).toBe(0.5);
  expect(unifCdf(9, 0, 0.5)).toBe(1);
  expect(unifPpf(0.5, 2, 4)).toBe(3);
});
