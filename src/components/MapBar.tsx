'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { MapTopic } from '@/world/data';
import { allHref, mapHref } from '@/world/route';
import { useWorld } from '@/world/WorldContext';

/** Which view of the map is open, and the way up from the open section. */
export function MapBar() {
  const { data, route, openTopic } = useWorld();
  const locale = useLocale();
  const t = useTranslations('map');
  const all = route.kind === 'map' && route.all;
  const byslug = new Map(data.topics.map((topic) => [topic.slug, topic]));

  const path: MapTopic[] = [];
  let at = route.kind === 'map' && route.section ? byslug.get(route.section) : undefined;
  for (; at; at = at.parent ? byslug.get(at.parent) : undefined) path.unshift(at);
  const section = path.at(-1);

  return (
    <div className="map-bar">
      <nav aria-label={t('views')} className="map-views">
        <Link href={mapHref(locale)} aria-current={all ? undefined : 'true'}>
          {t('bySections')}
        </Link>
        <Link href={allHref(locale)} aria-current={all ? 'page' : undefined}>
          {t('allTopics')}
        </Link>
      </nav>
      {!all && (
        <nav aria-label={t('path')} className="map-path">
          <Link href={mapHref(locale)} aria-current={section ? undefined : 'page'}>
            {t('top')}
          </Link>
          {path.map((topic) => (
            <Link key={topic.slug} href={mapHref(locale, topic.slug)} prefetch={false} aria-current={topic === section ? 'page' : undefined}>
              <bdi>{topic.title}</bdi>
            </Link>
          ))}
          {section && (
            <Link
              className="overview"
              href={`/${locale}/knowledge/${section.slug}`}
              prefetch={false}
              onClick={(event) => {
                if (section.state !== 'untranslated') return;
                event.preventDefault();
                openTopic(section.slug);
              }}
            >
              {t('overview')}
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
