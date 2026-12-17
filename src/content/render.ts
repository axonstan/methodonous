import type { Element, Root as HastRoot } from 'hast';
import rehypeKatex from 'rehype-katex';
import remarkRehype from 'remark-rehype';
import type { Code, Paragraph, Root as MdastRoot } from 'mdast';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import type { Locale } from '../config/languages.ts';
import { parseVizBlock } from '../viz/ids.ts';
import { ASSETS_DIR, ASSETS_URL } from './assets.ts';
import { parseMarkdown } from './markdown.ts';
import { remarkWikilinks } from './wikilinks.ts';

/** Replaces a `viz` code block with the slot the site fills with the visualization. */
function remarkViz() {
  return (tree: MdastRoot) => {
    visit(tree, 'code', (node: Code, index, parent) => {
      const id = node.lang === 'viz' ? parseVizBlock(node.value) : undefined;
      if (!id || !parent || index === undefined) return;
      const slot: Paragraph = { type: 'paragraph', children: [], data: { hName: 'viz-slot', hProperties: { dataViz: id } } };
      parent.children[index] = slot;
    });
  };
}

/** Points `assets/…` images at the published copy. */
function rehypeAssets() {
  return (tree: HastRoot) => {
    visit(tree, 'element', (node: Element) => {
      const src = node.properties.src;
      if (node.tagName === 'img' && typeof src === 'string' && src.startsWith(`${ASSETS_DIR}/`)) {
        node.properties.src = `${ASSETS_URL}/${src.slice(ASSETS_DIR.length + 1)}`;
      }
    });
  };
}

export interface RenderOptions {
  locale: Locale;
  /** Slugs of published topics. */
  topics: ReadonlySet<string>;
}

export function renderArticle(body: string, { locale, topics }: RenderOptions): { tree: HastRoot } {
  const processor = unified()
    .use(remarkWikilinks, {
      href: ({ target, label }) =>
        topics.has(target)
          ? {
              type: 'link',
              url: `/${locale}/knowledge/${target}`,
              data: { hProperties: { dataTopic: target } },
              children: [{ type: 'text', value: label }],
            }
          : undefined,
    })
    .use(remarkViz)
    .use(remarkRehype)
    .use(rehypeKatex)
    .use(rehypeAssets);
  return { tree: processor.runSync(parseMarkdown(body)) as HastRoot };
}
