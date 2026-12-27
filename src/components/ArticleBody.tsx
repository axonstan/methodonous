import type { Element, Root } from 'hast';
import { type Components, toJsxRuntime } from 'hast-util-to-jsx-runtime';
import { TopicLink } from './TopicLink';
import { getTranslations } from 'next-intl/server';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { visit } from 'unist-util-visit';
import type { Locale } from '@/config/languages';
import type { VizId } from '@/viz/ids';
import { VizSlot } from '@/viz/VizSlot';
import 'katex/dist/katex.min.css';

function Anchor({ href = '', children, ...props }: React.ComponentProps<'a'>) {
  // Links between topics stay inside the site and keep the reading mode.
  if ('data-topic' in props) {
    return (
      <TopicLink href={href} {...props}>
        {children}
      </TopicLink>
    );
  }
  return (
    <a href={href} {...props}>
      {children}
    </a>
  );
}

/** A code block can be wider than the column: it scrolls, so the keyboard must reach it. */
const Pre = (props: React.ComponentProps<'pre'>) => <pre tabIndex={0} {...props} />;

const Table = (props: React.ComponentProps<'table'>) => (
  <div className="table-scroll">
    <table {...props} />
  </div>
);

export async function ArticleBody({ tree, locale }: { tree: Root; locale: Locale }) {
  const ids = new Set<VizId>();
  visit(tree, 'element', (node: Element) => {
    if (node.tagName === 'viz-slot') ids.add(node.properties.dataViz as VizId);
  });
  const labels = new Map(
    await Promise.all(
      [...ids].map(
        async (id) => [id, (await import(`../viz/${id}/messages/${locale}.json`)).default] as const,
      ),
    ),
  );
  const t = await getTranslations({ locale, namespace: 'viz' });
  const texts = { loading: t('loading'), note: t('note'), failed: t('failed'), reset: t('reset') };

  const Slot = (props: { 'data-viz': VizId }) => (
    <VizSlot id={props['data-viz']} labels={labels.get(props['data-viz'])!} locale={locale} texts={texts} />
  );
  return toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    components: { a: Anchor, pre: Pre, table: Table, 'viz-slot': Slot } as Partial<Components>,
  });
}
