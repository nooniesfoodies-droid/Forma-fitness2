import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { addDaysISO, barWidthPct, formatDateISO } from '../utils/calculations';
import {
  summarizeWorkoutDay,
  summarizeWorkoutWeek,
  type WorkoutDayStatus,
} from '../utils/trainingCalendar';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const MUTED = 'text-[#6B7280] dark:text-[#9CA3AF]';
const CARD =
  'rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)]';
const BAR = 'bg-[#2E6F5E] dark:bg-[#4BA38B]';
const RING = 'ring-[#2E6F5E] dark:ring-[#4BA38B]';

const CELL_STYLE: Record<WorkoutDayStatus, string> = {
  none: 'bg-transparent text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]',
  partial: 'bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200',
  done: 'bg-[#2E6F5E]/15 text-[#1E4D41] dark:bg-[#4BA38B]/20 dark:text-[#9FDCC9]',
};

const STATUS_WORD: Record<WorkoutDayStatus, string> = {
  none: 'no workout',
  partial: 'partly done',
  done: 'workout completed',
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
function minutesText(min: number): string {
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m`;
}

const Stat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="min-w-0">
    <div className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">{label}</div>
    <div className="text-lg font-bold font-mono tabular-nums truncate">{value}</div>
  </div>
);

export const WorkoutCalendarBoard: React.FC = () => {
  const { data, selectedDate, setSelectedDate } = useApp();
  const { profile, workoutSessions } = data;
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

  const year = cursorMonth.getFullYear();
  const month = cursorMonth.getMonth();
  const monthLabel = cursorMonth.toLocaleString(undefined, { month: 'long', year: 'numeric' });

  const cells = useMemo(() => {
    const startOffset = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const out: { iso: string | null; day?: number; status: WorkoutDayStatus; sets: number }[] = [];
    for (let i = 0; i < startOffset; i++) out.push({ iso: null, status: 'none', sets: 0 });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = formatDateISO(new Date(year, month, d));
      const s = summarizeWorkoutDay(workoutSessions, iso);
      out.push({ iso, day: d, status: s.status, sets: s.setsDone });
    }
    return out;
  }, [year, month, workoutSessions]);

  const monthDone = cells.filter((c) => c.status === 'done').length;
  const monthPartial = cells.filter((c) => c.status === 'partial').length;

  const day = useMemo(() => summarizeWorkoutDay(workoutSessions, selectedDate), [workoutSessions, selectedDate]);
  const week = useMemo(
    () => summarizeWorkoutWeek(workoutSessions, profile, selectedDate),
    [workoutSessions, profile, selectedDate],
  );

  const maxSets = Math.max(...week.days.map((d) => d.setsDone), 1);
  const weekInProgress = week.weekStart <= todayIso && todayIso <= week.weekEnd;
  const daySetsPct = day.setsTotal > 0 ? Math.round((day.setsDone / day.setsTotal) * 100) : 0;
  const plannedPct = week.plannedSessions > 0 ? Math.round((week.sessionsCompleted / week.plannedSessions) * 100) : 0;

  return (
    <div className="space-y-5">
      <section className={`${CARD} p-4 sm:p-5 space-y-4`} aria-label="Workout calendar">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">{monthLabel}</h2>
            <p className={`text-xs ${MUTED}`}>
              {monthDone} workout{monthDone === 1 ? '' : 's'} done
              {monthPartial > 0 ? ` · ${monthPartial} partial` : ''}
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
                ? `${longDate(c.iso)}: no workout`
                : `${longDate(c.iso)}: ${STATUS_WORD[c.status]}, ${c.sets} sets done`;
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
                {c.status === 'done' && (
                  <span className="mt-1 flex items-center gap-0.5 text-[10px] leading-none font-mono tabular-nums">
                    <Check className="w-2.5 h-2.5" strokeWidth={3} aria-hidden="true" />
                    {c.sets}
                  </span>
                )}
                {c.status === 'partial' && (
                  <span className="mt-1 text-[10px] leading-none font-mono tabular-nums">{c.sets > 0 ? `${c.sets} sets` : 'part'}</span>
                )}
                {isToday && <span aria-hidden="true" className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${BAR}`} />}
              </button>
            );
          })}
        </div>

        <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] ${MUTED}`} aria-label="Colour key">
          {(['partial', 'done'] as const).map((s) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className={`inline-block w-3 h-3 rounded ${CELL_STYLE[s].split(' ').slice(0, 2).join(' ')}`} />
              {s === 'partial' ? 'Partial / unfinished (sets done)' : 'Completed (✓ sets done)'}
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
        <section className={`${CARD} p-4 sm:p-5 space-y-5`} aria-label="Day workout board">
          <div>
            <h3 className="text-base font-semibold">{longDate(selectedDate)}</h3>
            <p className={`text-xs ${MUTED}`}>
              {day.status === 'none' ? 'No workout this day.' : `${day.title} · ${STATUS_WORD[day.status]}`}
            </p>
          </div>

          {day.status !== 'none' && (
            <>
              <div className="grid grid-cols-3 gap-4">
                <Stat label="Duration" value={minutesText(day.durationMinutes)} />
                <Stat label="Sets" value={`${day.setsDone}/${day.setsTotal}`} />
                <Stat label="Volume" value={`${day.volumeKg.toLocaleString()} kg`} />
              </div>
              <div
                role="progressbar"
                aria-label={`${daySetsPct}% of sets completed`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={barWidthPct(daySetsPct)}
                className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden"
              >
                <div className={`h-full rounded-full ${BAR}`} style={{ width: `${barWidthPct(daySetsPct)}%` }} />
              </div>

              <div className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
                {day.exercises.map((ex, i) => (
                  <div key={`${ex.exerciseId}-${i}`} className="px-3 py-2.5 flex items-center justify-between gap-3">
                    <span className={`text-sm font-medium truncate ${ex.skipped ? 'line-through opacity-60' : ''}`}>{ex.name}</span>
                    {ex.skipped ? (
                      <span className="shrink-0 rounded-md bg-amber-100 dark:bg-amber-400/15 text-amber-900 dark:text-amber-200 px-2 py-0.5 text-[11px] font-semibold">
                        Skipped
                      </span>
                    ) : (
                      <span
                        className={`shrink-0 text-xs font-mono tabular-nums font-semibold ${
                          ex.setsDone >= ex.setsTotal ? 'text-[#2E6F5E] dark:text-[#4BA38B]' : MUTED
                        }`}
                        aria-label={`${ex.setsDone} of ${ex.setsTotal} sets done`}
                      >
                        {ex.setsDone}/{ex.setsTotal} sets
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {mode === 'week' && (
        <section className={`${CARD} p-4 sm:p-5 space-y-5`} aria-label="Week workout board">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold">
                Week of {shortDate(week.weekStart)} – {shortDate(week.weekEnd)}
              </h3>
              <p className={`text-xs ${MUTED}`}>
                {week.sessionsCompleted}
                {week.plannedSessions > 0 ? ` of ${week.plannedSessions} planned` : ''} workout
                {week.sessionsCompleted === 1 && week.plannedSessions === 0 ? '' : 's'} completed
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
            <div className={`text-xs font-medium mb-2 ${MUTED}`}>Sets done per day</div>
            <div className="relative h-36">
              <div className="absolute inset-0 grid grid-cols-7 gap-1.5 sm:gap-3 items-end">
                {week.days.map((d, i) => {
                  const selected = d.date === selectedDate;
                  const has = d.status !== 'none';
                  return (
                    <button
                      key={d.date}
                      type="button"
                      aria-pressed={selected}
                      aria-label={
                        has
                          ? `${longDate(d.date)}: ${STATUS_WORD[d.status]}, ${d.setsDone} sets done`
                          : `${longDate(d.date)}: no workout`
                      }
                      onClick={() => setSelectedDate(d.date)}
                      className="h-full flex flex-col items-center justify-end gap-1"
                    >
                      <span className={`text-[10px] font-mono tabular-nums ${MUTED}`}>{has ? d.setsDone : ''}</span>
                      <span
                        className={`w-full max-w-[44px] rounded-t-lg transition-all ${
                          has ? (d.status === 'partial' ? 'bg-amber-400 dark:bg-amber-400/80' : BAR) : 'bg-[#E6E3DD] dark:bg-[#262A34]'
                        } ${selected ? 'ring-2 ring-offset-1 ring-[#18191B] dark:ring-white ring-offset-white dark:ring-offset-[#171A21]' : ''}`}
                        style={{ height: has ? `calc(${Math.max(4, (d.setsDone / maxSets) * 100)}% - 18px)` : '3px' }}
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
            <div className="grid grid-cols-2 gap-4">
              <Stat label="Workouts completed" value={week.plannedSessions > 0 ? `${week.sessionsCompleted} / ${week.plannedSessions}` : String(week.sessionsCompleted)} />
              <Stat label="Sets done" value={String(week.setsDone)} />
              <Stat label="Total volume" value={`${week.volumeKg.toLocaleString()} kg`} />
              <Stat label="Training time" value={minutesText(week.totalMinutes)} />
            </div>
            {week.plannedSessions > 0 && (
              <div
                role="progressbar"
                aria-label={`${plannedPct}% of planned workouts completed`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={barWidthPct(plannedPct)}
                className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden"
              >
                <div className={`h-full rounded-full ${BAR}`} style={{ width: `${barWidthPct(plannedPct)}%` }} />
              </div>
            )}
            <p className={`text-[11px] ${MUTED}`}>
              Planned = your weekly training days setting. Volume counts completed rep-based sets (kg × reps).
              {weekInProgress && ' This week is still in progress.'}
            </p>
          </div>
        </section>
      )}
    </div>
  );
};
