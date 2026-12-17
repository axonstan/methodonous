/** A scene event in the language of the address. */
export interface SceneEvent {
  year: number;
  lat: number;
  lon: number;
  title: string;
  text: string;
}

/** What a scene topic's page hands to the world. It arrives only when the visitor goes there. */
export interface SceneInput {
  slug: string;
  id: 'globe-timeline';
  events: SceneEvent[];
  labels: Record<string, string>;
}
