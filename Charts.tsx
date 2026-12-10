import React from 'react';

export const ProgressRing: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  colorClass?: string;
  label?: string;
  sublabel?: string;
}> = ({
  percent,
  size = 112,
  strokeWidth = 9,
  colorClass = 'text-[#2E6F5E] dark:text-[#4BA38B]',
  label,
  sublabel,
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-[#E6E3DD] dark:text-[#262A34]"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className={`${colorClass} transition-[stroke-dashoffset] duration-300`}
        />
      </svg>
      {(label || sublabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          {label && <span className="text-lg font-bold tabular-nums leading-tight">{label}</span>}
          {sublabel && <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] leading-tight">{sublabel}</span>}
        </div>
      )}
    </div>
  );
};

export interface WeightPoint {
  date: string;
  weightKg: number;
  rollingAvgKg: number;
}

export const WeightTrendChart: React.FC<{
  points: WeightPoint[];
  goalMidKg: number;
}> = ({ points, goalMidKg }) => {
  if (points.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
        Log your first morning weigh-in to display your trend curve.
      </div>
    );
  }

  const W = 560;
  const H = 190;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const allVals = points.flatMap((p) => [p.weightKg, p.rollingAvgKg]);
  const minVal = Math.floor(Math.min(...allVals, goalMidKg) - 0.5);
  const maxVal = Math.ceil(Math.max(...allVals) + 0.5);
  const span = Math.max(2, maxVal - minVal);

  const xFor = (idx: number) =>
    points.length === 1 ? padL + plotW / 2 : padL + (idx / (points.length - 1)) * plotW;
  const yFor = (val: number) => padT + ((maxVal - val) / span) * plotH;

  const avgPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.rollingAvgKg).toFixed(1)}`)
    .join(' ');

  const goalY = yFor(goalMidKg);

  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Weight trend graph">
        {/* Horizontal grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const val = maxVal - t * span;
          const y = padT + t * plotH;
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="currentColor" strokeOpacity="0.08" />
              <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="10" fill="currentColor" opacity="0.55" className="font-mono">
                {val.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* Goal reference line */}
        {goalY >= padT && goalY <= H - padB && (
          <g>
            <line
              x1={padL}
              y1={goalY}
              x2={W - padR}
              y2={goalY}
              stroke="#2E6F5E"
              strokeDasharray="4 4"
              strokeOpacity="0.6"
            />
            <text x={W - padR} y={goalY - 4} textAnchor="end" fontSize="10" fill="#2E6F5E" fontWeight="600">
              Goal {goalMidKg} kg
            </text>
          </g>
        )}

        {/* Daily dots */}
        {points.map((p, i) => (
          <circle
            key={p.date}
            cx={xFor(i)}
            cy={yFor(p.weightKg)}
            r="3.2"
            fill="#94A3B8"
            opacity="0.7"
          />
        ))}

        {/* 7-day rolling average curve */}
        <path
          d={avgPath}
          fill="none"
          stroke="#2E6F5E"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* X-axis first, mid, last dates */}
        {[0, Math.floor((points.length - 1) / 2), points.length - 1]
          .filter((v, idx, arr) => arr.indexOf(v) === idx)
          .map((idx) => (
            <text
              key={idx}
              x={xFor(idx)}
              y={H - 8}
              textAnchor={idx === 0 ? 'start' : idx === points.length - 1 ? 'end' : 'middle'}
              fontSize="10"
              fill="currentColor"
              opacity="0.55"
              className="font-mono"
            >
              {points[idx].date.slice(5)}
            </text>
          ))}
      </svg>
      <div className="mt-1.5 flex items-center gap-4 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
          Daily weigh-in
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-[#2E6F5E]" />
          7-day rolling average
        </span>
      </div>
    </div>
  );
};

export interface SimpleBarDatum {
  label: string;
  value: number;
  target?: number;
}

export const SimpleBarChart: React.FC<{
  data: SimpleBarDatum[];
  unit: string;
  targetValue?: number;
  barColor?: string;
}> = ({ data, unit, targetValue, barColor = '#2E6F5E' }) => {
  if (data.length === 0) {
    return (
      <div className="h-36 flex items-center justify-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
        No data logged yet for this period.
      </div>
    );
  }

  const maxVal = Math.max(targetValue ?? 0, ...data.map((d) => d.value), 1);

  return (
    <div className="space-y-2">
      <div className="h-36 flex items-end gap-2 pt-4 relative">
        {targetValue && targetValue > 0 && (
          <div
            className="absolute left-0 right-0 border-t border-dashed border-[#2E6F5E]/50 pointer-events-none flex justify-end"
            style={{ bottom: `${Math.min(100, (targetValue / maxVal) * 100)}%` }}
          >
            <span className="text-[10px] font-mono text-[#2E6F5E] dark:text-[#4BA38B] -mt-4 bg-[#FAF9F7]/90 dark:bg-[#171A21]/90 px-1">
              Target {targetValue.toLocaleString()} {unit}
            </span>
          </div>
        )}
        {data.map((d, idx) => {
          const hPct = Math.max(4, Math.round((d.value / maxVal) * 100));
          const hit = targetValue ? d.value >= targetValue : false;
          return (
            <div key={`${d.label}-${idx}`} className="flex-1 flex flex-col items-center justify-end h-full min-w-0">
              <span className="text-[10px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] mb-1 truncate">
                {d.value > 0 ? d.value.toLocaleString() : '—'}
              </span>
              <div
                className="w-full max-w-[34px] rounded-t-md transition-all duration-300"
                style={{
                  height: `${hPct}%`,
                  backgroundColor: hit ? barColor : `${barColor}99`,
                }}
                title={`${d.label}: ${d.value} ${unit}`}
              />
            </div>
          );
        })}
      </div>
      <div className="flex gap-2">
        {data.map((d, idx) => (
          <div key={`${d.label}-lbl-${idx}`} className="flex-1 text-center text-[11px] font-mono text-[#6B7280] dark:text-[#9CA3AF] truncate">
            {d.label}
          </div>
        ))}
      </div>
    </div>
  );
};
