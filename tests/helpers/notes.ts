import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { onTestFinished } from 'vitest';

export function notesDir(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'notes-'));
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}

export function note(title: string, body = 'Текст.', extra = ''): string {
  return `---\ntitle: ${title}\n${extra}---\n\n${body}\n`;
}
