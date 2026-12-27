import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { checkMessages } from '@/i18n/check';
import { note, notesDir as tree } from './helpers/notes.ts';

const dict = (value: object) => JSON.stringify(value);
const full = {
  'messages/ru.json': dict({ nav: { map: 'Карта' }, title: 'Сайт' }),
  'messages/en.json': dict({ nav: { map: 'Map' }, title: 'Site' }),
  'messages/he.json': dict({ nav: { map: 'מפה' }, title: 'אתר' }),
};

test('complete dictionaries pass', () => {
  expect(checkMessages(tree(full), ['ru', 'en', 'he'])).toEqual([]);
});

test('a missing string names the language and the string', () => {
  const root = tree({ ...full, 'messages/he.json': dict({ title: 'אתר' }) });
  expect(checkMessages(root, ['ru', 'en', 'he'])).toEqual([expect.stringMatching(/he.*nav\.map/)]);
});

test('an empty string counts as missing, in Russian too', () => {
  const root = tree({
    ...full,
    'messages/ru.json': dict({ nav: { map: 'Карта' }, title: ' ' }),
    'messages/en.json': dict({ nav: { map: '' }, title: 'Site' }),
  });
  expect(checkMessages(root, ['ru', 'en'])).toEqual([
    expect.stringMatching(/ru.*title/),
    expect.stringMatching(/en.*nav\.map/),
  ]);
});

test('a disabled language is not checked', () => {
  const root = tree({ ...full, 'messages/he.json': dict({}) });
  expect(checkMessages(root, ['ru', 'en'])).toEqual([]);
});

test('dictionaries of visualizations and scenes are checked too', () => {
  const root = tree({
    ...full,
    'src/viz/derivative/messages/ru.json': dict({ step: 'Шаг' }),
    'src/viz/derivative/messages/en.json': dict({ step: 'Step' }),
    'src/scenes/globe/messages/ru.json': dict({ flat: 'Карта' }),
  });
  expect(checkMessages(root, ['ru', 'en'])).toEqual([expect.stringMatching(/en.*src\/scenes\/globe.*flat/)]);
  expect(checkMessages(root, ['ru', 'he'])).toEqual([
    expect.stringMatching(/he.*src\/scenes\/globe.*flat/),
    expect.stringMatching(/he.*src\/viz\/derivative.*step/),
  ]);
});

test('the build check exits with an error when a string is missing', () => {
  const script = fileURLToPath(new URL('../scripts/check-messages.ts', import.meta.url));
  const root = tree({ ...full, 'messages/en.json': dict({ title: 'Site' }) });
  const run = () =>
    execFileSync(process.execPath, [script, root], { stdio: 'pipe', env: { ...process.env, SITE_LANGUAGES: 'ru,en' } });
  expect(run).toThrow(/en.*nav\.map/s);
});

test('only fixture builds omit unused visualizations and still check translated notes', () => {
  const script = fileURLToPath(new URL('../scripts/check-messages.ts', import.meta.url));
  const fixture = 'e2e/fixtures/content';
  const root = tree({
    ...full,
    [fixture + '/demo.md']: note('Тема'),
    [fixture + '/demo.en.md']: note('Topic', '```viz\nid: derivative\n```'),
    'src/viz/derivative/messages/ru.json': dict({ step: 'Шаг' }),
    'src/viz/mean/messages/ru.json': dict({ plot: 'График' }),
    'src/scenes/globe/messages/ru.json': dict({ flat: 'Карта' }),
    'messages/en.json': dict({ title: 'Site' }),
  });
  const errors = (dir: string) => {
    try {
      execFileSync(process.execPath, [script, root], {
        stdio: 'pipe', env: { ...process.env, SITE_LANGUAGES: 'ru,en', CONTENT_DIR: dir },
      });
    } catch (error) {
      return (error as { stderr: Buffer }).stderr.toString();
    }
    throw new Error('Expected missing translations');
  };
  const report = errors(fixture);
  expect(report).toContain('nav.map');
  expect(report).toContain('src/scenes/globe');
  expect(report).toContain('src/viz/derivative');
  expect(report).not.toContain('src/viz/mean');
  expect(errors('content/notes')).toContain('src/viz/mean');
});
