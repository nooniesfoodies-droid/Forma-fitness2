import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ExerciseIllustration } from '../components/ExerciseIllustration';
import { useApp } from '../context/AppContext';
import { findCatalogExerciseById } from '../utils/exerciseLibrary';
import {
  formatDateISO,
  getStepTargetForDate,
  summarizeDailyNutrition,
  sumWaterMl,
} from '../utils/calculations';

export const CalendarView: React.FC = () => {
  const { data, selectedDate, setSelectedDate, todayIso, openExerciseDetail } = useApp();
  const { profile, foodLogs, waterLogs, workoutSessions, activityLogs, weightLogs } = data;

  const [cursorMonth, setCursorMonth] = useState(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, 1);
  });

  const year = cursorMonth.getFullYear();
  const month = cursorMonth.getMonth();
  const monthLabel = cursorMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    // Monday-first grid (0 = Mon ... 6 = Sun)
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { iso: string | null; dayNum?: number; score: number }[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ iso: null, score: 0 });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = formatDateISO(new Date(year, month, d));
      const hasWorkout = workoutSessions.some((s) => s.date === iso && s.status === 'completed');
      const dayFoods = foodLogs.filter((f) => f.date === iso);
      const hasFood = dayFoods.length > 0;
      const waterMl = sumWaterMl(waterLogs.filter((w) => w.date === iso));
      const hasWater = waterMl >= profile.waterTargetMl * 0.8;
      const act = activityLogs.find((a) => a.date === iso);
      const stepGoal = getStepTargetForDate(profile.startDate, iso, profile.stepTargetOverride).activeTarget;
      const hasSteps = (act?.steps ?? 0) >= stepGoal;
      const score = [hasWorkout, hasFood, hasWater, hasSteps].filter(Boolean).length;
      cells.push({ iso, dayNum: d, score });
    }
    return cells;
  }, [year, month, workoutSessions, foodLogs, waterLogs, activityLogs, profile]);

  // Selected day breakdown
  const dayFoods = foodLogs.filter((f) => f.date === selectedDate);
  const dayNut = summarizeDailyNutrition(dayFoods, profile);
  const dayWaterMl = sumWaterMl(waterLogs.filter((w) => w.date === selectedDate));
  const dayWorkout = workoutSessions.find((s) => s.date === selectedDate && s.status === 'completed');
  const dayActivity = activityLogs.find((a) => a.date === selectedDate);
  const dayWeight = weightLogs.find((w) => w.date === selectedDate);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Monthly Heatmap Calendar */}
      <section className="lg:col-span-7 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">{monthLabel}</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setCursorMonth(new Date(year, month - 1, 1))}
              className="p-2 rounded-lg border border-[#E6E3DD] dark:border-[#262A34] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const [y, m] = todayIso.split('-').map(Number);
                setCursorMonth(new Date(y, m - 1, 1));
                setSelectedDate(todayIso);
              }}
              className="px-3 py-1.5 rounded-lg border border-[#E6E3DD] dark:border-[#262A34] text-xs font-medium"
            >
              Today
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setCursorMonth(new Date(year, month + 1, 1))}
              className="p-2 rounded-lg border border-[#E6E3DD] dark:border-[#262A34] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((cell, idx) => {
            if (!cell.iso) {
              return <div key={`empty-${idx}`} className="aspect-square" />;
            }
            const isSelected = cell.iso === selectedDate;
            const bgClass =
              cell.score === 4
                ? 'bg-[#2E6F5E] text-white'
                : cell.score === 3
                ? 'bg-[#2E6F5E]/65 text-white'
                : cell.score === 2
                ? 'bg-[#2E6F5E]/35 text-[#18191B] dark:text-white'
                : cell.score === 1
                ? 'bg-[#2E6F5E]/15 text-[#18191B] dark:text-white'
                : 'bg-[#FAF9F7] dark:bg-[#0F1115] text-[#6B7280] dark:text-[#9CA3AF]';

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedDate(cell.iso!)}
                aria-label={`Select ${cell.iso} (${cell.score} of 4 daily habits completed)`}
                className={`aspect-square rounded-xl font-mono text-xs font-semibold flex items-center justify-center transition-all ${bgClass} ${
                  isSelected ? 'ring-2 ring-[#18191B] dark:ring-white ring-offset-2 dark:ring-offset-[#171A21]' : ''
                }`}
              >
                {cell.dayNum}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
          <span>Daily habits hit (Workout · Food · Water · Steps)</span>
          <div className="flex items-center gap-1">
            <span>0</span>
            <span className="w-3 h-3 rounded bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34]" />
            <span className="w-3 h-3 rounded bg-[#2E6F5E]/25" />
            <span className="w-3 h-3 rounded bg-[#2E6F5E]/60" />
            <span className="w-3 h-3 rounded bg-[#2E6F5E]" />
            <span>4</span>
          </div>
        </div>
      </section>

      {/* Selected Day History Detail */}
      <section className="lg:col-span-5 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4">
        <div>
          <h3 className="text-base font-semibold">Day Summary · {selectedDate}</h3>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Tap any date on the calendar to inspect or edit logs for that day.
          </p>
        </div>

        <div className="divide-y divide-[#E6E3DD] dark:divide-[#262A34] text-sm">
          <div className="py-3 flex justify-between">
            <span className="text-[#6B7280] dark:text-[#9CA3AF]">Morning Weight</span>
            <span className="font-mono font-semibold tabular-nums">
              {dayWeight ? `${dayWeight.weightKg} kg` : 'Not logged'}
            </span>
          </div>
          <div className="py-3 flex justify-between">
            <span className="text-[#6B7280] dark:text-[#9CA3AF]">Nutrition</span>
            <span className="font-mono font-semibold tabular-nums">
              {dayNut.consumed.calories} kcal · {dayNut.consumed.proteinG}g P
            </span>
          </div>
          <div className="py-3 flex justify-between">
            <span className="text-[#6B7280] dark:text-[#9CA3AF]">Water</span>
            <span className="font-mono font-semibold tabular-nums">
              {dayWaterMl.toLocaleString()} ml
            </span>
          </div>
          <div className="py-3 flex justify-between">
            <span className="text-[#6B7280] dark:text-[#9CA3AF]">Steps</span>
            <span className="font-mono font-semibold tabular-nums">
              {(dayActivity?.steps ?? 0).toLocaleString()} steps
            </span>
          </div>
          <div className="py-3 flex justify-between">
            <span className="text-[#6B7280] dark:text-[#9CA3AF]">Workout</span>
            <span className="font-semibold text-[#2E6F5E] dark:text-[#4BA38B]">
              {dayWorkout
                ? `${dayWorkout.workoutTitle} (${Math.round(dayWorkout.elapsedSeconds / 60)} min)`
                : 'None logged'}
            </span>
          </div>
        </div>

        {dayWorkout && dayWorkout.exercises.length > 0 && (
          <div className="pt-2 space-y-2 border-t border-[#E6E3DD] dark:border-[#262A34]">
            <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
              Logged Exercises ({dayWorkout.exercises.filter((e) => !e.skipped).length})
            </h4>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {dayWorkout.exercises
                .filter((e) => !e.skipped)
                .map((ex, idx) => {
                  const targetId = ex.replacedWithId ?? ex.exerciseId;
                  const catalog = findCatalogExerciseById(targetId);
                  const doneCount = ex.sets.filter((s) => s.completed).length;
                  const maxWt = ex.sets.reduce((m, s) => Math.max(m, s.weightKg), 0);
                  return (
                    <div
                      key={`${targetId}-${idx}`}
                      className="flex items-center gap-2.5 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-2"
                    >
                      {catalog && (
                        <div className="w-16 shrink-0">
                          <ExerciseIllustration
                            exerciseId={catalog.id}
                            exerciseName={ex.exerciseName}
                            primaryMuscles={catalog.primaryMuscles}
                            secondaryMuscles={catalog.secondaryMuscles}
                            thumbnail
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => openExerciseDetail(targetId)}
                        className="flex-1 text-left min-w-0"
                      >
                        <div className="text-xs font-semibold truncate hover:text-[#2E6F5E] dark:hover:text-[#4BA38B]">
                          {ex.exerciseName}
                        </div>
                        <div className="text-[11px] font-mono text-[#6B7280] dark:text-[#9CA3AF]">
                          {doneCount}/{ex.sets.length} sets{maxWt > 0 ? ` · top ${maxWt} kg` : ''}
                        </div>
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {dayFoods.length > 0 && (
          <div className="pt-2 space-y-1.5">
            <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
              Meals Logged ({dayFoods.length})
            </h4>
            <ul className="space-y-1 text-xs">
              {dayFoods.map((f) => (
                <li key={f.id} className="flex justify-between gap-2">
                  <span className="truncate">{f.mealType}: {f.name}</span>
                  <span className="font-mono tabular-nums shrink-0">{f.calories} kcal</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
};
