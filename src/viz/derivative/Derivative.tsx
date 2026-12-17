'use client';

import { useId, useState } from 'react';
import type { VizProps } from '../types';
import { f, MAX_H, MIN_H, secantSlope, tangentSlope, X_RANGE } from './math';

const WIDTH = 360;
const HEIGHT = 240;
const X = [-5, 6.5];
const Y = [-1.8, 4.8];

const px = (x: number) => ((x - X[0]) / (X[1] - X[0])) * WIDTH;
const py = (y: number) => HEIGHT - ((y - Y[0]) / (Y[1] - Y[0])) * HEIGHT;

const CURVE = Array.from({ length: 231 }, (_, i) => X[0] + (i * (X[1] - X[0])) / 230)
  .map((x, i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(f(x)).toFixed(1)}`)
  .join(' ');

/** A straight line through (x, f(x)) with this slope, across the whole picture. */
function Line({ x, slope, className }: { x: number; slope: number; className: string }) {
  const y = (at: number) => py(f(x) + slope * (at - x));
  return <line className={className} x1={0} y1={y(X[0])} x2={WIDTH} y2={y(X[1])} />;
}

export default function Derivative({ labels, locale }: VizProps) {
  const [x, setX] = useState(1);
  const [h, setH] = useState(1.5);
  const id = useId();
  const number = (value: number) =>
    new Intl.NumberFormat(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(value);

  return (
    <div className="viz-derivative">
      {/* Graphs are not mirrored: the x axis grows to the right in every language. */}
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} direction="ltr" role="img" aria-label={labels.graph}>
        <clipPath id={`${id}clip`}>
          <rect width={WIDTH} height={HEIGHT} />
        </clipPath>
        <g clipPath={`url(#${id}clip)`}>
          <line className="axis" x1={0} y1={py(0)} x2={WIDTH} y2={py(0)} />
          <line className="axis" x1={px(0)} y1={0} x2={px(0)} y2={HEIGHT} />
          <text x={WIDTH - 12} y={py(0) - 6}>x</text>
          <path className="curve" d={CURVE} />
          <Line x={x} slope={tangentSlope(x)} className="tangent" />
          <Line x={x} slope={secantSlope(x, h)} className="secant" />
          <circle className="point" cx={px(x)} cy={py(f(x))} r={5} />
          <circle className="second" cx={px(x + h)} cy={py(f(x + h))} r={4} />
        </g>
      </svg>
      <p>y = sin x + x²/10</p>
      <label>
        {labels.point}: <bdi dir="ltr">x = {number(x)}</bdi>
        <input type="range" dir="ltr" min={X_RANGE[0]} max={X_RANGE[1]} step={0.1} value={x} onChange={(event) => setX(Number(event.target.value))} />
      </label>
      <label>
        {labels.step}: <bdi dir="ltr">h = {number(h)}</bdi>
        <input type="range" dir="ltr" min={MIN_H} max={MAX_H} step={0.001} value={h} onChange={(event) => setH(Number(event.target.value))} />
      </label>
      <dl aria-live="polite">
        <dt className="secant">{labels.secant}</dt>
        <dd data-slope="secant">
          <bdi dir="ltr">{number(secantSlope(x, h))}</bdi>
        </dd>
        <dt className="tangent">{labels.tangent}</dt>
        <dd data-slope="tangent">
          <bdi dir="ltr">{number(tangentSlope(x))}</bdi>
        </dd>
      </dl>
    </div>
  );
}
