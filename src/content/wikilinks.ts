import type { Link, PhrasingContent, Root, Text } from 'mdast';
import { visit, SKIP } from 'unist-util-visit';

const WIKILINK = /\[\[([^[\]|]+)(?:\|([^[\]]+))?\]\]/g;

export interface WikiLink {
  target: string;
  label: string;
}

export interface WikiLinkOptions {
  /** Builds the link for a written topic, or returns undefined to leave plain text. */
  href: (link: WikiLink) => Link | undefined;
}

/** Turns `[[name]]` and `[[name|text]]` in ordinary text into links; code is left alone. */
export function remarkWikilinks({ href }: WikiLinkOptions) {
  return (tree: Root) => {
    visit(tree, 'text', (node: Text, index, parent) => {
      if (!parent || index === undefined) return;
      const parts: PhrasingContent[] = [];
      let last = 0;
      for (const match of node.value.matchAll(WIKILINK)) {
        const target = match[1].trim();
        const label = (match[2] ?? match[1]).trim();
        if (match.index > last) parts.push({ type: 'text', value: node.value.slice(last, match.index) });
        // Inside an existing link a second anchor would be invalid HTML.
        const link = parent.type === 'link' ? undefined : href({ target, label });
        parts.push(link ?? { type: 'text', value: label });
        last = match.index + match[0].length;
      }
      if (!last) return;
      if (last < node.value.length) parts.push({ type: 'text', value: node.value.slice(last) });
      parent.children.splice(index, 1, ...parts);
      return [SKIP, index + parts.length];
    });
  };
}
