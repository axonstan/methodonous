import { feature, mesh } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { BufferAttribute, BufferGeometry } from 'three';
import { FLAT, RADIUS } from './controls';
import { densify, type LonLat, lineSegments, onSphere, unwrap } from './geo';

type World = Topology<{ countries: GeometryCollection; land: GeometryCollection }>;

/** Natural Earth 1:50m, served by the site itself. */
export async function loadWorld(signal: AbortSignal) {
  const response = await fetch('/data/countries-50m.json', { signal });
  if (!response.ok) throw new Error(`map data: ${response.status}`);
  const topology = (await response.json()) as World;
  const land = feature(topology, topology.objects.land);
  const polygons = land.features.flatMap((item) =>
    item.geometry.type === 'Polygon'
      ? [item.geometry.coordinates]
      : item.geometry.type === 'MultiPolygon'
        ? item.geometry.coordinates
        : [],
  ) as LonLat[][][];
  return {
    polygons,
    coast: mesh(topology, topology.objects.land).coordinates as LonLat[][],
    // Only lines between two countries: the coast is drawn separately.
    borders: mesh(topology, topology.objects.countries, (a, b) => a !== b).coordinates as LonLat[][],
  };
}

export type WorldData = Awaited<ReturnType<typeof loadWorld>>;

function lines(source: LonLat[][], place: (point: LonLat) => number[]) {
  const points = lineSegments(source).flatMap(([a, b]) => {
    const steps = densify([a, b], 2);
    return steps.slice(1).flatMap((point, i) => [...place(steps[i]), ...place(point)]);
  });
  return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
}

export const sphereLines = (source: LonLat[][], lift: number) =>
  lines(source, ([lon, lat]) => onSphere(lat, lon, RADIUS * lift));

export const flatLines = (source: LonLat[][], lift: number) =>
  lines(source, ([lon, lat]) => [(lon / 180) * (FLAT.width / 2), (lat / 90) * (FLAT.height / 2), lift]);

/** Paints sea and land as an equirectangular picture, used by the globe and the flat map alike. */
export function paintLand(canvas: HTMLCanvasElement, polygons: LonLat[][][], sea: string, land: string) {
  const context = canvas.getContext('2d')!;
  const { width, height } = canvas;
  context.fillStyle = sea;
  context.fillRect(0, 0, width, height);
  context.fillStyle = land;
  for (const polygon of polygons) {
    const rings = polygon.map(unwrap);
    // Drawn three times so that a part beyond one edge appears at the other.
    for (const offset of [-360, 0, 360]) {
      context.beginPath();
      for (const ring of rings) {
        ring.forEach(([lon, lat], i) => {
          context[i ? 'lineTo' : 'moveTo'](((lon + offset + 180) / 360) * width, ((90 - lat) / 180) * height);
        });
        context.closePath();
      }
      context.fill('evenodd');
    }
  }
}
