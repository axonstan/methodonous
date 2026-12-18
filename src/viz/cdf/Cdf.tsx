'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { CdfCurve } from '../stats/CdfCurve';
import { SHAPES } from '../stats/distributions';
import { formatter } from '../stats/format';
import { makeScale, ticks } from '../stats/plot';
import { Hint, Plot, Readout, Segmented, Slider, XAxis, YAxis } from '../stats/ui';

type Key = 'die' | 'norm' | 'exp';

export default function Cdf({ labels, locale }: VizProps) {
  const [key, setKey] = useState<Key>('die');
  const [x, setX] = useState<number>(SHAPES.die.t0);
  const [a, setA] = useState<number>(SHAPES.die.a0);
  const shape = SHAPES[key];
  const f = formatter(locale);
  const scale = makeScale({ x: [shape.x[0], shape.x[1]], y: [0, 1.04] });
  const atom = shape.kind === 'discrete' && Number.isInteger(x) && x >= 1 && x <= 6 ? 1 / 6 : 0;
  const lo = Math.min(a, x);
  const hi = Math.max(a, x);

  const mark = (v: number, className: string) => (
    <g>
      <line className={className} x1={scale.px(v)} x2={scale.px(v)} y1={scale.py(shape.cdf(v))} y2={scale.bottom} />
      <line className={className} x1={scale.left} x2={scale.px(v)} y1={scale.py(shape.cdf(v))} y2={scale.py(shape.cdf(v))} />
    </g>
  );
  const choose = (next: Key) => {
    setKey(next);
    setX(SHAPES[next].t0);
    setA(SHAPES[next].a0);
  };

  return (
    <div className="stats">
      <Segmented label={labels.source} value={key} onChange={choose} options={[['die', labels.die], ['norm', labels.norm], ['exp', labels.exp]]} />
      <Plot scale={scale} label={labels.plot}>
        <XAxis scale={scale} ticks={ticks(shape.x[0], shape.x[1], shape.tick)} format={(v) => f.num(v, shape.digits)} />
        <YAxis scale={scale} ticks={[0, 0.25, 0.5, 0.75, 1]} format={(v) => f.num(v, 2)} />
        <CdfCurve shape={shape} scale={scale} />
        {mark(a, 'line dash')}
        {mark(x, 'line')}
        <text className="lab" x={scale.px(a) + 4} y={scale.bottom - 6}>a</text>
        <text className="note" x={scale.px(x) + 4} y={scale.bottom - 6}>x</text>
      </Plot>
      <div className="ctls">
        <Slider label={labels.pointX} value={x} min={shape.x[0]} max={shape.x[1]} step={shape.slider} onChange={setX} format={(v) => f.num(v, 2)} />
        <Slider label={labels.pointA} value={a} min={shape.x[0]} max={shape.x[1]} step={shape.slider} onChange={setA} format={(v) => f.num(v, 2)} />
      </div>
      <Readout
        rows={[
          [labels.fx, f.pct(shape.cdf(x), 2)],
          [labels.tail, f.pct(1 - shape.cdf(x), 2)],
          [labels.between, f.pct(shape.cdf(hi) - shape.cdf(lo), 2)],
          [labels.atom, shape.kind === 'discrete' ? f.pct(atom, 1) : '0'],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
