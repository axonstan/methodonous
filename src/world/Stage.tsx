'use client';

import { useTranslations } from 'next-intl';
import { TopicList } from '@/components/TopicList';
import dynamic from 'next/dynamic';
import { Component, useState } from 'react';
import { Notice } from './Notice';
import { useWorld } from './WorldContext';

// Three.js and the world are downloaded only when a screen needs them.
const World = dynamic(() => import('./World'), { ssr: false });

class WorldBoundary extends Component<{ onError: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function Stage({ children }: { children: React.ReactNode }) {
  const { route, mode, enabled, sceneTopic, fail } = useWorld();
  const needed =
    enabled && (route.kind === 'home' || route.kind === 'map' || sceneTopic || (route.kind === 'topic' && mode === 'panel'));
  const t = useTranslations('map');
  const [contents, setContents] = useState(true);
  const showContents = enabled && (route.kind === 'map' || (route.kind === 'topic' && mode === 'panel' && !sceneTopic));
  const [loaded, setLoaded] = useState(false);
  // Once loaded the canvas stays, so the camera can fly between screens.
  if (needed && !loaded) setLoaded(true);

  return (
    <div className="stage" data-world={enabled ? 'on' : 'off'}>
      {enabled && loaded && (
        <WorldBoundary onError={fail}>
          <World />
        </WorldBoundary>
      )}
      <main>{children}</main>
      {showContents && (
        <aside className="map-panel" data-open={contents} aria-label={t('contents')}>
          <div id="contents-tree" hidden={!contents}>
            <h2>{t('contents')}</h2>
            <TopicList />
          </div>
          <button
            type="button"
            className="contents-toggle"
            aria-label={t(contents ? 'hideContents' : 'showContents')}
            title={t(contents ? 'hideContents' : 'showContents')}
            aria-expanded={contents}
            aria-controls="contents-tree"
            onClick={() => setContents(!contents)}
          >
            <span aria-hidden="true">«</span>
          </button>
        </aside>
      )}
      <Notice />
    </div>
  );
}
