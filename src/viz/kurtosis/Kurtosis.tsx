'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { normCdf, normPdf, tPdf, tTwoTail } from '../stats/dist';
import { formatter } from '../stats/format';
import { areaPath, grid, linePath, makeScale, ticks } from '../stats/plot';
import { Hint, Plot, Readout, Segmented, XAxis } from '../stats/ui';

// Every family is scaled to variance 1.
const T5 = Math.sqrt(3 / 5);
const LOGISTIC = Math.sqrt(3) / Math.PI;
const LAPLACE = 1 / Math.SQRT2;

const FAMILIES = {
  unif: { k: -1.2, pdf: (x: number) => (Math.abs(x) <= Math.sqrt(3) ? 1 / (2 * Math.sqrt(3)) : 0), tail: 0 },
  norm: { k: 0, pdf: (x: number) => normPdf(x), tail: 2 * (1 - normCdf(3)) },
  logi: {
    k: 1.2,
    pdf: (x: number) => Math.exp(-x / LOGISTIC) / (LOGISTIC * (1 + Math.exp(-x / LOGISTIC)) ** 2),
    tail: 2 / (1 + Math.exp(3 / LOGISTIC)),
  },
  lapl: { k: 3, pdf: (x: number) => Math.exp(-Math.abs(x) / LAPLACE) / (2 * LAPLACE), tail: Math.exp(-3 / LAPLACE) },
  t5: { k: 6, pdf: (x: number) => tPdf(x / T5, 5) / T5, tail: tTwoTail(3 / T5, 5) },
} as const;
type Key = keyof typeof FAMILIES;

export default function Kurtosis({ labels, locale }: VizProps) {
  const [key, setKey] = useState<Key>('lapl');
  const f = formatter(locale);
  const family = FAMILIES[key];
  const scale = makeScale({ x: [-5, 5], y: [0, 0.78] });
  const tail = (a: number, b: number) => <path className="area3" d={areaPath(a, b, family.pdf, scale, 120)} />;

  return (
    <div className="stats">
      <Segmented
        label={labels.family}
        value={key}
        onChange={setKey}
        options={(Object.keys(FAMILIES) as Key[]).map((k) => [k, labels[k]] as const)}
      />
      <Plot scale={scale} label={labels.plot}>
        <XAxis scale={scale} ticks={ticks(-5, 5, 1)} />
        {tail(3, 5)}
        {tail(-5, -3)}
        <path className="curve dash" d={linePath(grid(-5, 5, 400), (x) => normPdf(x), scale)} />
        <path className="curve" d={linePath(grid(-5, 5, 400), family.pdf, scale)} />
        {[-3, 3].map((x) => (
          <line key={x} className="line dash" x1={scale.px(x)} x2={scale.px(x)} y1={scale.top} y2={scale.bottom} />
        ))}
        <text className="lab" x={scale.px(3) + 4} y={scale.top + 10}>3σ</text>
      </Plot>
      <Readout
        rows={[
          [labels.excess, f.num(family.k, 1)],
          [labels.variance, f.num(1, 2)],
          [labels.tail, f.pct(family.tail, 2)],
          [labels.tailNormal, f.pct(FAMILIES.norm.tail, 2)],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
