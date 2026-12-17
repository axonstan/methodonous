// Copies what the built site serves as is: images of the notes.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ASSETS_DIR, ASSETS_URL } from '../src/content/assets.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const notes = resolve(root, process.env.CONTENT_DIR ?? 'content/notes');
const target = join(root, 'public', ASSETS_URL);

rmSync(target, { recursive: true, force: true });
if (existsSync(join(notes, ASSETS_DIR))) cpSync(join(notes, ASSETS_DIR), target, { recursive: true });

// Map data of the scenes, so that nothing is requested from other servers.
cpSync(join(root, 'node_modules/world-atlas/countries-50m.json'), join(root, 'public/data/countries-50m.json'));
