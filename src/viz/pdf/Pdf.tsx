'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { SHAPES } from '../stats/distributions';
import { formatter } from '../stats/format';
import { areaPath, grid, linePath, makeScale, ticks } from '../stats/plot';
import { Hint, Plot, Readout, Segmented, Slider, XAxis, YAxis } from '../stats/ui';

type Key = 'norm' | 'exp' | 'unif';
const SAMPLE = 500;

const sampleOf = (key: Key) =>
  Array.from({ length: SAMPLE }, () => SHAPES[key].ppf(Math.min(0.9999, Math.max(0.0001, Math.random()))));

export default function Pdf({ labels, locale }: VizProps) {
  const [key, setKey] = useState<Key>('norm');
  const [a, setA] = useState<number>(SHAPES.norm.a0);
  const [b, setB] = useState<number>(SHAPES.norm.b0);
  const [sample, setSample] = useState(() => sampleOf('norm'));
  const shape = SHAPES[key];
  const f = formatter(locale);
  const scale = makeScale({ x: [shape.x[0], shape.x[1]], y: [0, shape.top] });
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const inside = sample.filter((v) => v > lo && v < hi).length / sample.length;
  const yTicks = ticks(0, shape.top, shape.top > 2 ? 1 : shape.top > 1 ? 0.5 : 0.1);

  const choose = (next: Key) => {
    setKey(next);
    setA(SHAPES[next].a0);
    setB(SHAPES[next].b0);
    setSample(sampleOf(next));
  };

  return (
    <div className="stats">
      <Segmented label={labels.source} value={key} onChange={choose} options={[['norm', labels.norm], ['exp', labels.exp], ['unif', labels.unif]]} />
      <Plot scale={scale} label={labels.plot}>
        <XAxis scale={scale} ticks={ticks(shape.x[0], shape.x[1], shape.tick)} format={(v) => f.num(v, shape.digits)} />
        <YAxis scale={scale} ticks={yTicks} format={(v) => f.num(v, shape.top > 1 ? 1 : 2)} />
        <path className="area3" d={areaPath(lo, hi, shape.pdf, scale)} />
        <path className="curve" d={linePath(grid(shape.x[0], shape.x[1], 400), shape.pdf, scale)} />
        {sample
          .filter((v) => v >= shape.x[0] && v <= shape.x[1])
          .map((v, i) => (
            <line key={i} className="line" style={{ strokeOpacity: 0.25 }} x1={scale.px(v)} x2={scale.px(v)} y1={scale.bottom - 7} y2={scale.bottom} />
          ))}
        {[lo, hi].map((v) => (
          <line key={v} className="line dash" x1={scale.px(v)} x2={scale.px(v)} y1={scale.py(shape.pdf(v))} y2={scale.bottom} />
        ))}
      </Plot>
      <div className="ctls">
        <Slider label={labels.left} value={a} min={shape.x[0]} max={shape.x[1]} step={shape.slider} onChange={setA} format={(v) => f.num(v, 2)} />
        <Slider label={labels.right} value={b} min={shape.x[0]} max={shape.x[1]} step={shape.slider} onChange={setB} format={(v) => f.num(v, 2)} />
      </div>
      <Readout
        rows={[
          [labels.area, f.pct(shape.cdf(hi) - shape.cdf(lo), 2)],
          [labels.share, f.pct(inside, 1)],
          [labels.density, f.num(shape.pdf(lo), 3)],
          [labels.point, '0'],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
