import type { Edge } from './graph.ts';

export interface Topic {
  slug: string;
  parent?: string;
}

export interface Branch extends Topic {
  children: string[];
  depth: number;
  leaves: number;
}

export type WeightedEdge = [string, string, number];

// Parents precede children, independently of the order of the source files.
export function buildTree(topics: Topic[]) {
  const groups = new Map<string | undefined, string[]>();
  for (const { slug, parent } of topics) {
    const group = groups.get(parent) ?? [];
    group.push(slug);
    groups.set(parent, group);
  }
  const tree: Branch[] = [];
  function visit(slug: string, depth: number, parent?: string): number {
    const children = groups.get(slug) ?? [];
    const node = { slug, parent, children, depth, leaves: 1 };
    tree.push(node);
    if (children.length) node.leaves = children.reduce((sum, id) => sum + visit(id, depth + 1, slug), 0);
    return node.leaves;
  }
  for (const id of groups.get(undefined) ?? []) visit(id, 1);
  return tree;
}

export function toggleBranch(tree: Branch[], expanded: string[], slug: string) {
  const open = new Set(expanded);
  if (!open.delete(slug)) open.add(slug);
  return tree
    .filter((node) => {
      if (node.parent && !open.has(node.parent)) open.delete(node.slug);
      return node.children.length && open.has(node.slug);
    })
    .map((node) => node.slug);
}

export function visibleTree<T extends Branch>(tree: T[], links: Edge[], expanded: string[]) {
  const open = new Set(expanded);
  const representative = new Map<string, string>();
  const hierarchy: Edge[] = [];
  const nodes = tree.filter(({ slug, parent }) => {
    const visible = !parent || (representative.get(parent) === parent && open.has(parent));
    representative.set(slug, visible ? slug : representative.get(parent!)!);
    if (visible && parent) hierarchy.push([parent, slug]);
    return visible;
  });
  const pairs = new Map<string, WeightedEdge>();
  for (const [source, target] of links) {
    const [a, b] = [representative.get(source), representative.get(target)].sort();
    if (!a || !b || a === b) continue;
    const key = a + ' ' + b;
    pairs.set(key, [a, b, 1 + (pairs.get(key)?.[2] ?? 0)]);
  }
  return { nodes, hierarchy, edges: [...pairs.values()] };
}

export function nodeRadius({ depth, leaves }: Pick<Branch, 'depth' | 'leaves'>) {
  return 0.45 * Math.max(0.45, 0.78 ** (depth - 1)) * Math.min(1.8, 1 + 0.12 * Math.sqrt(leaves - 1));
}
