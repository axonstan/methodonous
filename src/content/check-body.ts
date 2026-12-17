import { existsSync, statSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import type { Code, Definition, Image, ImageReference, Root, Text } from 'mdast';
import { visit } from 'unist-util-visit';
import { isVizId, parseVizBlock } from '../viz/ids.ts';
import { ASSETS_DIR } from './assets.ts';
import { parseMarkdown } from './markdown.ts';

function imageUrls(tree: Root): string[] {
  const definitions = new Map<string, string>();
  visit(tree, 'definition', (node: Definition) => void definitions.set(node.identifier, node.url));
  const urls: string[] = [];
  visit(tree, (node) => {
    if (node.type === 'image') urls.push((node as Image).url);
    if (node.type === 'imageReference') {
      const url = definitions.get((node as ImageReference).identifier);
      if (url) urls.push(url);
    }
  });
  return urls;
}

/** Returns what is wrong with a note's text, or nothing. */
export function checkBody(body: string, notesDir: string): string | undefined {
  const tree = parseMarkdown(body);

  let embed: string | undefined;
  visit(tree, 'text', (node: Text) => void (embed ??= /!\[\[[^\]]*\]\]/.exec(node.value)?.[0]));
  if (embed) return `"${embed}" is an Obsidian embed; write images as ![text](${ASSETS_DIR}/file.png)`;

  const blocks: string[] = [];
  visit(tree, 'code', (node: Code) => void (node.lang === 'viz' && blocks.push(node.value)));
  for (const block of blocks) {
    const id = parseVizBlock(block);
    if (!id) return `a viz block must be a single line "id: <name>"`;
    if (!isVizId(id)) return `unknown visualization "${id}"`;
  }

  const assets = resolve(notesDir, ASSETS_DIR);
  for (const url of imageUrls(tree)) {
    if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) {
      return `the image "${url}" is on another server; put a copy into ${ASSETS_DIR}/`;
    }
    const file = resolve(notesDir, decodeURIComponent(url));
    if (!url.startsWith(`${ASSETS_DIR}/`) || !file.startsWith(assets + sep)) {
      return `the image "${url}" must be inside ${ASSETS_DIR}/`;
    }
    if (!existsSync(file) || !statSync(file).isFile()) return `the image "${url}" does not exist`;
  }
}
