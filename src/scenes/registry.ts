import type { SceneInput } from './types';

// One dynamic import per scene: its code is downloaded when the visitor enters it.
export const SCENES = {
  'globe-timeline': () => import('./globe-timeline'),
} satisfies Record<SceneInput['id'], () => Promise<unknown>>;

export type SceneModule = Awaited<ReturnType<(typeof SCENES)[SceneInput['id']]>>;
