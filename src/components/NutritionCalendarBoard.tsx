import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { FoodLogEntry, MealType } from '../types/fitness';
import {
  addDaysISO,
  barWidthPct,
  calorieDayStatus,
  formatDateISO,
  round1,
  summarizeDailyNutrition,
  summarizeNutritionWeek,
  type CalorieDayStatus,
} from '../utils/calculations';

const MEAL_TYPES: MealType[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const OVER_TEXT = 'text-red-600 dark:text-red-400';
const OVER_BAR = 'bg-red-500 dark:bg-red-400';
const MUTED = 'text-[#6B7280] dark:text-[#9CA3AF]';
const CARD =
  'rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)]';

const CELL_STYLE: Record<CalorieDayStatus, string> = {
  none: 'bg-transparent text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]',
  low: 'bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200',
  good: 'bg-[#2E6F5E]/15 text-[#1E4D41] dark:bg-[#4BA38B]/20 dark:text-[#9FDCC9]',
  over: 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300',
};

const STATUS_WORD: Record<CalorieDayStatus, string> = {
  none: 'nothing logged',
  low: 'under target',
  good: 'on target',
  over: 'over target',
};

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function longDate(iso: string): string {
  return parseIso(iso).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function shortDate(iso: string): string {
  return parseIso(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function remainingText(remaining: number, unit: string): string {
  return remaining >= 0 ? `${remaining} ${unit} left` : `${Math.abs(round1(remaining))} ${unit} over`;
}

interface MacroRow {
  key: string;
  title: string;
  consumed: number;
  target: number;
  unit: string;
  pct: number;
  remaining: number;
  bar: string;
  /** Going over is good (fibre), so never shown in red. */
  moreIsBetter?: boolean;
}

const MacroTile: React.FC<{ row: MacroRow; hasLogs: boolean }> = ({ row, hasLogs }) => {
  const isOver = hasLogs && row.pct > 100 && !row.moreIsBetter;
  return (
    <div className="space-y-1.5 min-w-0">
      <div className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">{row.title}</div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-lg font-bold font-mono tabular-nums">
          {row.consumed}
          <span className="text-xs font-medium"> {row.unit}</span>
        </span>
        <span className={`text-sm font-bold font-mono tabular-nums ${isOver ? OVER_TEXT : MUTED}`}>
          {hasLogs ? `${row.pct}%` : '–'}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${row.title}: ${row.pct}% of daily target${isOver ? ' (over target)' : ''}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={barWidthPct(row.pct)}
        className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden"
      >
        <div
          className={`h-full rounded-full ${isOver ? OVER_BAR : row.bar}`}
          style={{ width: `${hasLogs ? barWidthPct(row.pct) : 0}%` }}
        />
      </div>
      <div className={`text-[11px] font-mono tabular-nums ${isOver ? `${OVER_TEXT} font-semibold` : MUTED}`}>
        {hasLogs ? remainingText(row.remaining, row.unit) : `target ${row.target} ${row.unit}`}
      </div>
    </div>
  );
};

export const NutritionCalendarBoard: React.FC<{ onOpenDailyLog: () => void }> = ({ onOpenDailyLog }) => {
  const { data, selectedDate, setSelectedDate } = useApp();
  const { profile, foodLogs } = data;
  const todayIso = formatDateISO();

  const [mode, setMode] = useState<'day' | 'week'>('day');
  const [cursorMonth, setCursorMonth] = useState(() => {
    const d = parseIso(selectedDate);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // Keep the visible month in step when the selected day moves to another month (week arrows, etc.).
  useEffect(() => {
    const d = parseIso(selectedDate);
    setCursorMonth((prev) =>
      prev.getFullYear() === d.getFullYear() && prev.getMonth() === d.getMonth()
        ? prev
        : new Date(d.getFullYear(), d.getMonth(), 1),
    );
  }, [selectedDate]);

  const logsByDate = useMemo(() => {
    const map = new Map<string, FoodLogEntry[]>();
    for (const f of foodLogs) {
      const list = map.get(f.date);
      if (list) list.push(f);
      else map.set(f.date, [f]);
    }
    return map;
  }, [foodLogs]);

  const year = cursorMonth.getFullYear();
  const month = cursorMonth.getMonth();
  const monthLabel = cursorMonth.toLocaleString(undefined, { month: 'long', year: 'numeric' });

  const cells = useMemo(() => {
    const startOffset = (new Date(year, month, 1).getDay() + 6) % 7; // Monday first
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const out: {
      iso: string | null;
      day?: number;
      status: CalorieDayStatus;
      pct: number;
      kcal: number;
    }[] = [];
    for (let i = 0; i < startOffset; i++) out.push({ iso: null, status: 'none', pct: 0, kcal: 0 });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = formatDateISO(new Date(year, month, d));
      const entries = logsByDate.get(iso) ?? [];
      const s = summarizeDailyNutrition(entries, profile);
      out.push({
        iso,
        day: d,
        status: calorieDayStatus(entries.length > 0, s.percentCalories),
        pct: s.percentCalories,
        kcal: s.consumed.calories,
      });
    }
    return out;
  }, [year, month, logsByDate, profile]);

  const monthLogged = cells.filter((c) => c.iso && c.status !== 'none').length;

  const dayEntries = logsByDate.get(selectedDate) ?? [];
  const day = useMemo(() => summarizeDailyNutrition(dayEntries, profile), [dayEntries, profile]);
  const week = useMemo(
    () => summarizeNutritionWeek(foodLogs, profile, selectedDate),
    [foodLogs, profile, selectedDate],
  );

  const dayRows: MacroRow[] = [
    {
      key: 'kcal',
      title: 'Calories',
      consumed: day.consumed.calories,
      target: profile.calorieTarget,
      unit: 'kcal',
      pct: day.percentCalories,
      remaining: day.remaining.calories,
      bar: 'bg-[#2E6F5E] dark:bg-[#4BA38B]',
    },
    {
      key: 'p',
      title: 'Protein',
      consumed: day.consumed.proteinG,
      target: profile.proteinTargetG,
      unit: 'g',
      pct: day.percentProtein,
      remaining: day.remaining.proteinG,
      bar: 'bg-[#2E6F5E] dark:bg-[#4BA38B]',
    },
    {
      key: 'c',
      title: 'Carbohydrates',
      consumed: day.consumed.carbsG,
      target: profile.carbsTargetG,
      unit: 'g',
      pct: day.percentCarbs,
      remaining: day.remaining.carbsG,
      bar: 'bg-[#C98A55]',
    },
    {
      key: 'f',
      title: 'Fat',
      consumed: day.consumed.fatG,
      target: profile.fatTargetG,
      unit: 'g',
      pct: day.percentFat,
      remaining: day.remaining.fatG,
      bar: 'bg-[#7A6B8E]',
    },
    {
      key: 'fibre',
      title: 'Fibre',
      consumed: day.fibreG,
      target: day.fibreTargetG,
      unit: 'g',
      pct: day.percentFibre,
      remaining: round1(day.fibreTargetG - day.fibreG),
      bar: 'bg-[#8AA14B]',
      moreIsBetter: true,
    },
  ];

  const weekRows = [
    {
      key: 'kcal',
      title: 'Calories',
      unit: 'kcal',
      total: week.totals.calories,
      target: week.weeklyTarget.calories,
      pct: week.percentOfWeeklyTarget.calories,
      avg: week.averagePerLoggedDay.calories,
      dailyTarget: profile.calorieTarget,
      bar: 'bg-[#2E6F5E] dark:bg-[#4BA38B]',
    },
    {
      key: 'p',
      title: 'Protein',
      unit: 'g',
      total: week.totals.proteinG,
      target: week.weeklyTarget.proteinG,
      pct: week.percentOfWeeklyTarget.proteinG,
      avg: week.averagePerLoggedDay.proteinG,
      dailyTarget: profile.proteinTargetG,
      bar: 'bg-[#2E6F5E] dark:bg-[#4BA38B]',
    },
    {
      key: 'c',
      title: 'Carbs',
      unit: 'g',
      total: week.totals.carbsG,
      target: week.weeklyTarget.carbsG,
      pct: week.percentOfWeeklyTarget.carbsG,
      avg: week.averagePerLoggedDay.carbsG,
      dailyTarget: profile.carbsTargetG,
      bar: 'bg-[#C98A55]',
    },
    {
      key: 'f',
      title: 'Fat',
      unit: 'g',
      total: week.totals.fatG,
      target: week.weeklyTarget.fatG,
      pct: week.percentOfWeeklyTarget.fatG,
      avg: week.averagePerLoggedDay.fatG,
      dailyTarget: profile.fatTargetG,
      bar: 'bg-[#7A6B8E]',
    },
    {
      key: 'fibre',
      title: 'Fibre',
      unit: 'g',
      total: week.fibre.totalG,
      target: week.fibre.targetG,
      pct: week.fibre.percent,
      avg: week.fibre.averagePerLoggedDayG,
      dailyTarget: profile.fibreTargetG,
      bar: 'bg-[#8AA14B]',
      moreIsBetter: true,
    },
  ];

  // Bar chart: the 100% target line sits at a fixed height; bars taller than it are over target.
  const maxDayPct = Math.max(...week.days.map((d) => d.summary.percentCalories), 0);
  const chartMax = Math.max(130, Math.ceil(maxDayPct / 10) * 10);
  const targetLineBottom = (100 / chartMax) * 100;
  const weekInProgress = week.weekStart <= todayIso && todayIso < week.weekEnd;

  return (
    <div className="space-y-5">
      {/* Month calendar */}
      <section className={`${CARD} p-4 sm:p-5 space-y-4`} aria-label="Nutrition calendar">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">{monthLabel}</h2>
            <p className={`text-xs ${MUTED}`}>
              {monthLogged} day{monthLogged === 1 ? '' : 's'} with food logged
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
                : `${longDate(c.iso)}: ${c.kcal} kcal, ${c.pct}% of calorie target, ${STATUS_WORD[c.status]}`;
            return (
              <button
                key={c.iso}
                type="button"
                aria-label={label}
                aria-pressed={selected}
                onClick={() => setSelectedDate(c.iso as string)}
                className={`relative aspect-square min-h-[44px] rounded-xl flex flex-col items-center justify-center transition-colors ${CELL_STYLE[c.status]} ${
                  selected ? 'ring-2 ring-[#2E6F5E] dark:ring-[#4BA38B] ring-offset-1 ring-offset-white dark:ring-offset-[#171A21]' : ''
                } ${isToday ? 'font-extrabold' : 'font-semibold'}`}
              >
                <span className="text-sm leading-none">{c.day}</span>
                {c.status !== 'none' && (
                  <span className="text-[10px] leading-none mt-1 font-mono tabular-nums opacity-90">{c.pct}%</span>
                )}
                {isToday && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#2E6F5E] dark:bg-[#4BA38B]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] ${MUTED}`} aria-label="Colour key">
          {(['low', 'good', 'over'] as const).map((s) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className={`inline-block w-3 h-3 rounded ${CELL_STYLE[s].split(' ').slice(0, 2).join(' ')}`} />
              {s === 'low' ? 'Under 85% of calories' : s === 'good' ? '85–100%' : 'Over target'}
            </li>
          ))}
        </ul>
      </section>

      {/* Day / Week switch */}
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
        <section className={`${CARD} p-4 sm:p-5 space-y-5`} aria-label="Day nutrition board">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold">{longDate(selectedDate)}</h3>
              <p className={`text-xs ${MUTED}`}>
                {dayEntries.length === 0
                  ? 'Nothing logged this day.'
                  : `${dayEntries.length} item${dayEntries.length === 1 ? '' : 's'} logged`}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenDailyLog}
              className="rounded-lg bg-[#2E6F5E] text-white px-3.5 py-2 text-xs font-semibold min-h-[40px] hover:bg-[#24594B]"
            >
              {dayEntries.length === 0 ? 'Log food for this day' : 'Edit this day'}
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {dayRows.map((row) => (
              <MacroTile key={row.key} row={row} hasLogs={dayEntries.length > 0} />
            ))}
          </div>

          {dayEntries.length > 0 && (
            <div className="space-y-3">
              {MEAL_TYPES.map((mealType) => {
                const meals = dayEntries.filter((e) => e.mealType === mealType);
                if (meals.length === 0) return null;
                const kcal = Math.round(meals.reduce((s, e) => s + e.calories, 0));
                return (
                  <div key={mealType}>
                    <div className="flex items-baseline justify-between text-xs font-semibold mb-1">
                      <span>{mealType}</span>
                      <span className={`font-mono tabular-nums ${MUTED}`}>{kcal} kcal</span>
                    </div>
                    <div className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
                      {meals.map((m) => (
                        <div key={m.id} className="px-3 py-2.5">
                          <div className="text-sm font-medium truncate">{m.name}</div>
                          <div className={`text-[11px] font-mono tabular-nums ${MUTED}`}>
                            {m.grams}g · {m.calories} kcal · P {m.proteinG} · C {m.carbsG} · F {m.fatG}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {mode === 'week' && (
        <section className={`${CARD} p-4 sm:p-5 space-y-5`} aria-label="Week nutrition board">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold">
                Week of {shortDate(week.weekStart)} – {shortDate(week.weekEnd)}
              </h3>
              <p className={`text-xs ${MUTED}`}>
                {week.loggedDays}/7 days logged
                {week.daysOverCalories > 0 && (
                  <span className={`${OVER_TEXT} font-semibold`}>
                    {' '}
                    · {week.daysOverCalories} day{week.daysOverCalories === 1 ? '' : 's'} over calorie target
                  </span>
                )}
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

          {/* Calories per day vs the daily target line */}
          <div>
            <div className={`text-xs font-medium mb-2 ${MUTED}`}>
              Calories per day <span className="font-normal">(line = your {profile.calorieTarget} kcal target)</span>
            </div>
            <div className="relative h-36">
              <div
                aria-hidden="true"
                className="absolute left-0 right-0 border-t border-dashed border-[#6B7280]/60"
                style={{ bottom: `${targetLineBottom}%` }}
              />
              <div className="absolute inset-0 grid grid-cols-7 gap-1.5 sm:gap-3 items-end">
                {week.days.map((d, i) => {
                  const pct = d.summary.percentCalories;
                  const isOver = d.hasLogs && pct > 100;
                  const selected = d.date === selectedDate;
                  return (
                    <button
                      key={d.date}
                      type="button"
                      aria-pressed={selected}
                      aria-label={
                        d.hasLogs
                          ? `${longDate(d.date)}: ${d.summary.consumed.calories} kcal, ${pct}% of target${isOver ? ', over target' : ''}`
                          : `${longDate(d.date)}: nothing logged`
                      }
                      onClick={() => setSelectedDate(d.date)}
                      className="h-full flex flex-col items-center justify-end gap-1 group"
                    >
                      <span
                        className={`text-[10px] font-mono tabular-nums ${isOver ? `${OVER_TEXT} font-bold` : MUTED}`}
                      >
                        {d.hasLogs ? `${pct}%` : ''}
                      </span>
                      <span
                        className={`w-full max-w-[44px] rounded-t-lg transition-all ${
                          d.hasLogs
                            ? isOver
                              ? OVER_BAR
                              : 'bg-[#2E6F5E] dark:bg-[#4BA38B]'
                            : 'bg-[#E6E3DD] dark:bg-[#262A34]'
                        } ${selected ? 'ring-2 ring-offset-1 ring-[#18191B] dark:ring-white ring-offset-white dark:ring-offset-[#171A21]' : ''}`}
                        style={{
                          height: d.hasLogs
                            ? `calc(${Math.max(2, (pct / chartMax) * 100)}% - 18px)`
                            : '3px',
                        }}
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
                  className={`text-center text-[11px] leading-tight ${
                    d.date === selectedDate ? 'font-bold' : MUTED
                  } ${d.date === todayIso ? 'underline underline-offset-2' : ''}`}
                >
                  {WEEKDAYS[i]}
                  <div className="font-mono tabular-nums">{parseIso(d.date).getDate()}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Weekly totals vs weekly target */}
          <div className="space-y-3">
            <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 text-[10px] uppercase tracking-wide font-semibold">
              <span className={MUTED}>Whole week</span>
              <span className={`${MUTED} text-right`}>% of weekly target</span>
              <span className={`${MUTED} text-right`}>Avg / day logged</span>
            </div>
            {weekRows.map((r) => {
              const isOver = week.loggedDays > 0 && r.pct > 100 && !r.moreIsBetter;
              return (
                <div key={r.key} className="space-y-1.5">
                  <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 items-baseline">
                    <div className="min-w-0">
                      <span className="text-sm font-semibold">{r.title}</span>
                      <span className={`ml-2 text-xs font-mono tabular-nums ${MUTED}`}>
                        {r.total} / {r.target} {r.unit}
                      </span>
                    </div>
                    <span
                      className={`text-sm font-bold font-mono tabular-nums text-right ${isOver ? OVER_TEXT : ''}`}
                    >
                      {r.pct}%
                    </span>
                    <span
                      className={`text-xs font-mono tabular-nums text-right ${
                        week.loggedDays > 0 && r.avg > r.dailyTarget && !r.moreIsBetter ? OVER_TEXT : MUTED
                      }`}
                    >
                      {r.avg} {r.unit}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${r.title}: ${r.pct}% of weekly target${isOver ? ' (over target)' : ''}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={barWidthPct(r.pct)}
                    className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden"
                  >
                    <div
                      className={`h-full rounded-full ${isOver ? OVER_BAR : r.bar}`}
                      style={{ width: `${barWidthPct(r.pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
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
