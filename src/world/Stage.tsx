'use client';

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
      <Notice />
    </div>
  );
}
