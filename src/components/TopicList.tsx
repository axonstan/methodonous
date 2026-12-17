'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useWorld } from '@/world/WorldContext';

/** Every topic as a link: the keyboard way into the map, and the map itself without 3D. */
export function TopicList() {
  const { data, openTopic } = useWorld();
  const locale = useLocale();
  const t = useTranslations('map');
  const byslug = new Map(data.nodes.map((node) => [node.slug, node]));
  const linked = (slug: string) =>
    data.edges.flatMap(([a, b]) => (a === slug ? [b] : b === slug ? [a] : [])).map((other) => byslug.get(other)!);

  return (
    <nav aria-label={t('topics')}>
      <ul className="topic-list">
        {data.nodes.map((node) => (
          <li key={node.slug}>
            <Link
              href={`/${locale}/knowledge/${node.slug}`}
              prefetch={false}
              onClick={(event) => {
                if (node.state !== 'untranslated') return;
                event.preventDefault();
                openTopic(node.slug);
              }}
            >
              <bdi>{node.title}</bdi>
            </Link>
            {node.state === 'untranslated' && <span className="tag">RU</span>}
            {linked(node.slug).length > 0 && (
              <p className="topic-links">
                {t('linked')}{' '}
                {linked(node.slug).map((other, index) => (
                  <span key={other.slug}>
                    {index > 0 && ', '}
                    <bdi>{other.title}</bdi>
                  </span>
                ))}
              </p>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
