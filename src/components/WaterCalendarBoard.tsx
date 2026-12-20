import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Droplets } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { addDaysISO, barWidthPct, formatDateISO } from '../utils/calculations';
import {
  summarizeWaterWeek,
  waterDayStatus,
  waterPercent,
  type WaterDayStatus,
} from '../utils/trainingCalendar';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const MUTED = 'text-[#6B7280] dark:text-[#9CA3AF]';
const CARD =
  'rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)]';
const BAR = 'bg-[#3A7CA5] dark:bg-[#5FA3CC]';
const RING = 'ring-[#3A7CA5] dark:ring-[#5FA3CC]';

const CELL_STYLE: Record<WaterDayStatus, string> = {
  none: 'bg-transparent text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]',
  low: 'bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200',
  good: 'bg-[#3A7CA5]/15 text-[#245A7C] dark:bg-[#5FA3CC]/20 dark:text-[#A9D3EE]',
};

const STATUS_WORD: Record<WaterDayStatus, string> = {
  none: 'nothing logged',
  low: 'below 70% of target',
  good: 'on track',
};

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}
function longDate(iso: string): string {
  return parseIso(iso).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function shortDate(iso: string): string {
  return parseIso(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export const WaterCalendarBoard: React.FC = () => {
  const { data, selectedDate, setSelectedDate } = useApp();
  const { profile, waterLogs } = data;
  const target = profile.waterTargetMl;
  const todayIso = formatDateISO();

  const [mode, setMode] = useState<'day' | 'week'>('day');
  const [cursorMonth, setCursorMonth] = useState(() => {
    const d = parseIso(selectedDate);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  useEffect(() => {
    const d = parseIso(selectedDate);
    setCursorMonth((prev) =>
      prev.getFullYear() === d.getFullYear() && prev.getMonth() === d.getMonth()
        ? prev
        : new Date(d.getFullYear(), d.getMonth(), 1),
    );
  }, [selectedDate]);

  const totalsByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of waterLogs) map.set(w.date, (map.get(w.date) ?? 0) + w.amountMl);
    return map;
  }, [waterLogs]);

  const year = cursorMonth.getFullYear();
  const month = cursorMonth.getMonth();
  const monthLabel = cursorMonth.toLocaleString(undefined, { month: 'long', year: 'numeric' });

  const cells = useMemo(() => {
    const startOffset = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const out: { iso: string | null; day?: number; status: WaterDayStatus; pct: number; ml: number }[] = [];
    for (let i = 0; i < startOffset; i++) out.push({ iso: null, status: 'none', pct: 0, ml: 0 });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = formatDateISO(new Date(year, month, d));
      const ml = totalsByDate.get(iso) ?? 0;
      out.push({ iso, day: d, status: waterDayStatus(ml, target), pct: waterPercent(ml, target), ml });
    }
    return out;
  }, [year, month, totalsByDate, target]);

  const monthLogged = cells.filter((c) => c.iso && c.status !== 'none').length;
  const monthOnTrack = cells.filter((c) => c.status === 'good').length;

  const dayEntries = useMemo(
    () =>
      waterLogs
        .filter((w) => w.date === selectedDate)
        .slice()
        .sort((a, b) => a.time.localeCompare(b.time)),
    [waterLogs, selectedDate],
  );
  const dayMl = dayEntries.reduce((s, e) => s + e.amountMl, 0);
  const dayPct = waterPercent(dayMl, target);
  const dayOver = dayMl > target && target > 0;
  const week = useMemo(() => summarizeWaterWeek(waterLogs, profile, selectedDate), [waterLogs, profile, selectedDate]);

  const maxDayPct = Math.max(...week.days.map((d) => d.percent), 0);
  const chartMax = Math.max(130, Math.ceil(maxDayPct / 10) * 10);
  const targetLineBottom = (100 / chartMax) * 100;
  const weekInProgress = week.weekStart <= todayIso && todayIso <= week.weekEnd;
  const weekPct = week.percentOfWeeklyTarget;

  return (
    <div className="space-y-5">
      <section className={`${CARD} p-4 sm:p-5 space-y-4`} aria-label="Water calendar">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">{monthLabel}</h2>
            <p className={`text-xs ${MUTED}`}>
              {monthLogged} day{monthLogged === 1 ? '' : 's'} logged · {monthOnTrack} at 70%+
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setCursorMonth(new Date(year, month - 1, 1))}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E6E3DD] dark:border-[#262A34] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedDate(todayIso);
                const t = parseIso(todayIso);
                setCursorMonth(new Date(t.getFullYear(), t.getMonth(), 1));
              }}
              className="min-h-[40px] rounded-lg border border-[#E6E3DD] dark:border-[#262A34] px-3 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
            >
              Today
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setCursorMonth(new Date(year, month + 1, 1))}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E6E3DD] dark:border-[#262A34] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {WEEKDAYS.map((w) => (
            <div key={w} className={`text-center text-[10px] font-semibold uppercase tracking-wide ${MUTED}`}>
              {w}
            </div>
          ))}
          {cells.map((c, i) => {
            if (!c.iso) return <div key={`blank-${i}`} aria-hidden="true" />;
            const selected = c.iso === selectedDate;
            const isToday = c.iso === todayIso;
            const label =
              c.status === 'none'
                ? `${longDate(c.iso)}: nothing logged`
                : `${longDate(c.iso)}: ${c.ml} ml, ${c.pct}% of water target, ${STATUS_WORD[c.status]}`;
            return (
              <button
                key={c.iso}
                type="button"
                aria-label={label}
                aria-pressed={selected}
                onClick={() => setSelectedDate(c.iso as string)}
                className={`relative aspect-square min-h-[44px] rounded-xl flex flex-col items-center justify-center transition-colors ${CELL_STYLE[c.status]} ${
                  selected ? `ring-2 ${RING} ring-offset-1 ring-offset-white dark:ring-offset-[#171A21]` : ''
                } ${isToday ? 'font-extrabold' : 'font-semibold'}`}
              >
                <span className="text-sm leading-none">{c.day}</span>
                {c.status !== 'none' && (
                  <span className="text-[10px] leading-none mt-1 font-mono tabular-nums opacity-90">{c.pct}%</span>
                )}
                {isToday && <span aria-hidden="true" className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${BAR}`} />}
              </button>
            );
          })}
        </div>

        <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] ${MUTED}`} aria-label="Colour key">
          {(['low', 'good'] as const).map((s) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className={`inline-block w-3 h-3 rounded ${CELL_STYLE[s].split(' ').slice(0, 2).join(' ')}`} />
              {s === 'low' ? 'Under 70% of target' : '70% or more (can go above 100%)'}
            </li>
          ))}
        </ul>
      </section>

      <div
        role="tablist"
        aria-label="Board view"
        className="inline-flex rounded-xl bg-[#EFECE6] dark:bg-[#171A21] p-1 border border-[#E6E3DD] dark:border-[#262A34]"
      >
        {(
          [
            ['day', 'Day board'],
            ['week', 'Week board'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            onClick={() => setMode(id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold min-h-[40px] transition-colors ${
              mode === id
                ? 'bg-white dark:bg-[#262A34] text-[#18191B] dark:text-white shadow-xs'
                : `${MUTED} hover:text-[#18191B] dark:hover:text-white`
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'day' && (
        <section className={`${CARD} p-4 sm:p-5 space-y-5`} aria-label="Day water board">
          <div>
            <h3 className="text-base font-semibold">{longDate(selectedDate)}</h3>
            <p className={`text-xs ${MUTED}`}>
              {dayEntries.length === 0
                ? 'No water logged this day.'
                : `${dayEntries.length} drink${dayEntries.length === 1 ? '' : 's'} logged`}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-lg font-bold font-mono tabular-nums">
                {dayMl.toLocaleString()}
                <span className="text-xs font-medium"> / {target.toLocaleString()} ml</span>
              </span>
              <span className={`text-sm font-bold font-mono tabular-nums ${MUTED}`}>
                {dayEntries.length > 0 ? `${dayPct}%` : '–'}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={`Water: ${dayPct}% of daily target${dayOver ? ' (target exceeded)' : ''}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={barWidthPct(dayPct)}
              className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden"
            >
              <div className={`h-full rounded-full ${BAR}`} style={{ width: `${barWidthPct(dayPct)}%` }} />
            </div>
            <div className={`text-[11px] font-mono tabular-nums ${MUTED}`}>
              {dayMl >= target
                ? `${(dayMl - target).toLocaleString()} ml above target`
                : `${(target - dayMl).toLocaleString()} ml left`}
            </div>
          </div>

          {dayEntries.length > 0 && (
            <div className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
              {dayEntries.map((e) => (
                <div key={e.id} className="px-3 py-2.5 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-sm font-semibold font-mono tabular-nums">
                    <Droplets className="w-4 h-4 text-[#3A7CA5]" aria-hidden="true" />
                    {e.amountMl} ml
                  </span>
                  <span className={`text-xs font-mono tabular-nums ${MUTED}`}>{e.time}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {mode === 'week' && (
        <section className={`${CARD} p-4 sm:p-5 space-y-5`} aria-label="Week water board">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold">
                Week of {shortDate(week.weekStart)} – {shortDate(week.weekEnd)}
              </h3>
              <p className={`text-xs ${MUTED}`}>
                {week.loggedDays}/7 days logged · {week.daysReachedTarget} reached target
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous week"
                onClick={() => setSelectedDate(addDaysISO(selectedDate, -7))}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E6E3DD] dark:border-[#262A34] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(todayIso)}
                className="min-h-[40px] rounded-lg border border-[#E6E3DD] dark:border-[#262A34] px-3 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
              >
                This week
              </button>
              <button
                type="button"
                aria-label="Next week"
                onClick={() => setSelectedDate(addDaysISO(selectedDate, 7))}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E6E3DD] dark:border-[#262A34] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <div className={`text-xs font-medium mb-2 ${MUTED}`}>
              Water per day <span className="font-normal">(line = your {target.toLocaleString()} ml target)</span>
            </div>
            <div className="relative h-36">
              <div
                aria-hidden="true"
                className="absolute left-0 right-0 border-t border-dashed border-[#6B7280]/60"
                style={{ bottom: `${targetLineBottom}%` }}
              />
              <div className="absolute inset-0 grid grid-cols-7 gap-1.5 sm:gap-3 items-end">
                {week.days.map((d, i) => {
                  const logged = d.consumedMl > 0;
                  const selected = d.date === selectedDate;
                  return (
                    <button
                      key={d.date}
                      type="button"
                      aria-pressed={selected}
                      aria-label={
                        logged
                          ? `${longDate(d.date)}: ${d.consumedMl} ml, ${d.percent}% of target`
                          : `${longDate(d.date)}: nothing logged`
                      }
                      onClick={() => setSelectedDate(d.date)}
                      className="h-full flex flex-col items-center justify-end gap-1"
                    >
                      <span className={`text-[10px] font-mono tabular-nums ${MUTED}`}>{logged ? `${d.percent}%` : ''}</span>
                      <span
                        className={`w-full max-w-[44px] rounded-t-lg transition-all ${
                          logged
                            ? d.status === 'low'
                              ? 'bg-amber-400 dark:bg-amber-400/80'
                              : BAR
                            : 'bg-[#E6E3DD] dark:bg-[#262A34]'
                        } ${selected ? 'ring-2 ring-offset-1 ring-[#18191B] dark:ring-white ring-offset-white dark:ring-offset-[#171A21]' : ''}`}
                        style={{ height: logged ? `calc(${Math.max(2, (d.percent / chartMax) * 100)}% - 18px)` : '3px' }}
                      />
                      <span className="sr-only">{WEEKDAYS[i]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-3 mt-1.5" aria-hidden="true">
              {week.days.map((d, i) => (
                <div
                  key={d.date}
                  className={`text-center text-[11px] leading-tight ${d.date === selectedDate ? 'font-bold' : MUTED} ${
                    d.date === todayIso ? 'underline underline-offset-2' : ''
                  }`}
                >
                  {WEEKDAYS[i]}
                  <div className="font-mono tabular-nums">{parseIso(d.date).getDate()}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 text-[10px] uppercase tracking-wide font-semibold">
              <span className={MUTED}>Whole week</span>
              <span className={`${MUTED} text-right`}>% of weekly target</span>
              <span className={`${MUTED} text-right`}>Avg / day logged</span>
            </div>
            <div className="space-y-1.5">
              <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 items-baseline">
                <div className="min-w-0">
                  <span className="text-sm font-semibold">Water</span>
                  <span className={`ml-2 text-xs font-mono tabular-nums ${MUTED}`}>
                    {week.totalMl.toLocaleString()} / {week.weeklyTargetMl.toLocaleString()} ml
                  </span>
                </div>
                <span className="text-sm font-bold font-mono tabular-nums text-right">{weekPct}%</span>
                <span className={`text-xs font-mono tabular-nums text-right ${MUTED}`}>
                  {week.averageMlPerLoggedDay.toLocaleString()} ml
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={`Water: ${weekPct}% of weekly target`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={barWidthPct(weekPct)}
                className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden"
              >
                <div className={`h-full rounded-full ${BAR}`} style={{ width: `${barWidthPct(weekPct)}%` }} />
              </div>
            </div>
            <p className={`text-[11px] ${MUTED}`}>
              Weekly target = your daily target × 7.
              {weekInProgress && ' This week is still in progress, so the percentage will keep rising.'}
            </p>
          </div>
        </section>
      )}
    </div>
  );
};
