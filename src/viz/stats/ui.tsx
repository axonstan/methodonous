import { type ReactNode, type Ref, useId } from 'react';
import { type Scale } from './plot';

/** A chart. Graphs are not mirrored: the x axis grows to the right in every language. */
export function Plot({
  scale,
  label,
  children,
  className,
  svgRef,
  interactive,
}: {
  scale: Scale;
  label: string;
  children: ReactNode;
  className?: string;
  svgRef?: Ref<SVGSVGElement>;
  /** The chart holds focusable parts, so it is a group: an image may not contain controls. */
  interactive?: boolean;
}) {
  return (
    <div className={className ? `plot ${className}` : 'plot'}>
      <svg ref={svgRef} viewBox={`0 0 ${scale.width} ${scale.height}`} direction="ltr" role={interactive ? 'group' : 'img'} aria-label={label}>
        {children}
      </svg>
    </div>
  );
}

export function XAxis({
  scale,
  ticks,
  format = String,
  title,
}: {
  scale: Scale;
  ticks: readonly number[];
  format?: (value: number) => string;
  title?: string;
}) {
  return (
    <g>
      <line className="axis" x1={scale.left} x2={scale.right} y1={scale.bottom} y2={scale.bottom} />
      {ticks.map((t) => (
        <g key={t}>
          <line className="tick" x1={scale.px(t)} x2={scale.px(t)} y1={scale.bottom} y2={scale.bottom + 4} />
          <text className="lab" x={scale.px(t)} y={scale.bottom + 16} textAnchor="middle">
            {format(t)}
          </text>
        </g>
      ))}
      {title && (
        <text className="lab" x={scale.right} y={scale.bottom + 28} textAnchor="end">
          {title}
        </text>
      )}
    </g>
  );
}

export function YAxis({
  scale,
  ticks,
  format = String,
}: {
  scale: Scale;
  ticks: readonly number[];
  format?: (value: number) => string;
}) {
  return (
    <g>
      <line className="axis" x1={scale.left} x2={scale.left} y1={scale.top} y2={scale.bottom} />
      {ticks.map((t) => (
        <g key={t}>
          <line className="tick" x1={scale.left - 4} x2={scale.left} y1={scale.py(t)} y2={scale.py(t)} />
          <text className="lab" x={scale.left - 7} y={scale.py(t) + 4} textAnchor="end">
            {format(t)}
          </text>
        </g>
      ))}
    </g>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format = String,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
}) {
  return (
    <label className="ctl">
      <span>{label}</span>
      <input type="range" dir="ltr" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output dir="ltr">{format(value)}</output>
    </label>
  );
}

/** One choice out of several, as a row of buttons. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="seg" role="group" aria-labelledby={id}>
      <span id={id} className="seg-label">
        {label}
      </span>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** Live numbers under a chart. */
export function Readout({ rows }: { rows: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="read" aria-live="polite">
      {rows.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd dir="ltr">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export const Row = ({ children }: { children: ReactNode }) => <div className="row">{children}</div>;
export const Hint = ({ children }: { children: ReactNode }) => <p className="hint">{children}</p>;

/** Vertical bars centred on the given x values. */
export function Bars({
  scale,
  xs,
  ys,
  width,
  className,
}: {
  scale: Scale;
  xs: readonly number[];
  ys: readonly number[];
  width: number;
  className: string;
}) {
  return (
    <g>
      {xs.map((x, i) => (
        <rect key={x} className={className} x={scale.px(x) - width / 2} y={scale.py(ys[i])} width={width} height={Math.max(0, scale.py(0) - scale.py(ys[i]))} />
      ))}
    </g>
  );
}
