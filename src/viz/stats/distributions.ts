import { expCdf, expPdf, expPpf, normCdf, normPdf, normPpf, unifCdf, unifPdf, unifPpf } from './dist';

/** A distribution as the pages about the random variable show it. */
export interface Shape {
  kind: 'continuous' | 'discrete';
  /** Values of a discrete variable. */
  values?: readonly number[];
  pdf: (x: number) => number;
  cdf: (x: number) => number;
  ppf: (p: number) => number;
  /** The visible range of x and the top of the density axis. */
  x: readonly [number, number];
  top: number;
  tick: number;
  digits: number;
  /** Starting points a, b (and t) for the sliders, and their step. */
  a0: number;
  b0: number;
  t0: number;
  slider: number;
}

export const SHAPES = {
  norm: {
    kind: 'continuous',
    pdf: (x) => normPdf(x),
    cdf: (x) => normCdf(x),
    ppf: (p) => normPpf(p),
    x: [-4, 4],
    top: 0.45,
    tick: 1,
    digits: 0,
    a0: -1,
    b0: 1,
    t0: 1,
    slider: 0.05,
  },
  exp: {
    kind: 'continuous',
    pdf: (x) => expPdf(x),
    cdf: (x) => expCdf(x),
    ppf: (p) => expPpf(p),
    x: [-0.5, 6],
    top: 1.1,
    tick: 1,
    digits: 0,
    a0: 0.5,
    b0: 2,
    t0: 2,
    slider: 0.05,
  },
  unif: {
    kind: 'continuous',
    pdf: (x) => unifPdf(x, 0, 0.5),
    cdf: (x) => unifCdf(x, 0, 0.5),
    ppf: (p) => unifPpf(p, 0, 0.5),
    x: [-0.25, 0.75],
    top: 2.4,
    tick: 0.25,
    digits: 2,
    a0: 0.1,
    b0: 0.3,
    t0: 0.3,
    slider: 0.01,
  },
  die: {
    kind: 'discrete',
    values: [1, 2, 3, 4, 5, 6],
    pdf: () => 1 / 6,
    cdf: (x) => Math.min(6, Math.max(0, Math.floor(x + 1e-9))) / 6,
    ppf: (p) => Math.max(1, Math.ceil(6 * p - 1e-9)),
    x: [0, 7],
    top: 0.25,
    tick: 1,
    digits: 0,
    a0: 2,
    b0: 4,
    t0: 4,
    slider: 0.5,
  },
} satisfies Record<string, Shape>;

export type ShapeKey = keyof typeof SHAPES;
