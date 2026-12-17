import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';
import { DEFAULT_LOCALE, isLocale, LOCALES, type Locale } from '../config/languages.ts';
import { checkBody } from './check-body.ts';
import { isSceneId, SCENE_DATA, type HistoryEvent, type SceneId } from './scenes.ts';

export interface NoteText {
  title: string;
  body: string;
  file: string;
}

export interface Note {
  slug: string;
  /** The section the topic lies in: the nearest published one. None on the top level. */
  parent?: string;
  scene?: SceneId;
  events?: HistoryEvent[];
  /** Languages the topic can be read in; always includes the default one. */
  locales: Locale[];
  texts: { ru: NoteText } & Partial<Record<Locale, NoteText>>;
}

export class ContentError extends Error {
  constructor(file: string, reason: string) {
    super(`${file}: ${reason}`);
    this.name = 'ContentError';
  }
}

const frontmatter = z.object({
  title: z.string().trim().min(1),
  draft: z.boolean().optional(),
  parent: z.string().trim().min(1).optional(),
  scene: z.string().optional(),
});

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function describe(error: z.ZodError): string {
  return error.issues.map((issue) => `${issue.path.join('.') || 'value'}: ${issue.message}`).join('; ');
}

function parseYamlFile(file: string, source: string): unknown {
  try {
    return parseYaml(source);
  } catch (error) {
    throw new ContentError(file, `invalid YAML: ${(error as Error).message}`);
  }
}

function readNote(dir: string, name: string) {
  const file = join(dir, name);
  const source = readFileSync(file, 'utf8');
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source);
  const data = match ? (parseYamlFile(file, match[1]) ?? {}) : {};
  const parsed = frontmatter.safeParse(data);
  if (!parsed.success) throw new ContentError(file, describe(parsed.error));
  const body = match ? source.slice(match[0].length) : source;
  const problem = parsed.data.draft ? undefined : checkBody(body, dir);
  if (problem) throw new ContentError(file, problem);
  return { ...parsed.data, text: { title: parsed.data.title, body, file } };
}

function readSceneData(dir: string, slug: string, scene: SceneId): HistoryEvent[] {
  const file = join(dir, `${slug}.events.yaml`);
  if (!existsSync(file)) throw new ContentError(file, `the scene "${scene}" needs this data file`);
  const parsed = SCENE_DATA[scene].safeParse(parseYamlFile(file, readFileSync(file, 'utf8')));
  if (!parsed.success) throw new ContentError(file, describe(parsed.error));
  return parsed.data;
}

const sceneTranslated = (events: HistoryEvent[] | undefined, locale: Locale) =>
  !events || events.every((event) => event.title[locale] && event.text[locale]);

type Original = ReturnType<typeof readNote>;

/** Every named section must have a file, and following them must never come back. */
function checkSections(originals: Map<string, Original>) {
  for (const [slug, note] of originals) {
    const path = [slug];
    for (let parent = note.parent; parent !== undefined; parent = originals.get(parent)!.parent) {
      const file = originals.get(path[path.length - 1])!.text.file;
      if (!originals.has(parent)) throw new ContentError(file, `the section "${parent}" has no note`);
      if (path.includes(parent)) {
        const circle = path.slice(path.indexOf(parent));
        throw new ContentError(originals.get(parent)!.text.file, `sections form a circle: ${[...circle, parent].join(' -> ')}`);
      }
      path.push(parent);
    }
  }
}

/** A draft section is not on the site, so its topics move up past it. */
function publishedSection(originals: Map<string, Original>, note: Original): string | undefined {
  let parent = note.parent;
  while (parent !== undefined && originals.get(parent)!.draft) parent = originals.get(parent)!.parent;
  return parent;
}

/** Published notes sorted by slug. Drafts are left out entirely. */
export function loadNotes(dir: string): Note[] {
  const originals: string[] = [];
  const translations = new Map<string, Partial<Record<Locale, string>>>();

  for (const name of readdirSync(dir).filter((entry) => entry.endsWith('.md')).sort()) {
    const parts = name.slice(0, -'.md'.length).split('.');
    const locale = parts.length === 2 && isLocale(parts[1]) && parts[1] !== DEFAULT_LOCALE ? parts[1] : undefined;
    const slug = locale ? parts[0] : parts.join('.');
    if (!SLUG.test(slug)) {
      throw new ContentError(join(dir, name), 'the file name must be a latin slug such as "my-topic.md"');
    }
    if (locale) translations.set(slug, { ...translations.get(slug), [locale]: name });
    else originals.push(slug);
  }

  for (const slug of translations.keys()) {
    if (!originals.includes(slug)) console.warn(`${slug}: a translation without the Russian note is ignored`);
  }

  const read = new Map(originals.map((slug) => [slug, readNote(dir, `${slug}.md`)]));
  checkSections(read);

  return originals.flatMap((slug): Note[] => {
    const original = read.get(slug)!;
    if (original.draft) return [];

    let scene: SceneId | undefined;
    if (original.scene !== undefined) {
      if (!isSceneId(original.scene)) {
        throw new ContentError(original.text.file, `unknown scene "${original.scene}"`);
      }
      scene = original.scene;
    }
    const events = scene && readSceneData(dir, slug, scene);

    const texts: Note['texts'] = { ru: original.text };
    for (const locale of LOCALES) {
      const name = translations.get(slug)?.[locale];
      if (!name) continue;
      const translation = readNote(dir, name);
      if (!translation.draft) texts[locale] = translation.text;
    }

    const locales = LOCALES.filter((locale) => texts[locale] && (locale === DEFAULT_LOCALE || sceneTranslated(events, locale)));
    return [{ slug, parent: publishedSection(read, original), scene, events, texts, locales }];
  });
}
