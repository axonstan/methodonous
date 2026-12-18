/** Probability distributions used by the statistics visualizations. Accuracy is that of a picture, about 1e-7. */

const LANCZOS = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];

/** ln Γ(x) for x > 0. */
export function lgamma(x: number): number {
  let y = x;
  let t = x + 5.5;
  t -= (x + 0.5) * Math.log(t);
  let s = 1.000000000190015;
  for (const c of LANCZOS) s += c / ++y;
  return -t + Math.log((2.5066282746310005 * s) / x);
}

/** Error function (Abramowitz and Stegun 7.1.26). */
export function erf(value: number): number {
  const sign = Math.sign(value);
  const x = Math.abs(value);
  const t = 1 / (1 + 0.3275911 * x);
  const poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  return sign * (1 - poly * Math.exp(-x * x));
}

/** The smallest x in [lo, hi] where the increasing function `cdf` reaches p. */
function invert(cdf: (x: number) => number, p: number, lo: number, hi: number): number {
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (cdf(mid) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// Normal
export const normPdf = (x: number, mean = 0, sd = 1) =>
  Math.exp(-((x - mean) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
export const normCdf = (x: number, mean = 0, sd = 1) => 0.5 * (1 + erf((x - mean) / (sd * Math.SQRT2)));
export const normPpf = (p: number, mean = 0, sd = 1) => mean + sd * invert((z) => normCdf(z), p, -12, 12);

// Student
export const tPdf = (x: number, df: number) =>
  (Math.exp(lgamma((df + 1) / 2) - lgamma(df / 2)) / Math.sqrt(df * Math.PI)) * (1 + (x * x) / df) ** (-(df + 1) / 2);

function betacf(a: number, b: number, x: number): number {
  const tiny = 1e-300;
  const guard = (v: number) => (Math.abs(v) < tiny ? tiny : v);
  let c = 1;
  let d = 1 / guard(1 - ((a + b) * x) / (a + 1));
  let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((a - 1 + m2) * (a + m2));
    d = 1 / guard(1 + aa * d);
    c = guard(1 + aa / c);
    h *= d * c;
    aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + 1 + m2));
    d = 1 / guard(1 + aa * d);
    c = guard(1 + aa / c);
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 3e-12) break;
  }
  return h;
}

/** Regularized incomplete beta function I_x(a, b). */
export function betai(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (front * betacf(a, b, x)) / a : 1 - (front * betacf(b, a, 1 - x)) / b;
}

/** P(|T| > t) for Student's t with `df` degrees of freedom. */
export const tTwoTail = (t: number, df: number) => betai(df / 2, 0.5, df / (df + t * t));
export const tCdf = (x: number, df: number) => (x >= 0 ? 1 - tTwoTail(x, df) / 2 : tTwoTail(-x, df) / 2);
export const tPpf = (p: number, df: number) => invert((x) => tCdf(x, df), p, -400, 400);

// Binomial
export const binomPmf = (n: number, k: number, p: number) =>
  k < 0 || k > n
    ? 0
    : p === 0
      ? Number(k === 0)
      : p === 1
        ? Number(k === n)
        : Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p));
export const binomCdf = (n: number, k: number, p: number) => {
  let total = 0;
  for (let i = 0; i <= Math.min(Math.floor(k), n); i++) total += binomPmf(n, i, p);
  return Math.min(1, total);
};

// Poisson
export const poisPmf = (k: number, rate: number) => (k < 0 ? 0 : Math.exp(k * Math.log(rate) - rate - lgamma(k + 1)));
export const poisCdf = (k: number, rate: number) => {
  let total = 0;
  for (let i = 0; i <= Math.floor(k); i++) total += poisPmf(i, rate);
  return Math.min(1, total);
};

// Exponential
export const expPdf = (x: number, rate = 1) => (x < 0 ? 0 : rate * Math.exp(-rate * x));
export const expCdf = (x: number, rate = 1) => (x < 0 ? 0 : 1 - Math.exp(-rate * x));
export const expPpf = (p: number, rate = 1) => -Math.log(1 - p) / rate;

// Uniform
export const unifPdf = (x: number, a = 0, b = 1) => (x < a || x > b ? 0 : 1 / (b - a));
export const unifCdf = (x: number, a = 0, b = 1) => (x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a));
export const unifPpf = (p: number, a = 0, b = 1) => a + p * (b - a);
