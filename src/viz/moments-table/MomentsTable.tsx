'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { BandMark, boardScale, DotBoard, dotStats, MeanMark, PRESETS, PresetRow } from '../stats/DotBoard';
import { formatter } from '../stats/format';
import { Hint } from '../stats/ui';

export default function MomentsTable({ labels, locale }: VizProps) {
  const [xs, setXs] = useState<number[]>([...PRESETS.tail]);
  const f = formatter(locale);
  const st = dotStats(xs);
  const scale = boardScale();

  return (
    <div className="stats">
      <DotBoard xs={xs} onChange={setXs} label={(i) => `${labels.point} ${i + 1}`} caption={labels.plot}>
        <BandMark scale={scale} st={st} label={labels.band} />
        <MeanMark scale={scale} mean={st.mean} />
      </DotBoard>
      <PresetRow labels={{ title: labels.presetsTitle, sym: labels.sym, tail: labels.tail, out: labels.out }} onPick={setXs} />
      <div className="scroll-x">
        <table>
          <thead>
            <tr>
              <th>{labels.order}</th>
              <th>{labels.raw}</th>
              <th>{labels.central}</th>
              <th>{labels.standard}</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>1</td><td>{f.num(st.mean)}</td><td>0</td><td>0</td></tr>
            <tr><td>2</td><td>{f.num(st.raw2)}</td><td>{f.num(st.variance)}</td><td>1</td></tr>
            <tr><td>3</td><td>{f.num(st.raw3, 0)}</td><td>{f.num(st.central3)}</td><td>{f.num(st.skew)}</td></tr>
            <tr><td>4</td><td>{f.num(st.raw4, 0)}</td><td>{f.num(st.central4, 0)}</td><td>{f.num(st.central4 / st.variance ** 2)}</td></tr>
          </tbody>
        </table>
      </div>
      <Hint>
        {labels.check} {f.num(st.raw2)} − {f.num(st.mean ** 2)} = {f.num(st.raw2 - st.mean ** 2)}
      </Hint>
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
