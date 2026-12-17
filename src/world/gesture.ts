/** Pixels a pointer may wander and still count as a click. */
export const CLICK_SLOP = 6;

/** Tells a click from a drag and reports how far a drag moved. */
export function dragTracker() {
  let origin: [number, number] | undefined;
  let last: [number, number] = [0, 0];
  let dragged = false;

  return {
    start(x: number, y: number) {
      origin = last = [x, y];
      dragged = false;
    },
    move(x: number, y: number) {
      if (!origin) return;
      dragged ||= Math.hypot(x - origin[0], y - origin[1]) > CLICK_SLOP;
      if (!dragged) return;
      const step = { dx: x - last[0], dy: y - last[1] };
      last = [x, y];
      return step;
    },
    /** True when the press was a drag. */
    end() {
      origin = undefined;
      return dragged;
    },
  };
}
