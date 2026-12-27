'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useLayoutEffect, useRef } from 'react';
import { mapHref } from '@/world/route';
import { useWorld, type Mode } from '@/world/WorldContext';

/** The same article as a panel beside the map or as a full page: only the frame changes. */
export function ArticleFrame({ children }: { children: React.ReactNode }) {
  const world = useWorld();
  const { query, visited, enabled, setMode } = world;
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
        <Link href={mapHref(locale) + query}>
          <span aria-hidden="true">←</span>
          {t('toMap')}
        </Link>
        {enabled && (mode === 'panel' || visited) && (
          <button type="button" onClick={() => switchTo(mode === 'panel' ? 'full' : 'panel')}>
            {t(mode === 'panel' ? 'expand' : 'collapse')}
            <span aria-hidden="true">{mode === 'panel' ? '↗' : '↙'}</span>
          </button>
        )}
      </div>
      {children}
    </div>
  );
}
