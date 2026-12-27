'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { useWorld } from './WorldContext';

/** Says on the map that the chosen topic has no translation; the map stays. */
export function Notice() {
  const { notice, closeNotice, data, query } = useWorld();
  const t = useTranslations('noTranslation');
  const close = useRef<HTMLButtonElement>(null);
  const node = data.topics.find((topic) => topic.slug === notice);

  useEffect(() => {
    if (!node) return;
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && closeNotice();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [node, closeNotice]);

  if (!node) return null;
  return (
    <div className="notice" role="dialog" aria-labelledby="notice-title">
      <h2 id="notice-title">{t('title')}</h2>
      <p>
        <bdi lang="ru">{node.title}</bdi>
      </p>
      <p>{t('text')}</p>
      <p className="actions">
        <Link href={`/ru/knowledge/${node.slug}${query}`} prefetch={false}>
          {t('readRussian')}
        </Link>
        <button type="button" ref={close} onClick={closeNotice}>
          {t('toMap')}
        </button>
      </p>
    </div>
  );
}
