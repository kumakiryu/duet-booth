import type { AdminTimeSeriesPoint } from './types';

interface AdminBarChartProps {
  title: string;
  subtitle?: string;
  data: AdminTimeSeriesPoint[];
  accentColor?: 'shutter' | 'cobalt' | 'consent';
  emptyMessage?: string;
}

const ACCENT_FILL = {
  shutter: 'fill-shutter',
  cobalt: 'fill-cobalt',
  consent: 'fill-consent',
} as const;

/**
 * Clean, zero-dependency SVG bar chart that renders strictly from real PostgreSQL
 * aggregate buckets. Never invents or extrapolates missing historical data.
 */
export function AdminBarChart({
  title,
  subtitle,
  data,
  accentColor = 'shutter',
  emptyMessage = 'No recorded database activity during this period.',
}: AdminBarChartProps) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const maxVal = data.reduce((max, item) => Math.max(max, item.count), 0);

  return (
    <div className="rounded-2xl border border-hairline bg-surface p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-ink tracking-tight">{title}</h3>
          {subtitle ? <p className="text-xs text-muted mt-0.5">{subtitle}</p> : null}
        </div>
        <div className="text-right shrink-0">
          <div className="text-xl font-semibold font-mono tabular-nums text-ink">
            {total.toLocaleString()}
          </div>
          <div className="text-xs text-muted">Total</div>
        </div>
      </div>

      {data.length === 0 || maxVal === 0 ? (
        <div className="h-40 rounded-xl bg-subtle/60 border border-hairline flex items-center justify-center px-4 text-center">
          <p className="text-xs text-muted max-w-xs">{emptyMessage}</p>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="w-full overflow-x-auto">
            <svg
              role="img"
              aria-label={`${title}: ${total} total across ${data.length} active days`}
              viewBox={`0 0 ${Math.max(360, data.length * 28)} 150`}
              className="w-full h-40"
              preserveAspectRatio="none"
            >
              {/* Subtle horizontal reference lines */}
              <line
                x1="0"
                y1="20"
                x2={Math.max(360, data.length * 28)}
                y2="20"
                stroke="currentColor"
                className="text-hairline"
                strokeWidth="1"
              />
              <line
                x1="0"
                y1="75"
                x2={Math.max(360, data.length * 28)}
                y2="75"
                stroke="currentColor"
                className="text-hairline"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <line
                x1="0"
                y1="130"
                x2={Math.max(360, data.length * 28)}
                y2="130"
                stroke="currentColor"
                className="text-hairline-strong"
                strokeWidth="1"
              />

              {data.map((point, idx) => {
                const svgWidth = Math.max(360, data.length * 28);
                const slotWidth = svgWidth / data.length;
                const barWidth = Math.max(8, Math.min(26, slotWidth * 0.62));
                const x = idx * slotWidth + (slotWidth - barWidth) / 2;
                const height = Math.max(4, (point.count / maxVal) * 108);
                const y = 130 - height;
                return (
                  <g key={point.date}>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={height}
                      rx="3"
                      className={`${ACCENT_FILL[accentColor]} opacity-85 hover:opacity-100 transition-opacity`}
                    >
                      <title>
                        {point.date}: {point.count}
                      </title>
                    </rect>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-muted pt-1">
            <span>{data[0]?.date}</span>
            <span>Peak {maxVal.toLocaleString()} / day</span>
            <span>{data[data.length - 1]?.date}</span>
          </div>
        </div>
      )}
    </div>
  );
}
