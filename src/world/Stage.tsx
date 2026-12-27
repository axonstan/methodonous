'use client';

import { useTranslations } from 'next-intl';
import { TopicList } from '@/components/TopicList';
import dynamic from 'next/dynamic';
import { Component, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useMediaQuery } from './browser';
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
  const { route, mode, enabled, sceneTopic, fail, notice } = useWorld();
  const needed =
    enabled && (route.kind === 'home' || route.kind === 'map' || sceneTopic || (route.kind === 'topic' && mode === 'panel'));
  const t = useTranslations('map');
  const mobile = useMediaQuery('(max-width: 719px)');
  const pathname = usePathname();
  const [sidebar, setSidebar] = useState(true);
  const [sheetPath, setSheetPath] = useState<string>();
  const toggle = useRef<HTMLButtonElement>(null);
  const showContents = enabled && (route.kind === 'map' || (route.kind === 'topic' && mode === 'panel' && !sceneTopic));
  const sheetOpen = mobile && showContents && sheetPath === pathname;
  const contents = mobile ? sheetOpen : sidebar;
  if (sheetPath && !sheetOpen) setSheetPath(undefined);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!mobile || !viewport) return;
    const style = document.body.style;
    const resize = () => style.setProperty('--visible-height', `${Math.min(window.innerHeight, viewport.height)}px`);
    resize();
    viewport.addEventListener('resize', resize);
    return () => {
      viewport.removeEventListener('resize', resize);
      style.removeProperty('--visible-height');
    };
  }, [mobile]);

  useEffect(() => {
    if (!sheetOpen || notice) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSheetPath(undefined);
        toggle.current?.focus();
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [sheetOpen, notice]);
  const contentsButton = (
    <button
      ref={toggle}
      type="button"
      className="contents-toggle"
      aria-label={t(contents ? 'hideContents' : 'showContents')}
      title={t(contents ? 'hideContents' : 'showContents')}
      aria-expanded={contents}
      aria-controls="contents-tree"
      onClick={() => {
        if (mobile) setSheetPath(sheetOpen ? undefined : pathname);
        else setSidebar(!sidebar);
      }}
    >
      <span aria-hidden="true">«</span>
      {mobile && t('contents')}
    </button>
  );
  const [loaded, setLoaded] = useState(false);
  // Once loaded the canvas stays, so the camera can fly between screens.
  if (needed && !loaded) setLoaded(true);

  return (
    <div className="stage" data-world={enabled ? 'on' : 'off'}>
      {enabled && loaded && (
        <WorldBoundary onError={fail}>
          <World inert={sheetOpen} />
        </WorldBoundary>
      )}
      <main inert={sheetOpen}>{children}</main>
      {showContents && (
        <aside className="map-panel" data-open={contents} aria-label={t('contents')}>
          <div id="contents-tree" hidden={!mobile && !contents} inert={!contents}>
            <h2>{t('contents')}</h2>
            <TopicList />
          </div>
          {!mobile && contentsButton}
        </aside>
      )}
      {showContents && mobile && contentsButton}
      <Notice />
    </div>
  );
}
