'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { binomPmf, poisPmf } from '../stats/dist';
import { formatter } from '../stats/format';
import { makeScale, ticks } from '../stats/plot';
import { Bars, Plot, Readout, Slider, XAxis, YAxis } from '../stats/ui';

export default function Poisson({ labels, locale }: VizProps) {
  const [rate, setRate] = useState(4);
  const [n, setN] = useState(20);
  const f = formatter(locale);
  const p = Math.min(1, rate / n);
  const kmax = Math.min(40, Math.ceil(rate + 6 * Math.sqrt(rate) + 4));
  const ks = Array.from({ length: kmax + 1 }, (_, k) => k);
  const poisson = ks.map((k) => poisPmf(k, rate));
  const binomial = ks.map((k) => binomPmf(n, k, p));
  const top = Math.max(...poisson, ...binomial) * 1.18;
  const scale = makeScale({ x: [-0.8, kmax + 0.8], y: [0, top] });
  const width = Math.max(2, (scale.px(1) - scale.px(0)) * 0.78);

  return (
    <div className="stats">
      <Plot scale={scale} label={labels.plot}>
        <XAxis scale={scale} ticks={ticks(0, kmax, kmax <= 15 ? 1 : kmax <= 30 ? 5 : 10)} />
        <YAxis scale={scale} ticks={ticks(0, top, top > 0.2 ? 0.05 : 0.02)} format={(v) => f.pct(v, 0)} />
        <Bars scale={scale} xs={ks} ys={poisson} width={width} className="hist" />
        {binomial.map((v, i) => (
          <circle key={i} className="open" cx={scale.px(i)} cy={scale.py(v)} r={4.5} />
        ))}
      </Plot>
      <div className="ctls">
        <Slider label={labels.rate} value={rate} min={0.5} max={15} step={0.1} onChange={setRate} format={(v) => f.num(v, 1)} />
        <Slider label={labels.n} value={n} min={16} max={400} step={1} onChange={setN} format={(v) => f.num(v, 0)} />
      </div>
      <Readout
        rows={[
          [labels.mean, f.num(rate, 1)],
          [labels.p, f.num(p, 3)],
          [labels.gap, f.pct(Math.max(...poisson.map((v, i) => Math.abs(v - binomial[i]))), 2)],
        ]}
      />
    </div>
  );
}
