'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useLayoutEffect, useRef } from 'react';
import { levelOf } from '@/world/data';
import { mapHref } from '@/world/route';
import { useWorld, type Mode } from '@/world/WorldContext';

/** The same article as a panel beside the map or as a full page: only the frame changes. */
export function ArticleFrame({ children }: { children: React.ReactNode }) {
  const world = useWorld();
  const { data, route, visited, enabled, setMode } = world;
  // Without the 3D world there is nothing to stand beside.
  const mode = enabled ? world.mode : 'full';
  const locale = useLocale();
  const t = useTranslations('article');
  const frame = useRef<HTMLDivElement>(null);
  const anchor = useRef<{ element: Element; offset: number }>(null);

  // Text reflows with the width, so the reading position is kept by paragraph.
  const switchTo = (next: Mode) => {
    const top = frame.current!.getBoundingClientRect().top;
    // The first paragraph the reader can see below the sticky toolbar.
    const visible = frame.current!.querySelector('.article-tools')!.getBoundingClientRect().bottom;
    const element = [...frame.current!.querySelectorAll('.article > *')].find(
      (child) => child.getBoundingClientRect().bottom > visible + 1,
    );
    anchor.current = element ? { element, offset: element.getBoundingClientRect().top - top } : null;
    setMode(next);
  };

  useLayoutEffect(() => {
    if (!anchor.current) return;
    const { element, offset } = anchor.current;
    anchor.current = null;
    frame.current!.scrollTop +=
      element.getBoundingClientRect().top - frame.current!.getBoundingClientRect().top - offset;
  }, [mode]);

  return (
    <div className="article-frame" data-mode={mode} ref={frame}>
      <div className="article-tools">
        {mode === 'panel' ? (
          <button type="button" onClick={() => switchTo('full')}>
            {t('expand')}
          </button>
        ) : (
          visited &&
          enabled && (
            <button type="button" className="collapse" onClick={() => switchTo('panel')}>
              {t('collapse')}
            </button>
          )
        )}
        <Link href={mapHref(locale, route.kind === 'topic' ? levelOf(data, route.slug) : undefined)}>{t('toMap')}</Link>
      </div>
      {children}
    </div>
  );
}
