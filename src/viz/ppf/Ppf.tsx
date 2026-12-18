'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { CdfCurve } from '../stats/CdfCurve';
import { SHAPES } from '../stats/distributions';
import { formatter } from '../stats/format';
import { makeScale, ticks } from '../stats/plot';
import { Hint, Plot, Readout, Row, Segmented, Slider, XAxis, YAxis } from '../stats/ui';

type Key = 'norm' | 'exp' | 'die';
const PRESETS = [0.5, 0.25, 0.75, 0.025, 0.975] as const;

export default function Ppf({ labels, locale }: VizProps) {
  const [key, setKey] = useState<Key>('norm');
  const [p, setP] = useState(0.975);
  const shape = SHAPES[key];
  const f = formatter(locale);
  const scale = makeScale({ x: [shape.x[0], shape.x[1]], y: [0, 1.04] });
  const q = shape.ppf(p);

  return (
    <div className="stats">
      <Segmented label={labels.source} value={key} onChange={setKey} options={[['norm', labels.norm], ['exp', labels.exp], ['die', labels.die]]} />
      <Plot scale={scale} label={labels.plot}>
        <XAxis scale={scale} ticks={ticks(shape.x[0], shape.x[1], shape.tick)} format={(v) => f.num(v, shape.digits)} />
        <YAxis scale={scale} ticks={[0, 0.25, 0.5, 0.75, 1]} format={(v) => f.num(v, 2)} />
        <CdfCurve shape={shape} scale={scale} />
        <line className="line" x1={scale.left} x2={scale.px(q)} y1={scale.py(p)} y2={scale.py(p)} />
        <line className="line" x1={scale.px(q)} x2={scale.px(q)} y1={scale.py(p)} y2={scale.bottom} />
        <circle className="dotp" cx={scale.px(q)} cy={scale.py(p)} r={4.5} />
        <text className="note" x={scale.px(q) + 6} y={scale.bottom - 8}>{`x = ${f.num(q, 3)}`}</text>
      </Plot>
      <div className="ctls">
        <Slider label={labels.probability} value={p} min={0.01} max={0.99} step={0.005} onChange={setP} format={(v) => f.num(v, 3)} />
      </div>
      <Row>
        <span>p =</span>
        {PRESETS.map((v) => (
          <button key={v} type="button" onClick={() => setP(v)}>
            {f.num(v, v === 0.025 || v === 0.975 ? 3 : 2)}
            {v === 0.5 ? `: ${labels.median}` : ''}
          </button>
        ))}
      </Row>
      <Readout rows={[['p', f.num(p, 3)], [labels.quantile, f.num(q, 3)], [labels.check, f.num(shape.cdf(q), 3)]]} />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
