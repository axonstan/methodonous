'use client';

import { useWorld } from '@/world/WorldContext';
import { TopicList } from './TopicList';

/** The complete tree for the static page and browsers without WebGL. */
export function MapPanel({ title }: { title: React.ReactNode }) {
  if (useWorld().enabled) return null;
  return (
    <section className="map-panel">
      <h1>{title}</h1>
      <TopicList />
    </section>
  );
}
