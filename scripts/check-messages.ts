import { fileURLToPath } from 'node:url';
import { enabledLocales } from '../src/config/languages.ts';
import { checkMessages } from '../src/i18n/check.ts';

const root = process.argv[2] ?? fileURLToPath(new URL('..', import.meta.url));
const problems = checkMessages(root, enabledLocales);

if (problems.length) {
  console.error(`Interface translation is incomplete:\n${problems.join('\n')}`);
  process.exit(1);
}
