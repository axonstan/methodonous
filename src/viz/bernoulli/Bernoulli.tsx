'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { formatter } from '../stats/format';
import { makeScale } from '../stats/plot';
import { Bars, Hint, Plot, Readout, Row, Slider, XAxis } from '../stats/ui';

const KEEP = 40;

interface Tally {
  n: number;
  ones: number;
  last: number[];
}
const play = (tally: Tally, p: number, times: number): Tally => {
  const next = { ...tally, last: [...tally.last] };
  for (let i = 0; i < times; i++) {
    const x = Math.random() < p ? 1 : 0;
    next.n++;
    next.ones += x;
    next.last.push(x);
  }
  next.last = next.last.slice(-KEEP);
  return next;
};
const fresh = (p: number) => play({ n: 0, ones: 0, last: [] }, p, 10);

export default function Bernoulli({ labels, locale }: VizProps) {
  const [p, setP] = useState(0.3);
  const [tally, setTally] = useState(() => fresh(0.3));
  const f = formatter(locale);
  const scale = makeScale({ x: [-0.6, 1.6], y: [0, 1.1], height: 200 });
  const strip = makeScale({ x: [0, 1], y: [0, 1], height: 44 });
  const width = (scale.px(1) - scale.px(0)) * 0.34;
  const freq = tally.n ? [1 - tally.ones / tally.n, tally.ones / tally.n] : [0, 0];
  const theory = [1 - p, p];

  return (
    <div className="stats">
      <Plot scale={scale} label={labels.plot}>
        <XAxis scale={scale} ticks={[0, 1]} />
        <Bars scale={scale} xs={[0, 1]} ys={freq} width={width} className="hist" />
        <Bars scale={scale} xs={[0, 1]} ys={theory} width={width} className="theory" />
        {[0, 1].map((k) => (
          <text key={k} className="note" x={scale.px(k)} y={scale.py(theory[k]) - 6} textAnchor="middle">
            {f.pct(theory[k], 0)}
          </text>
        ))}
      </Plot>
      <Plot scale={strip} label={labels.strip}>
        {tally.last.map((x, i) => (
          <rect key={i} x={scale.left + i * 14} y={8} width={11} height={26} rx={2} fill={x ? 'var(--text)' : 'var(--bg)'} stroke="var(--text)" />
        ))}
      </Plot>
      <Row>
        <button type="button" onClick={() => setTally((t) => play(t, p, 1))}>{labels.one}</button>
        <button type="button" onClick={() => setTally((t) => play(t, p, 10))}>×10</button>
        <button type="button" onClick={() => setTally((t) => play(t, p, 100))}>×100</button>
      </Row>
      <div className="ctls">
        <Slider
          label={labels.p}
          value={p}
          min={0.02}
          max={0.98}
          step={0.01}
          onChange={(v) => {
            setP(v);
            setTally(fresh(v));
          }}
          format={(v) => f.num(v, 2)}
        />
      </div>
      <Readout
        rows={[
          [labels.trials, f.num(tally.n, 0)],
          [labels.share, tally.n ? f.pct(tally.ones / tally.n, 1) : '—'],
          [labels.mean, f.num(p, 2)],
          [labels.variance, f.num(p * (1 - p), 3)],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
