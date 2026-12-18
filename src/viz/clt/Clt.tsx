'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { normPdf } from '../stats/dist';
import { formatter } from '../stats/format';
import { grid, linePath, makeScale, ticks } from '../stats/plot';
import { histogram, mean, sd as spread } from '../stats/moments';
import { randExp, randn } from '../stats/sample';
import { Bars, Hint, Plot, Readout, Row, Segmented, Slider, XAxis } from '../stats/ui';

const SOURCES = {
  uniform: { mu: 0.5, sd: Math.sqrt(1 / 12), draw: () => Math.random(), pdf: (x: number) => (x >= 0 && x <= 1 ? 1 : 0), x: [-0.2, 1.2] as const, step: 0.2 },
  exp: { mu: 1, sd: 1, draw: () => randExp(Math.random, 1), pdf: (x: number) => (x >= 0 ? Math.exp(-x) : 0), x: [-0.3, 4] as const, step: 1 },
  bi: {
    mu: 1.5,
    sd: Math.sqrt(2.34),
    draw: () => (Math.random() < 0.5 ? 0 : 3) + 0.3 * randn(),
    pdf: (x: number) => 0.5 * normPdf(x, 0, 0.3) + 0.5 * normPdf(x, 3, 0.3),
    x: [-1, 4] as const,
    step: 1,
  },
};
type Key = keyof typeof SOURCES;

const MARGIN = { left: 40, right: 14, top: 40, bottom: 30 };
const START_MEANS = 1000;

/** One sample of n values and its mean. */
function oneSample(key: Key, n: number) {
  const values = Array.from({ length: n }, SOURCES[key].draw);
  return { values, mean: mean(values) };
}

function start(key: Key, n: number) {
  const first = oneSample(key, n);
  const means = Array.from({ length: START_MEANS }, () => oneSample(key, n).mean);
  return { sample: first.values, means: [...means, first.mean] };
}

export default function Clt({ labels, locale }: VizProps) {
  const [key, setKey] = useState<Key>('exp');
  const [n, setN] = useState(5);
  const [state, setState] = useState(() => start('exp', 5));
  const f = formatter(locale);
  const s = SOURCES[key];
  const [x0, x1] = s.x;
  const { sample, means } = state;
  const last = mean(sample);
  const digits = s.step < 1 ? 1 : 0;

  const top = makeScale({ x: [x0, x1], y: [0, Math.max(...grid(x0, x1, 300).map(s.pdf)) * 1.1], height: 180, margin: MARGIN });
  const sigma = s.sd / Math.sqrt(n);
  const h = histogram(means, x0, x1, 48);
  const bottom = makeScale({ x: [x0, x1], y: [0, Math.max(...h.density, normPdf(s.mu, s.mu, sigma)) * 1.05], height: 235, margin: MARGIN });
  const mm = mean(means);
  const ms = spread(means, 0);
  const skew = mean(means.map((v) => (v - mm) ** 3)) / ms ** 3;

  const restart = (nextKey: Key, nextN: number) => setState(start(nextKey, nextN));
  const take = () =>
    setState((old) => {
      const next = oneSample(key, n);
      return { sample: next.values, means: [...old.means, next.mean] };
    });
  const add = (count: number) => setState((old) => ({ ...old, means: [...old.means, ...Array.from({ length: count }, () => oneSample(key, n).mean)] }));

  return (
    <div className="stats">
      <Segmented
        label={labels.source}
        value={key}
        onChange={(next) => {
          setKey(next);
          restart(next, n);
        }}
        options={[['uniform', labels.uniform], ['exp', labels.exp], ['bi', labels.bi]]}
      />
      <Plot scale={top} label={labels.topPlot}>
        <XAxis scale={top} ticks={ticks(x0, x1, s.step)} format={(v) => f.num(v, digits)} />
        <path className="curve" d={linePath(grid(x0, x1, 300), s.pdf, top)} />
        {sample.map((v, i) => (
          <circle key={i} className="dotsm" cx={top.px(Math.min(x1, Math.max(x0, v)))} cy={top.bottom - 8 - (i % 5) * 7} r={3} />
        ))}
        <polygon points={`${top.px(last) - 6},${top.bottom + 2} ${top.px(last) + 6},${top.bottom + 2} ${top.px(last)},${top.bottom - 8}`} fill="var(--text)" stroke="var(--bg)" />
        <text className="note" x={top.left + 6} y={top.top + 6}>{labels.topTitle}</text>
        <text className="lab" x={top.left + 6} y={top.top + 21}>{labels.topNote}</text>
      </Plot>
      <Plot scale={bottom} label={labels.bottomPlot}>
        <XAxis scale={bottom} ticks={ticks(x0, x1, s.step)} format={(v) => f.num(v, digits)} title={labels.axis} />
        <Bars scale={bottom} xs={h.centers} ys={h.density} width={bottom.px(x0 + h.width) - bottom.px(x0) - 1} className="hist" />
        <path className="curve" d={linePath(grid(x0, x1, 300), (x) => normPdf(x, s.mu, sigma), bottom)} />
        <line className="line dash" x1={bottom.px(last)} x2={bottom.px(last)} y1={bottom.top + 6} y2={bottom.bottom} />
        <text className="note" x={bottom.left + 6} y={bottom.top + 6}>{labels.bottomTitle.replace('{n}', String(n)).replace('{count}', f.num(means.length, 0))}</text>
        <text className="lab" x={bottom.left + 6} y={bottom.top + 21}>{labels.bottomNote}</text>
      </Plot>
      <div className="ctls">
        <Slider
          label={labels.n}
          value={n}
          min={1}
          max={60}
          step={1}
          onChange={(v) => {
            setN(v);
            restart(key, v);
          }}
          format={(v) => f.num(v, 0)}
        />
      </div>
      <Row>
        <button type="button" onClick={take}>{labels.take}</button>
        <button type="button" onClick={() => add(100)}>{labels.more}</button>
      </Row>
      <Readout
        rows={[
          [labels.size, f.num(n, 0)],
          [labels.count, f.num(means.length, 0)],
          [labels.sdOne, f.num(s.sd, 3)],
          [labels.sdMeans, f.num(ms, 3)],
          [labels.sdTheory, f.num(sigma, 3)],
          [labels.skew, f.num(skew, 2)],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
