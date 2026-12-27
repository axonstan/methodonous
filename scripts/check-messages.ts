import { join } from 'node:path';
import { visit } from 'unist-util-visit';
import { fileURLToPath } from 'node:url';
import { enabledLocales } from '../src/config/languages.ts';
import { checkMessages } from '../src/i18n/check.ts';
import { loadNotes } from '../src/content/load.ts';
import { parseMarkdown } from '../src/content/markdown.ts';
import { parseVizBlock } from '../src/viz/ids.ts';

// Only the Playwright fixture builds use a subset of the visualization catalog.
function fixtureVisualizations(dir: string) {
  const ids = new Set<string>();
  for (const note of loadNotes(dir)) {
    for (const { body } of Object.values(note.texts)) {
      visit(parseMarkdown(body), 'code', (block) => {
        if (block.lang !== 'viz') return;
        const id = parseVizBlock(block.value);
        if (id) ids.add(id);
      });
    }
  }
  return ids;
}

const root = process.argv[2] ?? fileURLToPath(new URL('..', import.meta.url));
const fixtures = 'e2e/fixtures/content';
const usedViz = process.env.CONTENT_DIR === fixtures ? fixtureVisualizations(join(root, fixtures)) : undefined;
const problems = checkMessages(root, enabledLocales, usedViz);

if (problems.length) {
  console.error(`Interface translation is incomplete:\n${problems.join('\n')}`);
  process.exit(1);
}
