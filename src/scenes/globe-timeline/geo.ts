export type LonLat = [number, number];
export type Vector = [number, number, number];

const RAD = Math.PI / 180;

export const sortByTime = <T extends { year: number }>(events: T[]) => [...events].sort((a, b) => a.year - b.year);

export const formatYear = (year: number, beforeEra: string) => (year < 0 ? `${-year} ${beforeEra}` : String(year));

/** The point on a sphere, matching how three.js wraps an equirectangular texture. */
export function onSphere(lat: number, lon: number, radius: number): Vector {
  const phi = (lon + 180) * RAD;
  const theta = (90 - lat) * RAD;
  return [
    -radius * Math.cos(phi) * Math.sin(theta),
    radius * Math.cos(theta),
    radius * Math.sin(phi) * Math.sin(theta),
  ];
}

/** Rotation of the globe that brings the place to face the camera. */
export const facing = (lat: number, lon: number) => ({ pitch: lat * RAD, yaw: -Math.PI / 2 - lon * RAD });

/** The angle equal to `target` that is closest to `current`. */
export const shortestTurn = (current: number, target: number) =>
  target + Math.round((current - target) / (2 * Math.PI)) * 2 * Math.PI;

/** Makes longitudes continuous, so a ring crossing the 180th meridian does not span the map. */
export function unwrap(ring: LonLat[]): LonLat[] {
  let previous = ring[0]?.[0] ?? 0;
  const out = ring.map(([lon, lat]): LonLat => {
    const next = lon + Math.round((previous - lon) / 360) * 360;
    previous = next;
    return [next, lat];
  });
  const [first, last] = [out[0], out.at(-1)];
  if (!first || !last || Math.abs(last[0] - first[0]) <= 180) return out;
  // The ring goes all the way round, so it encircles a pole: close it through that pole.
  const pole = first[1] < 0 ? -90 : 90;
  return [...out, [last[0], pole], [first[0], pole]];
}

/** True for edges that exist only because the data was cut at the pole or at the 180th meridian. */
const isCut = (a: LonLat, b: LonLat) =>
  (Math.abs(a[1]) > 89.9 && Math.abs(b[1]) > 89.9) || (Math.abs(a[0]) > 179.9 && Math.abs(b[0]) > 179.9);

/** Pairs of neighbouring points that are real lines on the map. */
export function lineSegments(lines: LonLat[][]): [LonLat, LonLat][] {
  return lines.flatMap((line) =>
    line.slice(1).flatMap((point, i): [LonLat, LonLat][] =>
      // A step across the whole width is a jump from one edge to the other.
      Math.abs(point[0] - line[i][0]) > 180 || isCut(line[i], point) ? [] : [[line[i], point]],
    ),
  );
}

/** Adds points so that no step is longer than `step` degrees. */
export function densify(line: LonLat[], step: number): LonLat[] {
  return line.flatMap((point, i): LonLat[] => {
    const next = line[i + 1];
    if (!next) return [point];
    const count = Math.ceil(Math.max(Math.abs(next[0] - point[0]), Math.abs(next[1] - point[1])) / step) || 1;
    return Array.from({ length: count }, (_, k) => [
      point[0] + ((next[0] - point[0]) * k) / count,
      point[1] + ((next[1] - point[1]) * k) / count,
    ]);
  });
}
