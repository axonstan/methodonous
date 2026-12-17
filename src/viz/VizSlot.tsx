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
}

/** The place of a visualization in an article. Each slot has its own state. */
export function VizSlot({ id, texts, ...props }: VizProps & { id: VizId; texts: VizSlotTexts }) {
  const hydrated = useHydrated();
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
      <figcaption>{props.labels.title}</figcaption>
      {loaded === 'failed' ? (
        <p role="alert">{texts.failed}</p>
      ) : loaded ? (
        <VizBoundary message={texts.failed}>
          <loaded.Viz {...props} />
        </VizBoundary>
      ) : (
        <p>{hydrated ? texts.loading : texts.note}</p>
      )}
    </figure>
  );
}
