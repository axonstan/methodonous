import { z } from 'zod';
import { LOCALES } from '../config/languages.ts';

const localized = z.object(
  Object.fromEntries(
    LOCALES.map((locale) => [locale, locale === 'ru' ? z.string().min(1) : z.string().optional()]),
  ) as { ru: z.ZodString } & Record<'en' | 'he', z.ZodOptional<z.ZodString>>,
);

const historyEvent = z.object({
  year: z.number().int(),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  title: localized,
  text: localized,
});

export type HistoryEvent = z.infer<typeof historyEvent>;

/** Data each scene needs, keyed by the scene id used in frontmatter. */
export const SCENE_DATA = {
  'globe-timeline': z.array(historyEvent).min(1),
} as const;

export type SceneId = keyof typeof SCENE_DATA;

export const isSceneId = (value: string): value is SceneId => Object.hasOwn(SCENE_DATA, value);
