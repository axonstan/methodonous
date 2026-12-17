import { MapBar } from './MapBar';
import { TopicList } from './TopicList';

/** The side of every view of the map: its name, the way through it and all topics. */
export function MapPanel({ title }: { title: React.ReactNode }) {
  return (
    <section className="map-panel">
      <h1>{title}</h1>
      <MapBar />
      <TopicList />
    </section>
  );
}
