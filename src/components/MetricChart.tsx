import { buildBarRects, buildLinePoints } from "../lib/vioraUtils";

interface BarChartProps {
  series: number[];
  label: string;
}

export function MetricBarChart({ series, label }: BarChartProps) {
  const rects = buildBarRects(series);
  return (
    <svg
      className="h-9 w-full"
      viewBox="0 0 110 34"
      role="img"
      aria-label={`${label} trend chart`}
    >
      <g fill="currentColor">
        {rects.map((r, idx) => (
          <rect
            key={idx}
            x={r.x}
            y={r.y}
            width={r.width}
            height={r.height}
            rx={r.rx}
          />
        ))}
      </g>
    </svg>
  );
}

interface LineChartProps {
  series: number[];
  withDots?: boolean;
  label: string;
}

export function MetricLineChart({ series, withDots = false, label }: LineChartProps) {
  const { path, dots } = buildLinePoints(series);
  return (
    <svg
      className="h-9 w-full"
      viewBox="0 0 110 34"
      fill="none"
      role="img"
      aria-label={`${label} trend chart`}
    >
      <path
        d={path}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {withDots &&
        dots.map((dot, idx) => (
          <circle
            key={idx}
            cx={dot.cx}
            cy={dot.cy}
            r="2.6"
            fill="#ffffff"
            stroke="currentColor"
            strokeWidth="1.8"
          />
        ))}
    </svg>
  );
}
