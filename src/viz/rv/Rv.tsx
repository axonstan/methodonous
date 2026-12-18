'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { formatter } from '../stats/format';
import { makeScale, ticks } from '../stats/plot';
import { randExp, randInt, randn } from '../stats/sample';
import { Hint, Plot, Readout, Row, Segmented, XAxis } from '../stats/ui';

const HEIGHT = 170;
const LIMIT = 400;

const SOURCES = {
  die: { x: [0.3, 6.7], ticks: [1, 2, 3, 4, 5, 6], continuous: false, draw: () => randInt(Math.random, 1, 6) },
  two: {
    x: [1.3, 12.7],
    ticks: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    continuous: false,
    draw: () => randInt(Math.random, 1, 6) + randInt(Math.random, 1, 6),
  },
  wait: { x: [0, 12], ticks: ticks(0, 12, 2), continuous: true, draw: () => randExp(Math.random, 1 / 3) },
  height: { x: [140, 200], ticks: ticks(140, 200, 10), continuous: true, draw: () => 170 + 8 * randn() },
} as const;
type Key = keyof typeof SOURCES;

/** A value and a random height, so that the dots of a continuous variable do not hide each other. */
interface Draw {
  value: number;
  jitter: number;
}

const draws = (key: Key, count: number): Draw[] =>
  Array.from({ length: count }, () => ({ value: SOURCES[key].draw(), jitter: Math.random() }));

export default function Rv({ labels, locale }: VizProps) {
  const [key, setKey] = useState<Key>('die');
  const [values, setValues] = useState<Draw[]>(() => draws('die', 10));
  const source = SOURCES[key];
  const scale = makeScale({ x: [source.x[0], source.x[1]], y: [0, 1], height: HEIGHT });
  const base = scale.bottom;

  const counts = new Map<number, number>();
  for (const { value } of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  const most = Math.max(1, ...counts.values());
  const step = Math.min(10, 110 / most);
  const radius = Math.min(4.5, step * 0.45);
  const seen = new Map<number, number>();

  const add = (count: number) => setValues((old) => [...old, ...draws(key, Math.min(count, LIMIT - old.length))]);
  const choose = (next: Key) => {
    setKey(next);
    setValues(draws(next, 10));
  };
  const f = formatter(locale);

  return (
    <div className="stats">
      <Segmented label={labels.source} value={key} onChange={choose} options={(['die', 'two', 'wait', 'height'] as const).map((k) => [k, labels[k]] as const)} />
      <Plot scale={scale} label={labels.plot}>
        <XAxis scale={scale} ticks={source.ticks} />
        {values.map(({ value, jitter }, i) => {
          if (source.continuous) return <circle key={i} className="dotsm" cx={scale.px(value)} cy={base - 12 - jitter * 90} r={3.5} />;
          const level = (seen.get(value) ?? 0) + 1;
          seen.set(value, level);
          return <circle key={i} className="dotsm" cx={scale.px(value)} cy={base - 6 - (level - 1) * step} r={radius} />;
        })}
      </Plot>
      <Row>
        <button type="button" onClick={() => add(1)}>{labels.one}</button>
        <button type="button" onClick={() => add(10)}>+10</button>
        <button type="button" onClick={() => add(50)}>+50</button>
      </Row>
      <Readout
        rows={[
          [labels.drawn, f.num(values.length, 0)],
          [labels.distinct, f.num(counts.size, 0)],
          [labels.most, values.length ? f.num(most, 0) : '—'],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
