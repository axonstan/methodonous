'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { normCdf, normPdf, tPdf, tPpf, tTwoTail } from '../stats/dist';
import { formatter } from '../stats/format';
import { areaPath, grid, linePath, makeScale, ticks } from '../stats/plot';
import { Hint, Plot, Readout, Slider, XAxis } from '../stats/ui';

export default function Student({ labels, locale }: VizProps) {
  const [df, setDf] = useState(3);
  const f = formatter(locale);
  const scale = makeScale({ x: [-5, 5], y: [0, 0.44] });
  const t = (x: number) => tPdf(x, df);
  const tail = (a: number, b: number) => <path className="area3" d={areaPath(a, b, t, scale, 80)} />;

  return (
    <div className="stats">
      <Plot scale={scale} label={labels.plot}>
        <XAxis scale={scale} ticks={ticks(-5, 5, 1)} />
        {tail(2, 5)}
        {tail(-5, -2)}
        <path className="curve dash" d={linePath(grid(-5, 5, 300), (x) => normPdf(x), scale)} />
        <path className="curve" d={linePath(grid(-5, 5, 300), t, scale)} />
        {[-2, 2].map((x) => (
          <line key={x} className="line dash" x1={scale.px(x)} x2={scale.px(x)} y1={scale.py(t(x))} y2={scale.bottom} />
        ))}
      </Plot>
      <div className="ctls">
        <Slider label={labels.df} value={df} min={1} max={30} step={1} onChange={setDf} format={(v) => f.num(v, 0)} />
      </div>
      <Readout
        rows={[
          [labels.df, f.num(df, 0)],
          [labels.tailT, f.pct(tTwoTail(2, df), 2)],
          [labels.tailZ, f.pct(2 * (1 - normCdf(2)), 2)],
          [labels.factorT, f.num(tPpf(0.975, df), 2)],
          [labels.factorZ, f.num(1.96, 2)],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
