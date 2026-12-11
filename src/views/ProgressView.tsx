import React, { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Dumbbell, Maximize2, Scale, Trash2 } from 'lucide-react';
import { SimpleBarChart, WeightTrendChart } from '../components/Charts';
import { ExerciseIllustration } from '../components/ExerciseIllustration';
import { useApp } from '../context/AppContext';
import { WEEKLY_WORKOUT_SPLIT } from '../data/workoutProgram';
import { findCatalogExerciseById } from '../utils/exerciseLibrary';
import {
  addDaysISO,
  buildWeightTrendSeries,
  calculateRollingWeightAverage,
  calculateTransformationStats,
  daysBetweenISO,
  formatTargetWeightLabel,
  round1,
  summarizeDailyNutrition,
} from '../utils/calculations';

const SIX_MONTH_MILESTONES = [
  { month: 'Month 1', targetKg: '63.0 kg', steps: '4,500–5,500', focus: 'Routine consistency, high-protein habits, learning clean compound form' },
  { month: 'Month 2', targetKg: '61.0 kg', steps: '6,000–7,000', focus: 'First upper-body weight progressions & steady deficit' },
  { month: 'Month 3', targetKg: '59.0 kg', steps: '7,000–8,000', focus: 'Mid-point measurement check, core endurance & conditioning' },
  { month: 'Month 4', targetKg: '57.0 kg', steps: '8,000–9,000', focus: 'Cardio interval pace increase & glute/thigh strength retention' },
  { month: 'Month 5', targetKg: '55.0 kg', steps: '8,500–10,000', focus: 'Upper-body definition & shoulder/back strength PRs' },
  { month: 'Month 6', targetKg: '52.0–53.0 kg', steps: '8,500–10,000', focus: 'Target weight reached & smooth transition to maintenance' },
];

