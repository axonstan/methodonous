import { expect, test } from 'vitest';
import { createControls, MAX_ZOOM, MIN_ZOOM } from '@/scenes/globe-timeline/controls';
import {
  densify,
  facing,
  formatYear,
  lineSegments,
  onSphere,
  shortestTurn,
  sortByTime,
  unwrap,
} from '@/scenes/globe-timeline/geo';

test('events are ordered in time, years before our era first', () => {
  const years = sortByTime([{ year: 1453 }, { year: -44 }, { year: -753 }, { year: 1961 }]).map((e) => e.year);
  expect(years).toEqual([-753, -44, 1453, 1961]);
});

test('a year before our era is written with the era', () => {
  expect(formatYear(-753, 'до н. э.')).toBe('753 до н. э.');
  expect(formatYear(1453, 'до н. э.')).toBe('1453');
});

test('the globe turns the short way round', () => {
  for (const [current, target] of [[0, 6], [6, 0], [-3, 3], [20, -1]]) {
    const turned = shortestTurn(current, target);
    expect(Math.abs(turned - current)).toBeLessThanOrEqual(Math.PI + 1e-9);
    expect(Math.cos(turned)).toBeCloseTo(Math.cos(target));
    expect(Math.sin(turned)).toBeCloseTo(Math.sin(target));
  }
});

test('the facing rotation brings a place to the front', () => {
  for (const [lat, lon] of [[0, 0], [41.9, 12.5], [-33, 151], [24, -74.5]]) {
    const [x, y, z] = onSphere(lat, lon, 1);
    const { yaw, pitch } = facing(lat, lon);
    // Rotation about y, then about x, as three.js applies the Euler angles.
    const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
    const z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
    const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
    const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
    expect([x1, y2, z2].map((v) => Math.round(v * 1000) / 1000 || 0)).toEqual([0, 0, 1]);
  }
});

test('a contour crossing the 180th meridian is unwrapped', () => {
  expect(unwrap([[170, 10], [-170, 12], [-175, 20], [170, 10]])).toEqual([[170, 10], [190, 12], [185, 20], [170, 10]]);
});

test('a contour around a pole is closed through that pole, so the land is filled to it', () => {
  const ring: [number, number][] = [[-180, -84], [-60, -70], [60, -70], [180, -84], [-180, -84]];
  expect(unwrap(ring)).toEqual([[-180, -84], [-60, -70], [60, -70], [180, -84], [180, -84], [180, -90], [-180, -90]]);
});

test('border lines do not jump across the whole flat map', () => {
  expect(lineSegments([[[179, 0], [-179, 1], [-178, 2]]])).toEqual([[[-179, 1], [-178, 2]]]);
});

test('the artificial edges of the cut map are not drawn', () => {
  const pole: [number, number][] = [[-90, -89.999], [0, -89.999]];
  const seam: [number, number][] = [[180, -84], [180, -89]];
  expect(lineSegments([pole, seam, [[0, 0], [1, 1]]])).toEqual([[[0, 0], [1, 1]]]);
});

test('long edges are divided so that they follow the sphere', () => {
  const parts = densify([[0, 0], [10, 0]], 2);
  expect(parts).toEqual([[0, 0], [2, 0], [4, 0], [6, 0], [8, 0], [10, 0]]);
});

test('zoom stops at its limits', () => {
  const controls = createControls();
  for (let i = 0; i < 50; i++) controls.zoomBy(1.5);
  expect(controls.zoom).toBe(MAX_ZOOM);
  for (let i = 0; i < 50; i++) controls.zoomBy(0.5);
  expect(controls.zoom).toBe(MIN_ZOOM);
});

test('the globe keeps turning after the drag ends and slows down', () => {
  const controls = createControls();
  controls.drag(40, 0);
  controls.release();
  const start = controls.yaw;
  controls.step(0.1, false);
  const first = controls.yaw - start;
  expect(first).toBeGreaterThan(0);
  for (let i = 0; i < 100; i++) controls.step(0.1, false);
  const settled = controls.yaw;
  controls.step(0.1, false);
  expect(controls.yaw - settled).toBeLessThan(first / 100);
});

test('with reduced motion there is no inertia and aiming is immediate', () => {
  const controls = createControls();
  controls.drag(40, 0);
  controls.release();
  const start = controls.yaw;
  controls.step(0.1, true);
  expect(controls.yaw).toBe(start);
  controls.aim(41.9, 12.5);
  controls.step(0.1, true);
  expect(controls.pitch).toBeCloseTo((41.9 * Math.PI) / 180);
});
