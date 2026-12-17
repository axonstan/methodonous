/** Visualizations are plain React components: they know nothing about the site's framework. */
export interface VizProps {
  labels: Record<string, string>;
  locale: string;
}
