'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { normCdf, normPdf } from '../stats/dist';
import { formatter } from '../stats/format';
import { areaPath, grid, linePath, makeScale, ticks } from '../stats/plot';
import { Plot, Readout, Segmented, Slider, XAxis } from '../stats/ui';

const LO = -9;
const HI = 9;

export default function Normal({ labels, locale }: VizProps) {
  const [mu, setMu] = useState(0);
  const [sd, setSd] = useState(1);
  const [t, setT] = useState(1);
  const [mode, setMode] = useState<'rule' | 'cdf'>('rule');
  const f = formatter(locale);
  const pdf = (x: number) => normPdf(x, mu, sd);
  const scale = makeScale({ x: [LO, HI], y: [0, pdf(mu) * 1.2] });
  const below = normCdf((t - mu) / sd);
  const within = (k: number) => normCdf(k) - normCdf(-k);

  return (
    <div className="stats">
      <Segmented label={labels.show} value={mode} onChange={setMode} options={[['rule', '68–95–99,7'], ['cdf', labels.threshold]]} />
      <Plot scale={scale} label={labels.plot}>
        {mode === 'rule' ? (
          <g>
            {[3, 2, 1].map((k) => (
              <path key={k} className={`area${k}`} d={areaPath(mu - k * sd, mu + k * sd, pdf, scale)} />
            ))}
          </g>
        ) : (
          <path className="area3" d={areaPath(LO, Math.max(LO, Math.min(HI, t)), pdf, scale)} />
        )}
        <XAxis scale={scale} ticks={ticks(LO, HI, 3)} />
        <path className="curve" d={linePath(grid(LO, HI, 300), pdf, scale)} />
        {mode === 'rule' ? (
          [1, 2, 3].map((k) => (
            <g key={k}>
              <line className="line dash" x1={scale.px(mu + k * sd)} x2={scale.px(mu + k * sd)} y1={scale.py(pdf(mu + k * sd))} y2={scale.bottom} />
              <text className="lab" x={scale.px(mu + k * sd)} y={scale.py(pdf(mu + k * sd)) - 5} textAnchor="middle">{`${k}σ`}</text>
            </g>
          ))
        ) : (
          <g>
            <line className="line" x1={scale.px(t)} x2={scale.px(t)} y1={scale.top} y2={scale.bottom} />
            <text className="note" x={scale.px(t) + 5} y={scale.top + 10}>{`t = ${f.num(t, 1)}`}</text>
          </g>
        )}
      </Plot>
      <div className="ctls">
        <Slider label={labels.mu} value={mu} min={-4} max={4} step={0.1} onChange={setMu} format={(v) => f.num(v, 1)} />
        <Slider label={labels.sigma} value={sd} min={0.5} max={3} step={0.1} onChange={setSd} format={(v) => f.num(v, 1)} />
        {mode === 'cdf' && <Slider label={labels.t} value={t} min={-9} max={9} step={0.1} onChange={setT} format={(v) => f.num(v, 1)} />}
      </div>
      <Readout
        rows={
          mode === 'rule'
            ? [
                [labels.within1, f.pct(within(1), 1)],
                [labels.within2, f.pct(within(2), 1)],
                [labels.within3, f.pct(within(3), 1)],
              ]
            : [
                [labels.left, f.pct(below, 2)],
                [labels.right, f.pct(1 - below, 2)],
                [labels.inSigma, f.num((t - mu) / sd, 2)],
              ]
        }
      />
    </div>
  );
}
