'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { BandMark, boardScale, DotBoard, dotStats, MeanMark, PRESETS, XMAX } from '../stats/DotBoard';
import { formatter } from '../stats/format';
import { variance } from '../stats/moments';
import { Hint, Readout, Row } from '../stats/ui';

export default function Variance({ labels, locale }: VizProps) {
  const [xs, setXs] = useState<number[]>([...PRESETS.sym]);
  const f = formatter(locale);
  const st = dotStats(xs);
  const scale = boardScale();

  /** Moves every point by d, as far as the board allows. */
  const shift = (d: number) => {
    const by = Math.max(-st.min, Math.min(XMAX - st.max, d));
    setXs(xs.map((x) => x + by));
  };
  /** Scales distances from the mean by k; a stretch stops when the first point reaches the edge. */
  const stretch = (k: number) => {
    let factor = k;
    if (k > 1) {
      for (const x of xs) {
        const d = x - st.mean;
        if (d > 1e-9) factor = Math.min(factor, (XMAX - st.mean) / d);
        else if (d < -1e-9) factor = Math.min(factor, st.mean / -d);
      }
    }
    setXs(xs.map((x) => st.mean + factor * (x - st.mean)));
  };

  return (
    <div className="stats">
      <DotBoard xs={xs} onChange={setXs} label={(i) => `${labels.point} ${i + 1}`} caption={labels.plot}>
        <BandMark scale={scale} st={st} label={labels.band} />
        <MeanMark scale={scale} mean={st.mean} />
      </DotBoard>
      <Row>
        <button type="button" onClick={() => shift(2)}>{labels.right}</button>
        <button type="button" onClick={() => shift(-2)}>{labels.left}</button>
        <button type="button" onClick={() => stretch(1.5)}>{labels.stretch}</button>
        <button type="button" onClick={() => stretch(0.5)}>{labels.shrink}</button>
        <button type="button" onClick={() => setXs([...PRESETS.sym])}>{labels.again}</button>
      </Row>
      <Readout
        rows={[
          [labels.mean, f.num(st.mean)],
          [labels.variance, f.num(st.variance)],
          [labels.sd, f.num(st.sd)],
          [labels.unbiased, f.num(variance(xs, 1))],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
