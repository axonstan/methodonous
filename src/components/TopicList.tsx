'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { MapTopic } from '@/world/data';
import { mapHref } from '@/world/route';
import { useWorld } from '@/world/WorldContext';

/** The whole tree of topics as links: the keyboard way into the map, and the map itself without 3D. */
export function TopicList() {
  const { data, route, openTopic, query, view, openNode, enabled } = useWorld();
  const locale = useLocale();
  const t = useTranslations('map');
  const byslug = new Map(data.topics.map((topic) => [topic.slug, topic]));
  const linked = (slug: string) =>
    data.links.flatMap(([a, b]) => (a === slug ? [b] : b === slug ? [a] : [])).map((other) => byslug.get(other)!);
  const open = route.kind === 'map' ? route.section : undefined;

  const article = (topic: MapTopic) => ({
    href: `/${locale}/knowledge/${topic.slug}${query}`,
    prefetch: false,
    'aria-current': route.kind === 'topic' && route.slug === topic.slug ? 'page' as const : undefined,
    onClick: (event: React.MouseEvent) => {
      if (topic.state !== 'untranslated') return;
      event.preventDefault();
      openTopic(topic.slug);
    },
  });

  const items = (parent?: string) =>
    data.topics
      .filter((topic) => topic.parent === parent)
      .map((topic) => (
        <li key={topic.slug}>
          <div className="topic-row">
            {topic.section && enabled ? (
              <button type="button" aria-expanded={view.expanded.includes(topic.slug)} onClick={() => openNode(topic.slug)}>
                <bdi>{topic.title}</bdi>
              </button>
            ) : topic.section ? (
              <Link
                href={mapHref(locale, topic.slug)}
                prefetch={false}
                aria-current={open === topic.slug ? 'page' : undefined}
              >
                <bdi>{topic.title}</bdi>
              </Link>
            ) : (
              <Link {...article(topic)}>
                <bdi>{topic.title}</bdi>
              </Link>
            )}
            {enabled && topic.section && <small>{topic.leaves}</small>}
            {topic.state === 'untranslated' && <span className="tag">RU</span>}
            {topic.section && (
              <Link {...article(topic)} className="overview" aria-label={`${t('overview')}: ${topic.title}`}>
                {t('article')}
              </Link>
            )}
          </div>
          {!enabled && linked(topic.slug).length > 0 && (
            <p className="topic-links">
              {t('linked')}{' '}
              {linked(topic.slug).map((other, index) => (
                <span key={other.slug}>
                  {index > 0 && ', '}
                  <bdi>{other.title}</bdi>
                </span>
              ))}
            </p>
          )}
          {topic.section && (!enabled || view.expanded.includes(topic.slug)) && (
            <ul className="topic-list">{items(topic.slug)}</ul>
          )}
        </li>
      ));

  return (
    <nav aria-label={t('topics')}>
      <ul className="topic-list">{items()}</ul>
    </nav>
  );
}
