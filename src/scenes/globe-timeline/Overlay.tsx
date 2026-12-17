'use client';

import Link from 'next/link';
import type { SceneEvent } from '../types';
import { type GlobeControls, MAX_ZOOM, MIN_ZOOM } from './controls';
import { formatYear } from './geo';
import type { State } from './state';

/** Stops presses on a panel from turning the globe under it. */
const keep = (event: React.PointerEvent) => event.stopPropagation();

export function Overlay({
  events,
  labels,
  mapHref,
  state,
  update,
  controls,
}: {
  events: SceneEvent[];
  labels: Record<string, string>;
  mapHref: string;
  state: State;
  update: (change: Partial<State>) => void;
  controls: GlobeControls;
}) {
  const chosen = events[state.selected];
  const year = (event: SceneEvent) => formatYear(event.year, labels.beforeEra);
  const zoom = (factor: number) => {
    controls.zoomBy(factor);
    update({ zoom: controls.zoom });
  };

  return (
    <div
      className="scene-ui"
      data-ready={state.status === 'ready' || undefined}
      data-zoom={state.zoom}
      data-projection={state.flat ? 'flat' : 'globe'}
    >
      {/* Points on the map; keyboard and screen readers use the timeline. */}
      <div className="scene-markers" aria-hidden="true">
        {state.status === 'ready' &&
          events.map((event, index) => (
            <button
              key={`${event.year} ${event.title}`}
              type="button"
              tabIndex={-1}
              className="scene-marker"
              data-year={event.year}
              aria-pressed={index === state.selected}
              title={event.title}
              ref={(element) => {
                if (element) controls.markers.set(index, element);
                else controls.markers.delete(index);
              }}
              onClick={() => update({ selected: index })}
            />
          ))}
      </div>

      <div className="scene-bar scene-panel" onPointerDown={keep}>
        <div role="group" aria-label={labels.projection}>
          {([false, true] as const).map((flat) => (
            <button key={String(flat)} type="button" aria-pressed={state.flat === flat} onClick={() => update({ flat })}>
              {flat ? labels.flat : labels.globe}
            </button>
          ))}
        </div>
        <label>
          <input type="checkbox" checked={state.borders} onChange={(event) => update({ borders: event.target.checked })} />{' '}
          {labels.borders}
        </label>
        <div>
          <button type="button" aria-label={labels.zoomOut} disabled={state.zoom <= MIN_ZOOM} onClick={() => zoom(1 / 1.4)}>
            −
          </button>
          <button type="button" aria-label={labels.zoomIn} disabled={state.zoom >= MAX_ZOOM} onClick={() => zoom(1.4)}>
            +
          </button>
        </div>
        <Link href={mapHref}>{labels.toMap}</Link>
      </div>

      <section className="scene-card scene-panel" onPointerDown={keep} aria-live="polite">
        {state.status === 'failed' ? (
          <p role="alert">{labels.failed}</p>
        ) : (
          <>
            {state.status === 'loading' && <p>{labels.loading}</p>}
            <p className="year">
              <bdi>{year(chosen)}</bdi>
            </p>
            <h2>{chosen.title}</h2>
            <p>{chosen.text}</p>
            {state.borders && <p className="note">{labels.bordersNote}</p>}
          </>
        )}
      </section>

      {/* Time runs in the reading direction of the language. */}
      <div className="timeline scene-panel" role="group" aria-label={labels.timeline} onPointerDown={keep}>
        {events.map((event, index) => (
          <button
            key={`${event.year} ${event.title}`}
            type="button"
            aria-pressed={index === state.selected}
            onClick={() => update({ selected: index })}
          >
            <bdi>{year(event)}</bdi>
          </button>
        ))}
      </div>
    </div>
  );
}
