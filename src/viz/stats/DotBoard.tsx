'use client';

import { type PointerEvent, type ReactNode, useRef } from 'react';
import { centralMoment, excessKurtosis, mean, median, rawMoment, skewness, variance } from './moments';
import { makeScale, type Scale, ticks } from './plot';
import { Plot, XAxis } from './ui';

export const XMAX = 20;
const STEP = 0.25;

/** Starting layouts of the twelve points. */
export const PRESETS = {
  sym: [4, 5.5, 6.5, 7.5, 8.5, 9.5, 10.5, 11.5, 12.5, 13.5, 14.5, 16],
  tail: [2, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 9, 13, 17],
  out: [8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 19.5],
} as const;

export const boardScale = () =>
  makeScale({ x: [0, XMAX], y: [0, 1], height: 170, margin: { left: 40, right: 14, top: 14, bottom: 40 } });

export function dotStats(xs: readonly number[]) {
  const mu = mean(xs);
  const v = variance(xs, 0);
  return {
    mean: mu,
    median: median(xs),
    variance: v,
    sd: Math.sqrt(v),
    raw2: rawMoment(xs, 2),
    raw3: rawMoment(xs, 3),
    raw4: rawMoment(xs, 4),
    central3: centralMoment(xs, 3),
    central4: centralMoment(xs, 4),
    skew: skewness(xs),
    kurt: excessKurtosis(xs),
    min: Math.min(...xs),
    max: Math.max(...xs),
  };
}
export type DotStats = ReturnType<typeof dotStats>;

const clamp = (v: number) => Math.min(XMAX, Math.max(0, v));

/** Twelve points on a number line. They can be dragged with a mouse or a finger and moved by arrow keys. */
export function DotBoard({
  xs,
  onChange,
  label,
  caption,
  children,
}: {
  xs: readonly number[];
  onChange: (xs: number[]) => void;
  label: (index: number) => string;
  caption: string;
  /** Marks drawn behind the points (the mean, a band…). */
  children?: ReactNode;
}) {
  const scale = boardScale();
  const svg = useRef<SVGSVGElement>(null);
  const move = (i: number, value: number) => onChange(xs.map((x, j) => (j === i ? clamp(value) : x)));
  const drag = (i: number) => (e: PointerEvent<SVGCircleElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !svg.current) return;
    const box = svg.current.getBoundingClientRect();
    move(i, scale.ix(((e.clientX - box.left) / box.width) * scale.width));
  };

  return (
    <Plot scale={scale} label={caption} svgRef={svg} interactive>
        {children}
        <XAxis scale={scale} ticks={ticks(0, XMAX, 2)} />
        {xs.map((x, i) => (
          <circle
            key={i}
            className="dot"
            r={8}
            cx={scale.px(x)}
            cy={scale.bottom - 18 - (i % 4) * 17}
            tabIndex={0}
            role="slider"
            aria-label={label(i)}
            aria-valuemin={0}
            aria-valuemax={XMAX}
            aria-valuenow={Number(x.toFixed(2))}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              e.currentTarget.focus();
            }}
            onPointerMove={drag(i)}
            onKeyDown={(e) => {
              const dx = e.key === 'ArrowRight' ? STEP : e.key === 'ArrowLeft' ? -STEP : 0;
              if (!dx) return;
              e.preventDefault();
              move(i, x + dx);
            }}
          />
        ))}
    </Plot>
  );
}

// Marks that pages put behind the points.
export const MeanMark = ({ scale, mean: m }: { scale: Scale; mean: number }) => (
  <polygon points={`${scale.px(m) - 9},${scale.bottom + 16} ${scale.px(m) + 9},${scale.bottom + 16} ${scale.px(m)},${scale.bottom + 2}`} fill="var(--text)" />
);

export const BandMark = ({ scale, st, label }: { scale: Scale; st: DotStats; label: string }) => (
  <g>
    <rect className="band" x={scale.px(st.mean - st.sd)} y={14} width={scale.px(st.mean + st.sd) - scale.px(st.mean - st.sd)} height={scale.bottom - 14} />
    <text className="note" x={scale.px(st.mean)} y={10} textAnchor="middle">{label}</text>
  </g>
);

export const MedianMark = ({ scale, median: m, label }: { scale: Scale; median: number; label: string }) => (
  <g>
    <line className="line dash" x1={scale.px(m)} x2={scale.px(m)} y1={26} y2={scale.bottom} />
    <text className="lab" x={scale.px(m) + 4} y={38}>{label}</text>
  </g>
);

/** Buttons that put the points into one of the three starting layouts. */
export function PresetRow({
  labels,
  onPick,
  children,
}: {
  labels: { title: string; sym: string; tail: string; out: string };
  onPick: (xs: number[]) => void;
  children?: ReactNode;
}) {
  return (
    <div className="row">
      <span>{labels.title}</span>
      {(['sym', 'tail', 'out'] as const).map((key) => (
        <button key={key} type="button" onClick={() => onPick([...PRESETS[key]])}>
          {labels[key]}
        </button>
      ))}
      {children}
    </div>
  );
}
