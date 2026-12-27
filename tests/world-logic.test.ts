import { expect, test } from 'vitest';
import { MAP_RADIUS } from '@/content/layout';
import { cameraPose, FOV, LIST_WIDTH, mapAspect, NARROW, panelShift, SHEET_HEIGHT } from '@/world/camera';
import { dragTracker } from '@/world/gesture';
import { allHref, mapHref, parseRoute } from '@/world/route';
import { buildTree } from '@/content/views';
import { readMap, mapQuery } from '@/world/data';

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

test('a section and the view of all topics have addresses of their own', () => {
  expect(parseRoute('/ru/knowledge/statistics/map')).toEqual({ kind: 'map', section: 'statistics' });
  expect(parseRoute('/ru/all-topics')).toEqual({ kind: 'map', all: true });
  // A topic may well be called "map".
  expect(parseRoute('/ru/knowledge/map')).toEqual({ kind: 'topic', slug: 'map' });
  expect(mapHref('ru')).toBe('/ru/knowledge');
  expect(mapHref('ru', 'statistics')).toBe('/ru/knowledge/statistics/map');
  expect(allHref('he')).toBe('/he/all-topics');
});

const tree = buildTree([
  { slug: 'a' },
  { slug: 'b', parent: 'a' },
  { slug: 'c', parent: 'b' },
  { slug: 'd' },
  { slug: 'e', parent: 'd' },
]);
const read = (query = '', path = '/ru/knowledge') => readMap(tree, parseRoute(path), query);

test('map query validates sections, completes paths and compactly encodes the whole tree', () => {
  expect(read()).toEqual({ expanded: [], step: 3, mode: '2d' });
  expect(read('e=&e=unknown&e=c&m=x&s=6')).toEqual(read());
  const state = read('e=b&e=b&m=3d&s=5');
  expect(mapQuery(tree, state)).toBe('?e=a&e=b&m=3d&s=5');
  expect(read('', '/ru/knowledge/b/map').expanded).toEqual(['a', 'b']);
  expect(read('', '/ru/knowledge/b').expanded).toEqual(['a']);
  expect(read('e=*')).toEqual(read('', '/ru/all-topics'));
  expect(mapQuery(tree, read('e=d&m=3d&s=1', '/ru/knowledge/c'))).toBe('?e=*&m=3d&s=1');
});

test('on a narrow screen there is room for a caption under the lowest node', () => {
  const size = { width: 360, height: 581 };
  const distance = cameraPose({ kind: 'map' }, { aspect: mapAspect(size), zoom: 1 }).position[2];
  const reach = (MAP_RADIUS * (size.height / 2)) / (distance * Math.tan((FOV * Math.PI) / 360));
  // The caption hangs below its node, and the list of topics starts under the free area.
  expect((size.height * (1 - SHEET_HEIGHT)) / 2 - reach).toBeGreaterThanOrEqual(44);
});
