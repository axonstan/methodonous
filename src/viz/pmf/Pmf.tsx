'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { formatter } from '../stats/format';
import { makeScale, ticks } from '../stats/plot';
import { randCategorical } from '../stats/sample';
import { Hint, Plot, Readout, Row, Segmented, XAxis, YAxis } from '../stats/ui';

const SOURCES = {
  die: { values: [1, 2, 3, 4, 5, 6], probs: [1, 1, 1, 1, 1, 1].map((x) => x / 6) },
  two: { values: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], probs: [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1].map((x) => x / 36) },
  coins: { values: [0, 1, 2, 3], probs: [1, 3, 3, 1].map((x) => x / 8) },
} as const;
type Key = keyof typeof SOURCES;

const roll = (key: Key, counts: readonly number[], times: number) => {
  const next = [...counts];
  for (let i = 0; i < times; i++) next[randCategorical(Math.random, SOURCES[key].probs)]++;
  return next;
};
const fresh = (key: Key) => roll(key, SOURCES[key].values.map(() => 0), 20);

export default function Pmf({ labels, locale }: VizProps) {
  const [key, setKey] = useState<Key>('die');
  const [counts, setCounts] = useState(() => fresh('die'));
  const { values, probs } = SOURCES[key];
  const n = counts.reduce((a, b) => a + b, 0);
  const freq = counts.map((c) => (n ? c / n : 0));
  const top = Math.max(...probs, ...freq) * 1.18;
  const scale = makeScale({ x: [values[0] - 0.8, values.at(-1)! + 0.8], y: [0, top] });
  const width = (scale.px(1) - scale.px(0)) * 0.72;
  const f = formatter(locale);
  const mid = Math.floor(values.length / 2);
  const bar = (value: number, share: number, className: string) => (
    <rect
      key={`${className}${value}`}
      className={className}
      x={scale.px(value) - width / 2}
      y={scale.py(share)}
      width={width}
      height={Math.max(0, scale.py(0) - scale.py(share))}
    />
  );
  const more = (times: number) => setCounts((old) => roll(key, old, times));

  return (
    <div className="stats">
      <Segmented
        label={labels.source}
        value={key}
        onChange={(next) => {
          setKey(next);
          setCounts(fresh(next));
        }}
        options={[['die', labels.die], ['two', labels.two], ['coins', labels.coins]]}
      />
      <Plot scale={scale} label={labels.plot}>
        <XAxis scale={scale} ticks={values} />
        <YAxis scale={scale} ticks={ticks(0, top, top > 0.4 ? 0.1 : 0.05)} format={(v) => f.pct(v, 0)} />
        {values.map((v, i) => bar(v, freq[i], 'hist'))}
        {values.map((v, i) => bar(v, probs[i], 'theory'))}
      </Plot>
      <Row>
        <button type="button" onClick={() => more(1)}>{labels.one}</button>
        <button type="button" onClick={() => more(10)}>×10</button>
        <button type="button" onClick={() => more(100)}>×100</button>
        <button type="button" onClick={() => more(1000)}>×1000</button>
      </Row>
      <Readout
        rows={[
          [labels.trials, f.num(n, 0)],
          [labels.sum, f.num(probs.reduce((a, b) => a + b, 0), 3)],
          [labels.pmfAt.replace('{x}', String(values[mid])), f.pct(probs[mid], 1)],
          [labels.shareAt.replace('{x}', String(values[mid])), n ? f.pct(freq[mid], 1) : '—'],
          [labels.gap, n ? f.pct(Math.max(...probs.map((p, i) => Math.abs(p - freq[i]))), 1) : '—'],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
