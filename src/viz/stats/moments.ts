export const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
export const mean = (values: readonly number[]) => sum(values) / values.length;

/** `ddof` 0 divides by n (the variance of the data itself), 1 by n − 1 (the estimate for a population). */
export const variance = (values: readonly number[], ddof = 1) => {
  const m = mean(values);
  return sum(values.map((x) => (x - m) ** 2)) / (values.length - ddof);
};
export const sd = (values: readonly number[], ddof = 1) => Math.sqrt(variance(values, ddof));

const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);

export const median = (values: readonly number[]) => {
  const s = sorted(values);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

/** Quantile with linear interpolation between neighbours; q in [0, 1]. */
export const quantile = (values: readonly number[], q: number) => {
  const s = sorted(values);
  const at = (s.length - 1) * q;
  const low = Math.floor(at);
  return s[low] + (s[Math.min(s.length - 1, low + 1)] - s[low]) * (at - low);
};

/** Raw moment of order k: mean of x^k. */
export const rawMoment = (values: readonly number[], k: number) => mean(values.map((x) => x ** k));

/** Central moment of order k: mean of (x − mean)^k. */
export const centralMoment = (values: readonly number[], k: number) => {
  const m = mean(values);
  return mean(values.map((x) => (x - m) ** k));
};

/** Skewness: third central moment over σ³ (σ of the data itself); 0 for data without spread. */
export const skewness = (values: readonly number[]) => {
  const s = sd(values, 0);
  return s ? centralMoment(values, 3) / s ** 3 : 0;
};

/** Excess kurtosis: fourth central moment over σ⁴, minus 3 (the normal law has 0). */
export const excessKurtosis = (values: readonly number[]) => {
  const v = variance(values, 0);
  return v ? centralMoment(values, 4) / v ** 2 - 3 : 0;
};

/** Counts in equal bins of [lo, hi] and the density (share of all values per unit of x). */
export function histogram(values: readonly number[], lo: number, hi: number, bins: number) {
  const width = (hi - lo) / bins;
  const counts = Array<number>(bins).fill(0);
  for (const v of values) {
    const bin = Math.floor((v - lo) / width);
    if (bin >= 0 && bin < bins) counts[bin]++;
  }
  return {
    width,
    counts,
    centers: counts.map((_, i) => lo + (i + 0.5) * width),
    density: counts.map((c) => c / (values.length * width)),
  };
}
