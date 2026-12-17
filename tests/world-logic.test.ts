import { expect, test } from 'vitest';
import { MAP_RADIUS } from '@/content/layout';
import { cameraPose, FOV, LIST_WIDTH, mapAspect, NARROW, panelShift, SHEET_HEIGHT } from '@/world/camera';
import { dragTracker } from '@/world/gesture';
import { parseRoute } from '@/world/route';

test('the address tells which screen is shown', () => {
  expect(parseRoute('/ru')).toEqual({ kind: 'home' });
  expect(parseRoute('/en/knowledge')).toEqual({ kind: 'map' });
  expect(parseRoute('/he/knowledge/rag')).toEqual({ kind: 'topic', slug: 'rag' });
  expect(parseRoute('/ru/nowhere')).toEqual({ kind: 'other' });
});

test('a press that barely moves is a click', () => {
  const drag = dragTracker();
  drag.start(100, 100);
  expect(drag.move(103, 102)).toBeUndefined();
  expect(drag.end()).toBe(false);
});

test('dragging reports movement and is not a click', () => {
  const drag = dragTracker();
  drag.start(100, 100);
  expect(drag.move(120, 90)).toEqual({ dx: 20, dy: -10 });
  expect(drag.move(125, 90)).toEqual({ dx: 5, dy: 0 });
  expect(drag.end()).toBe(true);
});

test('coming back to the starting point is still a drag', () => {
  const drag = dragTracker();
  drag.start(0, 0);
  drag.move(50, 0);
  drag.move(0, 0);
  expect(drag.end()).toBe(true);
});

test('movement without a press is ignored', () => {
  expect(dragTracker().move(10, 10)).toBeUndefined();
});

test('the camera looks at the screen of the address', () => {
  const home = cameraPose({ kind: 'home' }, { aspect: 1.6, zoom: 1 });
  const map = cameraPose({ kind: 'map' }, { aspect: 1.6, zoom: 1 });
  const focus = cameraPose({ kind: 'focus', point: [3, -2, 1] }, { aspect: 1.6, zoom: 1 });
  expect(map.target).toEqual([0, 0, 0]);
  expect(home.target[2]).toBeGreaterThan(map.position[2]);
  expect(focus.target).toEqual([3, -2, 1]);
  expect(focus.position[2] - 1).toBeLessThan(map.position[2]);
});

test('the map stays in view on a narrow screen and zoom moves closer', () => {
  const wide = cameraPose({ kind: 'map' }, { aspect: 1.6, zoom: 1 }).position[2];
  expect(cameraPose({ kind: 'map' }, { aspect: 0.5, zoom: 1 }).position[2]).toBeGreaterThan(wide);
  expect(cameraPose({ kind: 'map' }, { aspect: 1.6, zoom: 2 }).position[2]).toBeCloseTo(wide / 2);
});

test('the view moves away from the panel, mirrored right to left', () => {
  expect(panelShift(1200, false)).toBe(276);
  expect(panelShift(1200, true)).toBe(-276);
  expect(panelShift(2000, false)).toBe(288);
  expect(panelShift(375, false)).toBe(0);
});

test('the whole map fits in what the topic list leaves free, whatever the window', () => {
  for (const size of [
    { width: 1440, height: 800 },
    { width: 860, height: 841 },
    { width: 720, height: 900 },
    { width: 360, height: 581 },
  ]) {
    const narrow = size.width < NARROW;
    const distance = cameraPose({ kind: 'map' }, { aspect: mapAspect(size), zoom: 1 }).position[2];
    // How far from the middle a topic on the edge of the map is drawn, in pixels.
    const reach = (MAP_RADIUS * (size.height / 2)) / (distance * Math.tan((FOV * Math.PI) / 360));
    const free = {
      width: size.width - (narrow ? 0 : LIST_WIDTH),
      height: size.height * (narrow ? 1 - SHEET_HEIGHT : 1),
    };
    expect(reach, `${size.width}x${size.height}`).toBeLessThan(Math.min(free.width, free.height) / 2);
  }
});
