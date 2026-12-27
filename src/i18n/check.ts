import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_LOCALE, type Locale } from '../config/languages.ts';

/** Folders holding `<lang>.json` dictionaries: the site's own and one per visualization and scene. */
function dictionaryDirs(root: string, usedViz?: ReadonlySet<string>): string[] {
  const modules = ['src/scenes', 'src/viz'].flatMap((group) =>
    existsSync(join(root, group))
      ? readdirSync(join(root, group), { withFileTypes: true })
          .filter((entry) => entry.isDirectory() && (group !== 'src/viz' || !usedViz || usedViz.has(entry.name)))
          .map((entry) => `${group}/${entry.name}/messages`)
          .sort()
      : [],
  );
  return ['messages', ...modules.filter((dir) => existsSync(join(root, dir)))];
}

function flatten(value: unknown, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  if (typeof value === 'string') return out.set(prefix, value);
  for (const [key, child] of Object.entries(value ?? {})) {
    for (const [path, text] of flatten(child, prefix ? `${prefix}.${key}` : key)) out.set(path, text);
  }
  return out;
}

const readDictionary = (file: string) =>
  existsSync(file) ? flatten(JSON.parse(readFileSync(file, 'utf8'))) : new Map<string, string>();

/** Every string of the Russian dictionaries must be filled in for each enabled language. */
export function checkMessages(root: string, enabled: readonly Locale[], usedViz?: ReadonlySet<string>): string[] {
  const problems: string[] = [];
  const dirs = dictionaryDirs(root, usedViz);
  for (const locale of enabled) {
    for (const dir of dirs) {
      const reference = readDictionary(join(root, dir, `${DEFAULT_LOCALE}.json`));
      const dictionary = readDictionary(join(root, dir, `${locale}.json`));
      for (const key of reference.keys()) {
        if (!dictionary.get(key)?.trim()) problems.push(`language "${locale}" (${dir}): no text for "${key}"`);
      }
    }
  }
  return problems;
}
