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
  weightKg?: number;
  rawWeightKg?: number;
  rollingAvgKg?: number;
  trendWeightKg?: number;
}

export const WeightTrendChart: React.FC<{
  points: WeightPoint[];
  goalMidKg: number;
  trendMethod?: 'ema' | 'rolling_7d' | 'baseline';
}> = ({ points, goalMidKg, trendMethod = 'ema' }) => {
  if (points.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
        Log your first morning weigh-in to display your trend curve.
      </div>
    );
  }

  const normalized = points.map((p) => {
    const raw = p.rawWeightKg ?? p.weightKg ?? 0;
    const trend = p.trendWeightKg ?? p.rollingAvgKg ?? raw;
    return { date: p.date, raw, trend };
  });

  const W = 560;
  const H = 190;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const allVals = normalized.flatMap((p) => [p.raw, p.trend]);
  const minVal = Math.floor(Math.min(...allVals, goalMidKg) - 0.5);
  const maxVal = Math.ceil(Math.max(...allVals) + 0.5);
  const span = Math.max(2, maxVal - minVal);

  const xFor = (idx: number) =>
    normalized.length === 1 ? padL + plotW / 2 : padL + (idx / (normalized.length - 1)) * plotW;
  const yFor = (val: number) => padT + ((maxVal - val) / span) * plotH;

  const avgPath = normalized
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.trend).toFixed(1)}`)
    .join(' ');

  const goalY = yFor(goalMidKg);
  const trendLabel =
    trendMethod === 'rolling_7d'
      ? 'Trend weight (7-day rolling fallback)'
      : 'EMA trend weight (α = 0.1)';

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

        {/* Daily raw weigh-ins as dots */}
        {normalized.map((p, i) => (
          <circle
            key={p.date}
            cx={xFor(i)}
            cy={yFor(p.raw)}
            r="3.4"
            fill="#94A3B8"
            opacity="0.75"
          />
        ))}

        {/* Smoothed EMA trend weight line */}
        <path
          d={avgPath}
          fill="none"
          stroke="#2E6F5E"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* X-axis first, mid, last dates */}
        {[0, Math.floor((normalized.length - 1) / 2), normalized.length - 1]
          .filter((v, idx, arr) => arr.indexOf(v) === idx)
          .map((idx) => (
            <text
              key={idx}
              x={xFor(idx)}
              y={H - 8}
              textAnchor={idx === 0 ? 'start' : idx === normalized.length - 1 ? 'end' : 'middle'}
              fontSize="10"
              fill="currentColor"
              opacity="0.55"
              className="font-mono"
            >
              {normalized[idx].date.slice(5)}
            </text>
          ))}
      </svg>
      <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
          Raw weigh-in (dots)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-[#2E6F5E]" />
          {trendLabel}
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

export const BmiScaleBar: React.FC<{
  bmi: number;
  category: string;
}> = ({ bmi, category }) => {
  const minScale = 15;
  const maxScale = 40;
  const clampedBmi = Math.max(minScale, Math.min(maxScale, bmi));
  const markerPct = ((clampedBmi - minScale) / (maxScale - minScale)) * 100;

  // Segment widths over [15..40] span (25 units total)
  const segments = [
    { label: 'Underweight', range: '< 18.5', widthPct: ((18.5 - 15) / 25) * 100, color: 'bg-sky-500/80' },
    { label: 'Normal', range: '18.5–24.9', widthPct: ((25.0 - 18.5) / 25) * 100, color: 'bg-[#2E6F5E] dark:bg-[#4BA38B]' },
    { label: 'Overweight', range: '25.0–29.9', widthPct: ((30.0 - 25.0) / 25) * 100, color: 'bg-[#C98A55]' },
    { label: 'Obesity', range: '30.0+', widthPct: ((40.0 - 30.0) / 25) * 100, color: 'bg-[#7A6B8E]' },
  ];

  return (
    <div className="space-y-2.5" aria-label={`BMI indicator: ${bmi} (${category})`}>
      <div className="relative pt-4">
        {/* Marker pin */}
        <div
          className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-300"
          style={{ left: `${markerPct}%` }}
        >
          <span className="rounded-md bg-[#18191B] dark:bg-white text-white dark:text-[#18191B] px-1.5 py-0.5 text-[10px] font-mono font-bold tabular-nums whitespace-nowrap shadow-xs">
            {bmi.toFixed(1)}
          </span>
        </div>

        {/* Segmented track */}
        <div className="h-3.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-[#EFECE6] dark:bg-[#262A34] mt-2">
          {segments.map((seg) => (
            <div
              key={seg.label}
              className={`h-full ${seg.color}`}
              style={{ width: `${seg.widthPct}%` }}
              title={`${seg.label} (${seg.range})`}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1 text-[10px] text-[#6B7280] dark:text-[#9CA3AF]">
        {segments.map((seg) => (
          <div key={seg.label} className="min-w-0">
            <div className="font-semibold text-[#18191B] dark:text-[#E5E7EB] truncate">{seg.label}</div>
            <div className="font-mono tabular-nums">{seg.range}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const MacroDistributionChart: React.FC<{
  proteinG: number;
  carbsG: number;
  fatG: number;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
  totalCalories: number;
}> = ({ proteinG, carbsG, fatG, proteinPct, carbsPct, fatPct, totalCalories }) => {
  const size = 128;
  const strokeWidth = 14;
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;

  const pFrac = Math.max(0, Math.min(100, proteinPct)) / 100;
  const cFrac = Math.max(0, Math.min(100, carbsPct)) / 100;
  const fFrac = Math.max(0, Math.min(100, fatPct)) / 100;

  const pLen = pFrac * c;
  const cLen = cFrac * c;
  const fLen = fFrac * c;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" role="img" aria-label="Macro calorie distribution chart">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-[#EFECE6] dark:text-[#262A34]"
          />
          {pLen > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="#2E6F5E"
              strokeWidth={strokeWidth}
              strokeDasharray={`${pLen} ${c}`}
              strokeDashoffset={0}
            />
          )}
          {cLen > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="#C98A55"
              strokeWidth={strokeWidth}
              strokeDasharray={`${cLen} ${c}`}
              strokeDashoffset={-pLen}
            />
          )}
          {fLen > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="#7A6B8E"
              strokeWidth={strokeWidth}
              strokeDasharray={`${fLen} ${c}`}
              strokeDashoffset={-(pLen + cLen)}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          <span className="text-base font-bold font-mono tabular-nums leading-tight">
            {totalCalories.toLocaleString()}
          </span>
          <span className="text-[10px] text-[#6B7280] dark:text-[#9CA3AF]">kcal/day</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5 min-w-0">
        {/* Stacked proportional bar */}
        <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#EFECE6] dark:bg-[#262A34]">
          <div className="bg-[#2E6F5E]" style={{ width: `${proteinPct}%` }} />
          <div className="bg-[#C98A55]" style={{ width: `${carbsPct}%` }} />
          <div className="bg-[#7A6B8E]" style={{ width: `${fatPct}%` }} />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
              <span className="w-2 h-2 rounded-full bg-[#2E6F5E] shrink-0" />
              Protein
            </div>
            <div className="text-sm font-bold font-mono tabular-nums mt-0.5">{proteinG} g</div>
            <div className="text-[11px] font-mono tabular-nums text-[#2E6F5E] dark:text-[#4BA38B]">
              {proteinPct}% · {Math.round(proteinG * 4)} kcal
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
              <span className="w-2 h-2 rounded-full bg-[#C98A55] shrink-0" />
              Carbs
            </div>
            <div className="text-sm font-bold font-mono tabular-nums mt-0.5">{carbsG} g</div>
            <div className="text-[11px] font-mono tabular-nums text-[#C98A55]">
              {carbsPct}% · {Math.round(carbsG * 4)} kcal
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
              <span className="w-2 h-2 rounded-full bg-[#7A6B8E] shrink-0" />
              Fat
            </div>
            <div className="text-sm font-bold font-mono tabular-nums mt-0.5">{fatG} g</div>
            <div className="text-[11px] font-mono tabular-nums text-[#7A6B8E]">
              {fatPct}% · {Math.round(fatG * 9)} kcal
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
