'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { formatter } from '../stats/format';
import { areaPath, grid, linePath, makeScale, ticks } from '../stats/plot';
import { Hint, Plot, Readout, Segmented, Slider, XAxis, YAxis } from '../stats/ui';

const X0 = -1;
const X1 = 6;
const GAP = 0.2;

export default function Uniform({ labels, locale }: VizProps) {
  const [a, setA] = useState(1);
  const [b, setB] = useState(3);
  const [c, setC] = useState(1.5);
  const [d, setD] = useState(2.5);
  const [mode, setMode] = useState<'pdf' | 'cdf'>('pdf');
  const f = formatter(locale);
  const scale = makeScale({ x: [X0, X1], y: [0, mode === 'pdf' ? 2.4 : 1.04] });
  const pdf = (x: number) => (x >= a && x <= b ? 1 / (b - a) : 0);
  const cdf = (x: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  const lo = Math.min(c, d);
  const hi = Math.max(c, d);
  const inside = Math.max(0, Math.min(hi, b) - Math.max(lo, a)) / (b - a);
  const one = (v: number) => f.num(v, 1);

  return (
    <div className="stats">
      <Segmented label={labels.show} value={mode} onChange={setMode} options={[['pdf', labels.pdf], ['cdf', labels.cdf]]} />
      <Plot scale={scale} label={labels.plot}>
        <XAxis scale={scale} ticks={ticks(X0, X1, 1)} />
        {mode === 'pdf' ? (
          <g>
            <YAxis scale={scale} ticks={[0, 0.5, 1, 1.5, 2]} format={one} />
            <path className="area3" d={areaPath(lo, hi, pdf, scale)} />
            <path className="curve" d={linePath(grid(X0, X1, 600), pdf, scale)} />
          </g>
        ) : (
          <g>
            <YAxis scale={scale} ticks={[0, 0.25, 0.5, 0.75, 1]} format={(v) => f.num(v, 2)} />
            <path className="curve" d={linePath(grid(X0, X1, 600), cdf, scale)} />
          </g>
        )}
        {[lo, hi].map((v) => (
          <line key={v} className="line dash" x1={scale.px(v)} x2={scale.px(v)} y1={scale.top} y2={scale.bottom} />
        ))}
      </Plot>
      <div className="ctls">
        <Slider label={labels.start} value={a} min={-1} max={4} step={0.1} onChange={(v) => { setA(v); if (b < v + GAP) setB(v + GAP); }} format={one} />
        <Slider label={labels.end} value={b} min={0} max={6} step={0.1} onChange={(v) => setB(Math.max(v, a + GAP))} format={one} />
        <Slider label={labels.from} value={c} min={-1} max={6} step={0.1} onChange={setC} format={one} />
        <Slider label={labels.to} value={d} min={-1} max={6} step={0.1} onChange={setD} format={one} />
      </div>
      <Readout
        rows={[
          [labels.height, f.num(1 / (b - a), 3)],
          [labels.mean, f.num((a + b) / 2, 2)],
          [labels.variance, f.num((b - a) ** 2 / 12, 3)],
          [labels.probability, f.pct(inside, 1)],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
