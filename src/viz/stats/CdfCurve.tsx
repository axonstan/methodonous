import { grid, linePath, type Scale } from './plot';
import type { Shape } from './distributions';

/** The distribution function: a smooth curve for a continuous variable, steps with open and closed circles for a discrete one. */
export function CdfCurve({ shape, scale }: { shape: Shape; scale: Scale }) {
  if (shape.kind === 'continuous') return <path className="curve" d={linePath(grid(shape.x[0], shape.x[1], 300), shape.cdf, scale)} />;
  const values = shape.values ?? [];
  const edges = [shape.x[0], ...values, shape.x[1]];
  return (
    <g>
      {edges.slice(0, -1).map((edge, i) => (
        <line
          key={edge}
          className="line"
          style={{ strokeWidth: 2 }}
          x1={scale.px(edge)}
          x2={scale.px(edges[i + 1])}
          y1={scale.py(shape.cdf(edge))}
          y2={scale.py(shape.cdf(edge))}
        />
      ))}
      {values.map((k) => (
        <g key={k}>
          <circle className="dotp" cx={scale.px(k)} cy={scale.py(shape.cdf(k))} r={4} />
          <circle className="open" cx={scale.px(k)} cy={scale.py(shape.cdf(k - 1))} r={4} />
        </g>
      ))}
    </g>
  );
}
