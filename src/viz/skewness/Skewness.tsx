'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { boardScale, DotBoard, dotStats, MeanMark, MedianMark, PRESETS, PresetRow, XMAX } from '../stats/DotBoard';
import { formatter } from '../stats/format';
import { Hint, Readout } from '../stats/ui';

export default function Skewness({ labels, locale }: VizProps) {
  const [xs, setXs] = useState<number[]>([...PRESETS.tail]);
  const f = formatter(locale);
  const st = dotStats(xs);
  const scale = boardScale();
  const tail = Math.abs(st.skew) < 0.15 ? labels.flat : st.skew > 0 ? labels.toRight : labels.toLeft;

  return (
    <div className="stats">
      <DotBoard xs={xs} onChange={setXs} label={(i) => `${labels.point} ${i + 1}`} caption={labels.plot}>
        <MedianMark scale={scale} median={st.median} label={labels.median} />
        <MeanMark scale={scale} mean={st.mean} />
      </DotBoard>
      <PresetRow labels={{ title: labels.presetsTitle, sym: labels.sym, tail: labels.tail, out: labels.out }} onPick={setXs}>
        <button type="button" onClick={() => setXs(xs.map((x) => XMAX - x))}>{labels.mirror}</button>
      </PresetRow>
      <Readout
        rows={[
          [labels.skew, f.num(st.skew)],
          [labels.mean, f.num(st.mean)],
          [labels.median, f.num(st.median)],
          [labels.gap, f.num(st.mean - st.median)],
          [labels.tailSide, tail],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
