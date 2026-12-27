'use client';

import { useTranslations } from 'next-intl';
import { useWorld } from '@/world/WorldContext';

export function MapBar() {
  const { data, enabled, view, changeMap } = useWorld();
  const t = useTranslations('map');
  if (!enabled) return null;
  const all = data.topics.filter((n) => n.section).map((n) => n.slug);
  return (
    <div className="map-bar" role="group" aria-label={t('views')}>
      {(['2d', '3d'] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          aria-pressed={view.mode === mode}
          onClick={() => view.mode !== mode && changeMap({ mode })}
        >
          {mode.toUpperCase()}
        </button>
      ))}
      <label>
        {t(view.mode === '3d' ? 'layers' : 'distance')}
        <input
          type="range"
          min="1"
          max="5"
          step="1"
          value={view.step}
          onChange={(event) => changeMap({ step: Number(event.target.value) }, true)}
        />
        <span dir="ltr">{view.step}/5</span>
      </label>
      <button type="button" disabled={view.expanded.length === all.length} onClick={() => changeMap({ expanded: all })}>
        {t('expandAll')}
      </button>
      <button type="button" disabled={!view.expanded.length} onClick={() => changeMap({ expanded: [] })}>
        {t('collapseAll')}
      </button>
    </div>
  );
}
