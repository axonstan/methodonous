import { MAP_RADIUS } from '../content/layout.ts';

export type Point = [number, number, number];
export type View = { kind: 'home' } | { kind: 'map' } | { kind: 'focus'; point: Point };

/** Inside a scene the scene itself says where the camera stands. */
export type SceneView = { kind: 'scene'; point: Point; camera: (aspect: number) => { distance: number; x: number; y: number } };

export const FOV = 50;
/** The home composition sits in front of the map: flying there crosses the world. */
export const HOME_CENTER: Point = [0, 0, 60];
export const HOME_DISTANCE = 9;
const FOCUS_DISTANCE = 9;

const halfTan = Math.tan((FOV * Math.PI) / 360);
/** Distance at which a sphere of this radius fits the narrower side of the screen. */
const fit = (radius: number, aspect: number) => radius / (halfTan * Math.min(1, aspect));

export function homeDistance(aspect: number, free = 1) {
  return Math.max(HOME_DISTANCE, fit(3.2, aspect), 3.2 / (halfTan * free));
}

/**
 * `free` is the share of the screen height the home text leaves for the picture:
 * the composition is moved back until it fits into it.
 */
export function cameraPose(view: View, { aspect, zoom, free = 1 }: { aspect: number; zoom: number; free?: number }) {
  const target: Point = view.kind === 'home' ? HOME_CENTER : view.kind === 'focus' ? view.point : [0, 0, 0];
  const distance =
    view.kind === 'home'
      ? homeDistance(aspect, free)
      : (view.kind === 'focus' ? FOCUS_DISTANCE : fit(MAP_RADIUS * 1.15, aspect)) / zoom;
  return { target, position: [target[0], target[1], target[2] + distance] as Point };
}

export const NARROW = 720;

/** Width of the article panel; the CSS of `.article-frame[data-mode='panel']` matches it. */
export const panelWidth = (viewport: number) => (viewport < NARROW ? 0 : Math.min(viewport * 0.34, 416));

/** How far to move the picture so that its centre is in the middle of the free area. */
export function panelShift(viewport: number, rtl: boolean) {
  const shift = Math.round(panelWidth(viewport) / 2);
  return rtl && shift ? -shift : shift;
}

/** Width of the topic list beside the map, and its height as a sheet on a narrow screen. */
export const LIST_WIDTH = 288;
export const SHEET_HEIGHT = 0.35;
/** Room a caption needs above and below the map, where the list of topics is a sheet under it. */
const CAPTION = 24;

/** How far to move the picture of the map away from the topic list. */
export function sheetShift({ width, height }: { width: number; height: number }, rtl: boolean) {
  if (width < NARROW) return { x: 0, y: Math.round((height * SHEET_HEIGHT) / 2) };
  return { x: (rtl ? 1 : -1) * (LIST_WIDTH / 2), y: 0 };
}

/**
 * The aspect to fit the map with: the shorter side of what the topic list leaves
 * free, against the height of the screen, which sets the scale of the picture.
 */
export function mapAspect({ width, height }: { width: number; height: number }) {
  const narrow = width < NARROW;
  const freeWidth = width - (narrow ? 0 : LIST_WIDTH);
  const freeHeight = narrow ? height * (1 - SHEET_HEIGHT) - 2 * CAPTION : height;
  return Math.min(freeWidth, freeHeight) / height;
}
