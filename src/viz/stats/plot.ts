/** Geometry of a chart: the data-to-pixel scale and the paths drawn through it. */

export interface Margin {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export const WIDTH = 640;
export const HEIGHT = 250;
export const MARGIN: Margin = { left: 40, right: 14, top: 14, bottom: 30 };

export interface Frame {
  width?: number;
  height?: number;
  margin?: Margin;
}

export function makeScale({
  x,
  y,
  width = WIDTH,
  height = HEIGHT,
  margin = MARGIN,
}: Frame & { x: readonly [number, number]; y: readonly [number, number] }) {
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  return {
    width,
    height,
    margin,
    left: margin.left,
    right: width - margin.right,
    top: margin.top,
    bottom: height - margin.bottom,
    px: (value: number) => margin.left + ((value - x[0]) / (x[1] - x[0])) * innerWidth,
    py: (value: number) => height - margin.bottom - ((value - y[0]) / (y[1] - y[0])) * innerHeight,
    ix: (pixel: number) => x[0] + ((pixel - margin.left) / innerWidth) * (x[1] - x[0]),
    iy: (pixel: number) => y[0] + ((height - margin.bottom - pixel) / innerHeight) * (y[1] - y[0]),
  };
}

export type Scale = ReturnType<typeof makeScale>;

/** Axis marks: multiples of `step` from `from` to `to`. */
export function ticks(from: number, to: number, step: number) {
  const out: number[] = [];
  for (let v = Math.ceil(from / step - 1e-9) * step; v <= to + 1e-9; v += step) out.push(Number(v.toFixed(6)));
  return out;
}

/** n + 1 evenly spaced points from `from` to `to`. */
export const grid = (from: number, to: number, n = 400) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

const at = (s: Scale, x: number, y: number) => `${s.px(x).toFixed(1)} ${s.py(y).toFixed(1)}`;

export const linePath = (xs: readonly number[], f: (x: number) => number, s: Scale) =>
  xs.map((x, i) => `${i ? 'L' : 'M'}${at(s, x, f(x))}`).join('');

/** The area under f between a and b, closed along y = 0. */
export const areaPath = (a: number, b: number, f: (x: number) => number, s: Scale, n = 120) =>
  `${linePath(grid(a, b, n), f, s)}L${at(s, b, 0)}L${at(s, a, 0)}Z`;
