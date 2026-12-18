'use client';

import { useId, useState } from 'react';
import type { VizProps } from '../types';
import { formatter } from '../stats/format';
import { grid, makeScale, ticks } from '../stats/plot';
import { randExp, randInt } from '../stats/sample';
import { Hint, Plot, Readout, Row, Segmented, XAxis, YAxis } from '../stats/ui';

const PATHS = 6;
const MAX_N = 10000;

const SOURCES = {
  die: { mu: 3.5, sd: Math.sqrt(35 / 12), y: [1, 6] as const, step: 1, draw: () => randInt(Math.random, 1, 6) },
  coin: { mu: 0.3, sd: Math.sqrt(0.21), y: [0, 1] as const, step: 0.25, draw: () => Number(Math.random() < 0.3) },
  exp: { mu: 1, sd: 1, y: [0, 3] as const, step: 0.5, draw: () => randExp(Math.random, 1) },
};
type Key = keyof typeof SOURCES;

interface Run {
  n: number;
  sums: number[];
  /** hist[j][i] is the mean of path j over its first i + 1 observations. */
  hist: number[][];
}

const empty = (): Run => ({ n: 0, sums: Array(PATHS).fill(0), hist: Array.from({ length: PATHS }, () => []) });

function extend(run: Run, key: Key, count: number): Run {
  const next: Run = { n: run.n, sums: [...run.sums], hist: run.hist.map((h) => [...h]) };
  for (let i = 0; i < count && next.n < MAX_N; i++) {
    next.n++;
    for (let j = 0; j < PATHS; j++) {
      next.sums[j] += SOURCES[key].draw();
      next.hist[j].push(next.sums[j] / next.n);
    }
  }
  return next;
}

export default function Lln({ labels, locale }: VizProps) {
  const [key, setKey] = useState<Key>('die');
  const [run, setRun] = useState(() => extend(empty(), 'die', 10));
  const clip = useId();
  const f = formatter(locale);
  const s = SOURCES[key];
  const scale = makeScale({ x: [0, 4.2], y: [s.y[0], s.y[1]] });
  const corridor = (sign: number) =>
    grid(0, 4, 160)
      .map((e, i) => `${i ? 'L' : 'M'}${scale.px(e).toFixed(1)} ${scale.py(s.mu + (sign * 2 * s.sd) / Math.sqrt(10 ** e)).toFixed(1)}`)
      .join('');
  const last = run.hist.map((h) => h.at(-1)).filter((v): v is number => v !== undefined);
  const more = (count: number) => setRun((r) => extend(r, key, count));
  const choose = (next: Key) => {
    setKey(next);
    setRun(extend(empty(), next, 10));
  };

  return (
    <div className="stats">
      <Segmented label={labels.source} value={key} onChange={choose} options={[['die', labels.die], ['coin', labels.coin], ['exp', labels.exp]]} />
      <Plot scale={scale} label={labels.plot}>
        <clipPath id={clip}>
          <rect x={scale.left} y={scale.top} width={scale.right - scale.left} height={scale.bottom - scale.top} />
        </clipPath>
        <XAxis scale={scale} ticks={[0, 1, 2, 3, 4]} format={(e) => f.num(10 ** e, 0)} title={labels.axis} />
        <YAxis scale={scale} ticks={ticks(s.y[0], s.y[1], s.step)} format={(v) => f.num(v, key === 'die' ? 0 : 2)} />
        <g clipPath={`url(#${clip})`}>
          <path className="curve dash" d={corridor(1)} />
          <path className="curve dash" d={corridor(-1)} />
          {run.hist.map((h, j) => (
            <path key={j} className="path" d={h.map((m, i) => `${i ? 'L' : 'M'}${scale.px(Math.log10(i + 1)).toFixed(1)} ${scale.py(m).toFixed(1)}`).join('')} />
          ))}
        </g>
        <line className="line" x1={scale.left} x2={scale.right} y1={scale.py(s.mu)} y2={scale.py(s.mu)} />
        <text className="note" x={scale.right - 4} y={scale.py(s.mu) - 5} textAnchor="end">{`μ = ${f.num(s.mu, 2)}`}</text>
      </Plot>
      <Row>
        {[10, 100, 1000].map((k) => (
          <button key={k} type="button" onClick={() => more(k)}>{`+${f.num(k, 0)}`}</button>
        ))}
      </Row>
      <Readout
        rows={[
          ['n', f.num(run.n, 0)],
          [labels.paths, f.num(PATHS, 0)],
          [labels.spread, last.length ? `${f.num(Math.min(...last), 3)} … ${f.num(Math.max(...last), 3)}` : '—'],
          [labels.corridor, run.n ? `±${f.num((2 * s.sd) / Math.sqrt(run.n), 3)}` : '—'],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
