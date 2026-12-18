'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { formatter } from '../stats/format';
import { areaPath, grid, linePath, makeScale, ticks } from '../stats/plot';
import { mean } from '../stats/moments';
import { randExp } from '../stats/sample';
import { Hint, Plot, Readout, Row, Slider, XAxis } from '../stats/ui';

const WINDOW = 10;
const SHOWN = 8;
const FLOW_MARGIN = { left: 40, right: 14, top: 10, bottom: 28 };

function flowOf(rate: number) {
  const events: number[] = [];
  let x = randExp(Math.random, rate);
  while (x < WINDOW) {
    events.push(x);
    x += randExp(Math.random, rate);
  }
  return events;
}

export default function Exponential({ labels, locale }: VizProps) {
  const [rate, setRate] = useState(1);
  const [s, setS] = useState(1);
  const [t, setT] = useState(1);
  const [events, setEvents] = useState(() => flowOf(1));
  const f = formatter(locale);

  const flow = makeScale({ x: [0, WINDOW], y: [0, 1], height: 90, margin: FLOW_MARGIN });
  const pdf = (x: number) => rate * Math.exp(-rate * x);
  const scale = makeScale({ x: [0, SHOWN], y: [0, rate * 1.15] });
  const end = Math.min(SHOWN, s + t);
  const gaps = events.map((x, i) => x - (events[i - 1] ?? 0));

  return (
    <div className="stats">
      <Plot scale={flow} label={labels.flow}>
        <line className="axis" x1={flow.left} x2={flow.right} y1={60} y2={60} />
        {ticks(0, WINDOW, 1).map((v) => (
          <text key={v} className="lab" x={flow.px(v)} y={78} textAnchor="middle">{v}</text>
        ))}
        {events.map((x) => (
          <line key={x} className="line" x1={flow.px(x)} x2={flow.px(x)} y1={20} y2={60} />
        ))}
        <text className="lab" x={flow.left} y={12}>{labels.events}</text>
      </Plot>
      <Row>
        <button type="button" onClick={() => setEvents(flowOf(rate))}>{labels.newFlow}</button>
      </Row>
      <Plot scale={scale} label={labels.plot}>
        <XAxis scale={scale} ticks={ticks(0, SHOWN, 1)} />
        <path className="area3" d={areaPath(end, SHOWN, pdf, scale)} />
        <path className="curve" d={linePath(grid(0, SHOWN, 300), pdf, scale)} />
        <line className="line dash" x1={scale.px(s)} x2={scale.px(s)} y1={scale.top} y2={scale.bottom} />
        <text className="lab" x={scale.px(s) + 4} y={scale.top + 8}>s</text>
        <line className="line dash" x1={scale.px(end)} x2={scale.px(end)} y1={scale.top} y2={scale.bottom} />
        <text className="lab" x={scale.px(end) + 4} y={scale.top + 8}>s + t</text>
      </Plot>
      <div className="ctls">
        <Slider
          label={labels.rate}
          value={rate}
          min={0.3}
          max={3}
          step={0.1}
          onChange={(v) => {
            setRate(v);
            setEvents(flowOf(v));
          }}
          format={(v) => f.num(v, 1)}
        />
        <Slider label={labels.waited} value={s} min={0} max={4} step={0.1} onChange={setS} format={(v) => f.num(v, 1)} />
        <Slider label={labels.more} value={t} min={0} max={4} step={0.1} onChange={setT} format={(v) => f.num(v, 1)} />
      </div>
      <Readout
        rows={[
          [labels.count, f.num(events.length, 0)],
          [labels.meanGap, gaps.length ? f.num(mean(gaps), 2) : '—'],
          [labels.expected, f.num(1 / rate, 2)],
          [labels.plain, f.pct(Math.exp(-rate * t), 2)],
          [labels.conditional, f.pct(Math.exp(-rate * (s + t)) / Math.exp(-rate * s), 2)],
          [labels.joint, f.pct(Math.exp(-rate * (s + t)), 2)],
        ]}
      />
      <Hint>{labels.hint}</Hint>
    </div>
  );
}
