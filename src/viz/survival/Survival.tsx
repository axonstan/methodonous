'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { formatter } from '../stats/format';
import { grid, linePath, makeScale, ticks } from '../stats/plot';
import { randExp } from '../stats/sample';
import { Hint, Plot, Readout, Row, Segmented, Slider, XAxis, YAxis } from '../stats/ui';

const TMAX = 20;
const USERS = 200;
type Mode = 'one' | 'mix';

const survival = (mode: Mode, rate: number, t: number) =>
  mode === 'one' ? Math.exp(-rate * t) : 0.5 * Math.exp(-0.9 * t) + 0.5 * Math.exp(-0.06 * t);

const lifetimes = (mode: Mode, rate: number) =>
  Array.from({ length: USERS }, () => randExp(Math.random, mode === 'one' ? rate : Math.random() < 0.5 ? 0.9 : 0.06)).sort((p, q) => p - q);

/** The share of the sample that lasted longer than t; the sample is sorted. */
function empirical(sample: readonly number[], t: number) {
  let lo = 0;
  let hi = sample.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sample[mid] <= t) lo = mid + 1;
    else hi = mid;
  }
  return (sample.length - lo) / sample.length;
}

function medianLife(mode: Mode, rate: number) {
  let lo = 0;
  let hi = 400;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (survival(mode, rate, mid) > 0.5) lo = mid;
    else hi = mid;
  }
  return lo;
}

export default function Survival({ labels, locale }: VizProps) {
  const [mode, setMode] = useState<Mode>('one');
  const [rate, setRate] = useState(0.25);
  const [t, setT] = useState(5);
  const [sample, setSample] = useState(() => lifetimes('one', 0.25));
  const f = formatter(locale);
  const scale = makeScale({ x: [0, TMAX], y: [0, 1.04] });
  const g = grid(0, TMAX, 200);
  const S = (x: number) => survival(mode, rate, x);

  return (
    <div className="stats">
      <Segmented
        label={labels.mode}
        value={mode}
        onChange={(next) => {
          setMode(next);
          setSample(lifetimes(next, rate));
        }}
        options={[['one', labels.one], ['mix', labels.mix]]}
      />
      <Plot scale={scale} label={labels.plot}>
        <XAxis scale={scale} ticks={ticks(0, TMAX, 5)} title={labels.time} />
        <YAxis scale={scale} ticks={[0, 0.25, 0.5, 0.75, 1]} format={(v) => f.num(v, 2)} />
        <path className="curve dash" d={linePath(g, (x) => 1 - S(x), scale)} />
        <path className="path" style={{ strokeWidth: 1.6 }} d={linePath(g, (x) => empirical(sample, x), scale)} />
        <path className="curve" d={linePath(g, S, scale)} />
        <line className="line dash" x1={scale.px(t)} x2={scale.px(t)} y1={scale.py(S(t))} y2={scale.bottom} />
        <circle className="dotp" cx={scale.px(t)} cy={scale.py(S(t))} r={4.5} />
      </Plot>
      <div className="ctls">
        <Slider label={labels.moment} value={t} min={0} max={TMAX} step={0.1} onChange={setT} format={(v) => f.num(v, 1)} />
        {mode === 'one' && (
          <Slider
            label={labels.rate}
            value={rate}
            min={0.05}
            max={0.5}
            step={0.01}
            onChange={(v) => {
              setRate(v);
              setSample(lifetimes('one', v));
            }}
            format={(v) => f.num(v, 2)}
          />
        )}
      </div>
      <Row>
        <button type="button" onClick={() => setSample(lifetimes(mode, rate))}>{labels.resample}</button>
      </Row>
      <Readout
        rows={[
          [labels.still, f.pct(S(t), 1)],
          [labels.gone, f.pct(1 - S(t), 1)],
          [labels.sampleStill, f.pct(empirical(sample, t), 1)],
          [labels.median, `${f.num(medianLife(mode, rate), 2)} ${labels.days}`],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
