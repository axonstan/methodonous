/** A source of uniform numbers in [0, 1). Visualizations pass Math.random, tests pass a seeded one. */
export type Rng = () => number;

/** Small seeded generator: the same seed gives the same sequence. */
export function mulberry32(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal by the Box-Muller transform. */
export const randn = (rng: Rng = Math.random) => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());

export const randExp = (rng: Rng = Math.random, rate = 1) => -Math.log(1 - rng()) / rate;

/** A whole number from `from` to `to`, both included. */
export const randInt = (rng: Rng, from: number, to: number) => from + Math.floor(rng() * (to - from + 1));

/** The index of a category drawn with the given probabilities (they sum to 1). */
export function randCategorical(rng: Rng, probs: readonly number[]) {
  let u = rng();
  for (let i = 0; i < probs.length - 1; i++) {
    if (u < probs[i]) return i;
    u -= probs[i];
  }
  return probs.length - 1;
}
