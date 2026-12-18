'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { boardScale, DotBoard, dotStats, MeanMark, MedianMark, PRESETS, PresetRow, XMAX } from '../stats/DotBoard';
import { formatter } from '../stats/format';
import { mean, sum } from '../stats/moments';
import { Hint, Readout, Row, Slider } from '../stats/ui';

export default function Mean({ labels, locale }: VizProps) {
  const [xs, setXs] = useState<number[]>([...PRESETS.tail]);
  const [c, setC] = useState(10);
  const f = formatter(locale);
  const st = dotStats(xs);
  const scale = boardScale();
  const squares = (at: number) => mean(xs.map((x) => (x - at) ** 2));
  const absolutes = (at: number) => mean(xs.map((x) => Math.abs(x - at)));
  const round = (v: number) => Math.round(v * 10) / 10;

  return (
    <div className="stats">
      <DotBoard xs={xs} onChange={setXs} label={(i) => `${labels.point} ${i + 1}`} caption={labels.plot}>
        <MedianMark scale={scale} median={st.median} label={labels.median} />
        <MeanMark scale={scale} mean={st.mean} />
        <line className="line" x1={scale.px(c)} x2={scale.px(c)} y1={46} y2={scale.bottom} />
        <text className="note" x={scale.px(c) + 4} y={58}>c</text>
      </DotBoard>
      <PresetRow labels={{ title: labels.presetsTitle, sym: labels.sym, tail: labels.tail, out: labels.out }} onPick={setXs} />
      <div className="ctls">
        <Slider label={labels.trial} value={c} min={0} max={XMAX} step={0.1} onChange={setC} format={(v) => f.num(v, 1)} />
      </div>
      <Row>
        <button type="button" onClick={() => setC(round(st.mean))}>{labels.toMean}</button>
        <button type="button" onClick={() => setC(round(st.median))}>{labels.toMedian}</button>
      </Row>
      <Readout
        rows={[
          [labels.mean, f.num(st.mean)],
          [labels.median, f.num(st.median)],
          [labels.sumDeviations, f.num(sum(xs.map((x) => x - st.mean)), 2)],
          [labels.squaresAtC, f.num(squares(c))],
          [labels.squaresAtMean, f.num(squares(st.mean))],
          [labels.absAtC, f.num(absolutes(c))],
          [labels.absAtMedian, f.num(absolutes(st.median))],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
