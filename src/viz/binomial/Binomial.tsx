'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { binomPmf, normPdf } from '../stats/dist';
import { formatter } from '../stats/format';
import { grid, linePath, makeScale, ticks } from '../stats/plot';
import { Bars, Hint, Plot, Readout, Row, Slider, XAxis, YAxis } from '../stats/ui';

const experiment = (n: number, p: number): number[] => Array.from({ length: n }, () => (Math.random() < p ? 1 : 0));

export default function Binomial({ labels, locale }: VizProps) {
  const [n, setN] = useState(20);
  const [p, setP] = useState(0.3);
  const [overlay, setOverlay] = useState(false);
  const [trial, setTrial] = useState(() => experiment(20, 0.3));
  const f = formatter(locale);

  const ks = Array.from({ length: n + 1 }, (_, k) => k);
  const pmf = ks.map((k) => binomPmf(n, k, p));
  const mu = n * p;
  const sd = Math.sqrt(n * p * (1 - p));
  const successes = trial.reduce((a, b) => a + b, 0);
  const top = Math.max(...pmf, overlay ? normPdf(mu, mu, sd) : 0) * 1.18;
  const scale = makeScale({ x: [-0.8, n + 0.8], y: [0, top] });
  const strip = makeScale({ x: [0, 1], y: [0, 1], height: 44 });
  const width = Math.max(2, (scale.px(1) - scale.px(0)) * 0.78);
  const cell = Math.min(14, (scale.right - scale.left) / n);
  const redo = (nextN: number, nextP: number) => setTrial(experiment(nextN, nextP));

  return (
    <div className="stats">
      <Plot scale={scale} label={labels.plot}>
        <XAxis scale={scale} ticks={ticks(0, n, n <= 12 ? 1 : n <= 30 ? 5 : 10)} />
        <YAxis scale={scale} ticks={ticks(0, top, top > 0.4 ? 0.1 : top > 0.15 ? 0.05 : 0.02)} format={(v) => f.pct(v, 0)} />
        <Bars scale={scale} xs={ks} ys={pmf} width={width} className="hist" />
        {overlay && <path className="curve" d={linePath(grid(-0.8, n + 0.8, 300), (x) => normPdf(x, mu, sd), scale)} />}
        <line className="line dash" x1={scale.px(mu)} x2={scale.px(mu)} y1={scale.top} y2={scale.bottom} />
        <text className="lab" x={scale.px(mu) + 4} y={scale.top + 8}>np</text>
        <polygon points={`${scale.px(successes) - 7},${scale.bottom - 2} ${scale.px(successes) + 7},${scale.bottom - 2} ${scale.px(successes)},${scale.bottom - 14}`} fill="var(--text)" />
      </Plot>
      <Plot scale={strip} label={labels.strip}>
        {trial.map((x, i) => (
          <rect key={i} x={scale.left + i * cell} y={8} width={Math.max(1, cell - 2)} height={26} fill={x ? 'var(--text)' : 'var(--bg)'} stroke="var(--text)" strokeWidth={0.8} />
        ))}
      </Plot>
      <Row>
        <button type="button" onClick={() => redo(n, p)}>{labels.repeat}</button>
      </Row>
      <div className="ctls">
        <Slider label={labels.n} value={n} min={1} max={100} step={1} onChange={(v) => { setN(v); redo(v, p); }} format={(v) => f.num(v, 0)} />
        <Slider label={labels.p} value={p} min={0.02} max={0.98} step={0.01} onChange={(v) => { setP(v); redo(n, v); }} format={(v) => f.num(v, 2)} />
      </div>
      <Row>
        <label>
          <input type="checkbox" checked={overlay} onChange={(e) => setOverlay(e.target.checked)} /> {labels.overlay}
        </label>
      </Row>
      <Readout
        rows={[
          [labels.successes, f.num(successes, 0)],
          [labels.mean, f.num(mu, 2)],
          [labels.variance, f.num(sd * sd, 2)],
          [labels.mode, f.num(pmf.indexOf(Math.max(...pmf)), 0)],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
