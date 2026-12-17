export const X_RANGE = [-4, 4] as const;
export const MIN_H = 0.001;
export const MAX_H = 2;

export const f = (x: number) => Math.sin(x) + (x * x) / 10;
export const tangentSlope = (x: number) => Math.cos(x) + x / 5;
export const secantSlope = (x: number, h: number) => (f(x + h) - f(x)) / h;
