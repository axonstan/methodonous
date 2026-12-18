'use client';

import { type ComponentType, useEffect, useState } from 'react';
import { useHydrated } from '@/components/useHydrated';
import type { VizId } from './ids';
import { VIZ } from './registry';
import type { VizProps } from './types';
import { VizBoundary } from './VizBoundary';

export interface VizSlotTexts {
  loading: string;
  /** Shown in the built page: stays if scripts never run. */
  note: string;
  failed: string;
  /** The label of the button that returns a visualization to its start. */
  reset: string;
}

/** The place of a visualization in an article. Each slot has its own state. */
export function VizSlot({ id, texts, ...props }: VizProps & { id: VizId; texts: VizSlotTexts }) {
  const hydrated = useHydrated();
  /** Changing the key makes the visualization start over with fresh state. */
  const [run, setRun] = useState(0);
  const [loaded, setLoaded] = useState<{ Viz: ComponentType<VizProps> } | 'failed'>();

  useEffect(() => {
    let current = true;
    VIZ[id]().then(
      (module) => current && setLoaded({ Viz: module.default }),
      () => current && setLoaded('failed'),
    );
    return () => {
      current = false;
    };
  }, [id]);

  return (
    <figure className="viz" data-viz={id}>
      <div className="viz-head">
        <figcaption>{props.labels.title}</figcaption>
        {loaded && loaded !== 'failed' && (
          <button type="button" onClick={() => setRun((n) => n + 1)}>
            {texts.reset}
          </button>
        )}
      </div>
      {loaded === 'failed' ? (
        <p role="alert">{texts.failed}</p>
      ) : loaded ? (
        <VizBoundary message={texts.failed}>
          <loaded.Viz key={run} {...props} />
        </VizBoundary>
      ) : (
        <p>{hydrated ? texts.loading : texts.note}</p>
      )}
    </figure>
  );
}