export const ProgressView: React.FC = () => {
  const {
    data,
    todayIso,
    selectedDate,
    upsertWeightLog,
    deleteWeightLog,
    openExerciseDetail,
    comprehensivePlan,
    trendWeightInfo,
  } = useApp();
  const { profile, foodLogs, waterLogs, workoutSessions, activityLogs, weightLogs } = data;

  const [weighDate, setWeighDate] = useState(selectedDate);
  const existingForDate = useMemo(
    () => weightLogs.find((w) => w.date === weighDate),
    [weightLogs, weighDate],
  );
  const [weighInput, setWeighInput] = useState(
    existingForDate ? String(existingForDate.weightKg) : '',
  );
  const [weighNote, setWeighNote] = useState(existingForDate?.note ?? '');
  const [weighSavedMsg, setWeighSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setWeighDate(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    if (existingForDate) {
      setWeighInput(String(existingForDate.weightKg));
      setWeighNote(existingForDate.note ?? '');
    } else {
      setWeighInput('');
      setWeighNote('');
    }
  }, [existingForDate, weighDate]);

  const handleQuickWeighIn = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(weighInput);
    if (!Number.isFinite(val) || val < 30 || val > 220) return;
    upsertWeightLog(weighDate, val, weighNote.trim() || undefined);
    setWeighSavedMsg(`Saved ${round1(val)} kg for ${weighDate}`);
    window.setTimeout(() => setWeighSavedMsg(null), 2500);
  };

  const stats = useMemo(
    () =>
      calculateTransformationStats({
        profile,
        todayIso,
        foodLogs,
        waterLogs,
        sessions: workoutSessions,
        activityLogs,
        weightLogs,
      }),
    [profile, todayIso, foodLogs, waterLogs, workoutSessions, activityLogs, weightLogs],
  );

  // All strength exercises (compound & isolation) for progression selector
  const resistanceExercises = useMemo(() => {
    const seen = new Set<string>();
    const list = [];
    for (const dayPlan of WEEKLY_WORKOUT_SPLIT) {
      for (const ex of dayPlan.exercises) {
        if ((ex.category === 'compound' || ex.category === 'isolation') && !seen.has(ex.id)) {
          seen.add(ex.id);
          list.push(ex);
        }
      }
    }
    return list;
  }, []);
  const [selectedExId, setSelectedExId] = useState(
    resistanceExercises[0]?.id ?? 'barbell-bent-over-row',
  );

  const sortedWeights = useMemo(
    () => [...weightLogs].sort((a, b) => a.date.localeCompare(b.date)),
    [weightLogs],
  );
  const weightPoints = useMemo(
    () => buildWeightTrendSeries(sortedWeights, profile.startWeightKg),
    [sortedWeights, profile.startWeightKg],
  );

  const weeklyCaloriesData = useMemo(() => {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = addDaysISO(todayIso, -i);
      const entries = foodLogs.filter((f) => f.date === d);
      const cal = summarizeDailyNutrition(entries, profile).consumed.calories;
      out.push({ label: d.slice(5), value: cal });
    }
    return out;
  }, [foodLogs, profile, todayIso]);

  const weeklyStepsData = useMemo(() => {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = addDaysISO(todayIso, -i);
      const act = activityLogs.find((a) => a.date === d);
      out.push({ label: d.slice(5), value: act?.steps ?? 0 });
    }
    return out;
  }, [activityLogs, todayIso]);

  // Personal Records across lifts
  const personalRecords = useMemo(() => {
    const prMap = new Map<
      string,
      { exerciseId: string; name: string; maxWeightKg: number; bestReps: number; date: string }
    >();
    for (const session of workoutSessions) {
      if (session.status !== 'completed') continue;
      for (const ex of session.exercises) {
        if (ex.skipped) continue;
        for (const s of ex.sets) {
          if (!s.completed || s.weightKg <= 0) continue;
          const prev = prMap.get(ex.exerciseId);
          if (
            !prev ||
            s.weightKg > prev.maxWeightKg ||
            (s.weightKg === prev.maxWeightKg && s.reps > prev.bestReps)
          ) {
            prMap.set(ex.exerciseId, {
              exerciseId: ex.exerciseId,
              name: ex.exerciseName,
              maxWeightKg: s.weightKg,
              bestReps: s.reps,
              date: session.date,
            });
          }
        }
      }
    }
    return Array.from(prMap.values());
  }, [workoutSessions]);

  // Selected exercise progression over sessions
  const exerciseProgressionData = useMemo(() => {
    const completed = [...workoutSessions]
      .filter((s) => s.status === 'completed')
      .sort((a, b) => a.date.localeCompare(b.date));
    const points = [];
    for (const s of completed) {
      const match = s.exercises.find((e) => e.exerciseId === selectedExId && !e.skipped);
      if (!match) continue;
      const doneSets = match.sets.filter((st) => st.completed);
      if (doneSets.length === 0) continue;
      const topWeight = Math.max(...doneSets.map((st) => st.weightKg));
      points.push({ label: s.date.slice(5), value: topWeight });
    }
    return points;
  }, [workoutSessions, selectedExId]);

  const currentMonthIdx = Math.min(
    5,
    Math.max(0, Math.floor(Math.max(0, daysBetweenISO(profile.startDate, todayIso)) / 30)),
  );
  const totalGoalSpan = Math.max(1, round1(profile.startWeightKg - stats.goalMidpoint));
  const weightProgressPct = Math.max(
    0,
    Math.min(100, Math.round((stats.totalWeightLost / totalGoalSpan) * 100)),
  );

  return (
    <div className="space-y-6">
      {/* Top 6-Month Transformation Summary */}
      <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold">Six-Month Transformation Overview</h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Started {profile.startDate} at {profile.startWeightKg} kg · Target {formatTargetWeightLabel(profile)}
            </p>
          </div>
          <span className="text-sm font-mono font-semibold text-[#2E6F5E] dark:text-[#4BA38B]">
            {weightProgressPct}% of target weight loss
          </span>
        </div>

        <div className="h-3 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#2E6F5E] dark:bg-[#4BA38B] transition-all duration-300"
            style={{ width: `${weightProgressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          <div>
            <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Starting → Trend Weight</div>
            <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
              {profile.startWeightKg} → {stats.trendWeightKg} kg
            </div>
          </div>
          <div>
            <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Total Lost (Trend)</div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#2E6F5E] dark:text-[#4BA38B] mt-0.5">
              {stats.totalWeightLost >= 0 ? `-${stats.totalWeightLost}` : `+${Math.abs(stats.totalWeightLost)}`} kg
            </div>
          </div>
          <div>
            <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Avg Daily Nutrition</div>
            <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
              {stats.avgDailyCalories} kcal · {stats.avgDailyProtein}g P
            </div>
          </div>
          <div>
            <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Workouts &amp; Avg Water</div>
            <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
              {stats.workoutsCompletedCount} sessions · {stats.avgDailyWaterMl} ml
            </div>
          </div>
        </div>

        {/* Realistic Simulation Projection Summary */}
        <div className="rounded-2xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold">
              Realistic 6-Month Projection (Adapting BMR/TDEE)
            </span>
            <span className="text-xs font-mono font-semibold text-[#2E6F5E] dark:text-[#4BA38B]">
              {comprehensivePlan.timeframe.sixMonthStatusLabel}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <div className="text-[#6B7280] dark:text-[#9CA3AF]">Projected at 6 Months</div>
              <div className="font-mono font-bold text-sm mt-0.5">
                {comprehensivePlan.timeframe.projectedWeightAt6MonthsKg} kg
              </div>
            </div>
            <div>
              <div className="text-[#6B7280] dark:text-[#9CA3AF]">Target Date Range</div>
              <div className="font-mono font-bold text-sm mt-0.5">
                {comprehensivePlan.timeframe.optimisticDateIso && comprehensivePlan.timeframe.conservativeDateIso
                  ? `${comprehensivePlan.timeframe.optimisticDateIso} – ${comprehensivePlan.timeframe.conservativeDateIso}`
                  : 'Target / Ongoing'}
              </div>
            </div>
            <div>
              <div className="text-[#6B7280] dark:text-[#9CA3AF]">Simulated Rate</div>
              <div className="font-mono font-bold text-sm mt-0.5">
                {comprehensivePlan.timeframe.weeklyRatePct}%/wk (~{comprehensivePlan.timeframe.weeklyRateKg} kg/wk)
              </div>
            </div>
          </div>
          <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
            {comprehensivePlan.timeframe.approximationNote}
          </p>
        </div>
      </section>

      {/* Transparent Consistency Breakdown (with explicit formulas) */}
      <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4">
        <div>
          <h3 className="text-base font-semibold">Consistency Metrics</h3>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Calculated strictly from your logged entries—never arbitrary scores.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Training Consistency',
              pct: stats.trainingConsistencyPct,
              formula: `${stats.workoutsCompletedCount} completed ÷ ${stats.scheduledTrainingDays} scheduled training days`,
            },
            {
              title: 'Nutrition Consistency',
              pct: stats.nutritionConsistencyPct,
              formula: `Days within 85–112% kcal & ≥90% protein ÷ ${stats.loggedFoodDaysCount} logged days`,
            },
            {
              title: 'Hydration Consistency',
              pct: stats.hydrationConsistencyPct,
              formula: `${stats.waterTargetDays} days reaching ${profile.waterTargetMl} ml ÷ ${stats.waterLoggedDaysCount} logged days`,
            },
            {
              title: 'Activity Consistency',
              pct: stats.activityConsistencyPct,
              formula: `${stats.stepGoalHitDays} days reaching step phase goal ÷ ${stats.activityLoggedDaysCount} logged days`,
            },
          ].map((c) => (
            <div key={c.title} className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] p-4 space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold">{c.title}</span>
                <span className="text-lg font-bold font-mono tabular-nums text-[#2E6F5E] dark:text-[#4BA38B]">
                  {c.pct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden">
                <div className="h-full rounded-full bg-[#2E6F5E] dark:bg-[#4BA38B]" style={{ width: `${c.pct}%` }} />
              </div>
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] leading-snug">
                {c.formula}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Daily Weigh-In Tracker + Weight Trend & Weekly Calories */}
      <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
              Daily Weigh-In &amp; Weight Trend
            </h3>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Log your morning weight to update your smoothed EMA trend line. Daily swings of 1–2 kg from water, salt, and the menstrual cycle are normal.
            </p>
          </div>
          {weighSavedMsg && (
            <span className="text-xs font-medium text-[#2E6F5E] dark:text-[#4BA38B]">
              {weighSavedMsg}
            </span>
          )}
        </div>

        <form
          onSubmit={handleQuickWeighIn}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3.5"
        >
          <div className="sm:col-span-3">
            <label htmlFor="progress-weigh-date" className="block text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">
              Weigh-In Date
            </label>
            <input
              id="progress-weigh-date"
              type="date"
              value={weighDate}
              onChange={(e) => e.target.value && setWeighDate(e.target.value)}
              className="w-full rounded-lg border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-2.5 py-2 text-xs font-mono min-h-[40px]"
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="progress-weigh-kg" className="block text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">
              Weight (kg)
            </label>
            <input
              id="progress-weigh-kg"
              type="number"
              step="0.1"
              min="30"
              max="220"
              required
              placeholder={String(stats.latestWeight || 64.0)}
              value={weighInput}
              onChange={(e) => setWeighInput(e.target.value)}
              className="w-full rounded-lg border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-2.5 py-2 text-xs font-mono tabular-nums min-h-[40px]"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="progress-weigh-note" className="block text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">
              Note (optional)
            </label>
            <input
              id="progress-weigh-note"
              type="text"
              placeholder="e.g. Morning fasted"
              value={weighNote}
              onChange={(e) => setWeighNote(e.target.value)}
              className="w-full rounded-lg border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-2.5 py-2 text-xs min-h-[40px]"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full min-h-[40px] rounded-lg bg-[#2E6F5E] text-white text-xs font-semibold hover:bg-[#24594B] transition-colors px-3"
            >
              {existingForDate ? 'Update Weight' : 'Log Weight'}
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7">
            <WeightTrendChart
              points={weightPoints}
              goalMidKg={stats.goalMidpoint}
              trendMethod={trendWeightInfo.method}
            />
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold">Recent Daily Weigh-Ins</h4>
              <span className="text-[11px] font-mono text-[#6B7280] dark:text-[#9CA3AF]">
                {sortedWeights.length} total
              </span>
            </div>
            {sortedWeights.length === 0 ? (
              <p className="text-xs text-[#6B7280] py-4">No weigh-ins logged yet.</p>
            ) : (
              <div className="divide-y divide-[#E6E3DD] dark:divide-[#262A34] max-h-56 overflow-y-auto">
                {[...sortedWeights]
                  .reverse()
                  .slice(0, 14)
                  .map((entry) => {
                    const avg = calculateRollingWeightAverage(sortedWeights, entry.date, 7);
                    return (
                      <div
                        key={entry.id}
                        className="py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-mono tabular-nums font-medium">
                            {entry.date} · <span className="text-[#18191B] dark:text-white font-semibold">{entry.weightKg} kg</span>
                          </div>
                          <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] truncate">
                            7d avg {avg ?? entry.weightKg} kg{entry.note ? ` · ${entry.note}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Delete weigh-in for ${entry.date}`}
                          onClick={() => deleteWeightLog(entry.id)}
                          className="p-1.5 text-[#6B7280] hover:text-red-600 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-3">
        <h3 className="text-base font-semibold">Weekly Calories (Last 7 Days)</h3>
        <SimpleBarChart
          data={weeklyCaloriesData}
          unit="kcal"
          targetValue={profile.calorieTarget}
        />
      </section>

      {/* Strength Progression & Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
              Strength Progression
            </h3>
            <div className="flex items-center gap-2">
              <select
                aria-label="Select exercise for strength progression chart"
                value={selectedExId}
                onChange={(e) => setSelectedExId(e.target.value)}
                className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-1.5 text-xs"
              >
                {resistanceExercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => openExerciseDetail(selectedExId)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-2.5 py-1.5 text-xs font-medium hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115] shrink-0"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#2E6F5E] dark:text-[#4BA38B]" />
                Guide
              </button>
            </div>
          </div>
          {(() => {
            const selectedCatalog = findCatalogExerciseById(selectedExId);
            if (!selectedCatalog) return null;
            return (
              <div className="flex items-center gap-3 rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-2.5">
                <div className="w-24 shrink-0">
                  <ExerciseIllustration
                    exerciseId={selectedCatalog.id}
                    exerciseName={selectedCatalog.name}
                    primaryMuscles={selectedCatalog.primaryMuscles}
                    secondaryMuscles={selectedCatalog.secondaryMuscles}
                    thumbnail
                  />
                </div>
                <div className="min-w-0 text-xs">
                  <div className="font-semibold truncate">{selectedCatalog.name}</div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] truncate">
                    {selectedCatalog.equipment}
                  </div>
                </div>
              </div>
            );
          })()}
          <SimpleBarChart data={exerciseProgressionData} unit="kg" />
        </section>

        <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Weekly Steps &amp; Cardio</h3>
            <span className="text-xs font-mono text-[#6B7280] dark:text-[#9CA3AF]">
              Avg {stats.avgDailySteps.toLocaleString()} steps · {stats.cardioSessionsCompleted} cardio sessions
            </span>
          </div>
          <SimpleBarChart data={weeklyStepsData} unit="steps" />
        </section>
      </div>

      {/* Personal Records & 6-Month Roadmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-3">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <Award className="w-4 h-4 text-[#C98A55]" />
            Personal Records (PRs)
          </h3>
          {personalRecords.length === 0 ? (
            <p className="text-xs text-[#6B7280]">Complete workouts to record your personal bests.</p>
          ) : (
            <div className="divide-y divide-[#E6E3DD] dark:divide-[#262A34] max-h-72 overflow-y-auto">
              {personalRecords.map((pr) => {
                const catalog = findCatalogExerciseById(pr.exerciseId);
                return (
                  <div key={pr.exerciseId} className="py-2.5 flex items-center justify-between gap-2.5 text-xs">
                    {catalog && (
                      <div className="w-14 shrink-0">
                        <ExerciseIllustration
                          exerciseId={catalog.id}
                          exerciseName={pr.name}
                          primaryMuscles={catalog.primaryMuscles}
                          secondaryMuscles={catalog.secondaryMuscles}
                          thumbnail
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => openExerciseDetail(pr.exerciseId)}
                      className="flex-1 text-left font-medium truncate hover:text-[#2E6F5E] dark:hover:text-[#4BA38B]"
                    >
                      {pr.name}
                    </button>
                    <span className="font-mono tabular-nums text-[#2E6F5E] dark:text-[#4BA38B] whitespace-nowrap">
                      {pr.maxWeightKg} kg × {pr.bestReps} ({pr.date.slice(5)})
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-7 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-3">
          <h3 className="text-base font-semibold">Six-Month Milestones</h3>
          <div className="divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
            {SIX_MONTH_MILESTONES.map((m, idx) => {
              const active = idx === currentMonthIdx;
              const passed = idx < currentMonthIdx;
              return (
                <div key={m.month} className="py-3 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        passed
                          ? 'text-[#2E6F5E] dark:text-[#4BA38B]'
                          : active
                          ? 'text-[#C98A55]'
                          : 'text-[#D1CEC7] dark:text-[#3A404D]'
                      }`}
                    />
                    <div>
                      <div className="text-xs font-semibold">
                        {m.month} {active ? '· Current Phase' : ''}
                      </div>
                      <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">{m.focus}</p>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums text-xs shrink-0">
                    <div className="font-semibold">{m.targetKg}</div>
                    <div className="text-[#6B7280] dark:text-[#9CA3AF]">{m.steps} steps</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
