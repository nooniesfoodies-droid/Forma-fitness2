import React from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Utensils,
} from 'lucide-react';
import { ProgressRing } from '../components/Charts';
import { getScheduledDayPlan, useApp } from '../context/AppContext';
import {
  calculateRollingWeightAverage,
  getStepTargetForDate,
  round1,
  summarizeDailyNutrition,
  sumWaterMl,
} from '../utils/calculations';

export const DashboardView: React.FC = () => {
  const {
    data,
    selectedDate,
    setActiveSection,
    setIsWorkoutActiveScreen,
    addWaterEntry,
    upsertActivityLog,
    startWorkout,
  } = useApp();

  const { profile, foodLogs, waterLogs, workoutSessions, activeWorkoutDraft, activityLogs, weightLogs } =
    data;

  const dayFoods = foodLogs.filter((f) => f.date === selectedDate);
  const nutrition = summarizeDailyNutrition(dayFoods, profile);

  const dayWater = waterLogs.filter((w) => w.date === selectedDate);
  const waterMl = sumWaterMl(dayWater);
  const waterPct =
    profile.waterTargetMl > 0
      ? Math.min(100, Math.round((waterMl / profile.waterTargetMl) * 100))
      : 0;

  const dayActivity = activityLogs.find((a) => a.date === selectedDate);
  const stepsToday = dayActivity?.steps ?? 0;
  const stepPhase = getStepTargetForDate(profile.startDate, selectedDate, profile.stepTargetOverride);
  const stepPct = Math.min(100, Math.round((stepsToday / stepPhase.activeTarget) * 100));

  const sortedWeights = [...weightLogs].sort((a, b) => a.date.localeCompare(b.date));
  const weightsUpToDate = sortedWeights.filter((w) => w.date <= selectedDate);
  const latestWeight =
    weightsUpToDate.length > 0
      ? weightsUpToDate[weightsUpToDate.length - 1].weightKg
      : sortedWeights.length > 0
      ? sortedWeights[sortedWeights.length - 1].weightKg
      : profile.startWeightKg;
  const sevenDayAvg = calculateRollingWeightAverage(sortedWeights, selectedDate, 7) ?? latestWeight;
  const totalLost = round1(profile.startWeightKg - sevenDayAvg);
  const goalMid = round1((profile.targetWeightMinKg + profile.targetWeightMaxKg) / 2);
  const remainingKg = round1(Math.max(0, sevenDayAvg - goalMid));

  const scheduledPlan = getScheduledDayPlan(selectedDate);
  const completedSessionToday = workoutSessions.find(
    (s) => s.date === selectedDate && s.status === 'completed',
  );
  const hasDraftToday = Boolean(activeWorkoutDraft);

  // 4 Transparent Daily Pillars
  const pillars = [
    {
      label: 'Workout',
      done: scheduledPlan.isRestDay ? true : Boolean(completedSessionToday),
      detail: scheduledPlan.isRestDay
        ? 'Scheduled rest day'
        : completedSessionToday
        ? `${scheduledPlan.title} completed`
        : hasDraftToday
        ? 'In progress'
        : `${scheduledPlan.title} pending`,
    },
    {
      label: 'Nutrition',
      done: nutrition.consumed.calories > 0 && nutrition.consumed.proteinG >= profile.proteinTargetG * 0.85,
      detail: `${nutrition.consumed.calories} / ${profile.calorieTarget} kcal`,
    },
    {
      label: 'Hydration',
      done: waterMl >= profile.waterTargetMl,
      detail: `${waterMl.toLocaleString()} / ${profile.waterTargetMl.toLocaleString()} ml`,
    },
    {
      label: 'Daily Steps',
      done: stepsToday >= stepPhase.activeTarget,
      detail: `${stepsToday.toLocaleString()} / ${stepPhase.activeTarget.toLocaleString()}`,
    },
  ];
  const pillarsDoneCount = pillars.filter((p) => p.done).length;

  return (
    <div className="space-y-6">
      {/* Top Hero Overview: Today's Workout Anchor + Daily Completion */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] flex items-center gap-2">
              <span>{scheduledPlan.day}</span>
              <span aria-hidden="true">·</span>
              <span>Week {stepPhase.weekNumber} of 26</span>
              <span aria-hidden="true">·</span>
              <span>
                {completedSessionToday
                  ? 'Completed'
                  : hasDraftToday
                  ? 'In Progress'
                  : scheduledPlan.isRestDay
                  ? 'Active Recovery'
                  : 'Scheduled'}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              {scheduledPlan.title}
            </h2>
            <p className="text-sm text-[#525866] dark:text-[#A1A7B3]">
              {scheduledPlan.isRestDay
                ? scheduledPlan.focus
                : `${scheduledPlan.focus} · ${scheduledPlan.exercises.length} exercises · ~${scheduledPlan.estimatedMinutes} min`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {hasDraftToday ? (
              <button
                type="button"
                onClick={() => {
                  setActiveSection('workout');
                  setIsWorkoutActiveScreen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#C98A55] px-5 py-3 text-sm font-semibold text-white hover:opacity-95 transition-opacity min-h-[44px]"
              >
                <Flame className="w-4 h-4" />
                Resume Active Workout
              </button>
            ) : completedSessionToday ? (
              <button
                type="button"
                onClick={() => setActiveSection('workout')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2E6F5E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#24594B] transition-colors min-h-[44px]"
              >
                <CheckCircle2 className="w-4 h-4" />
                View Completed Workout
              </button>
            ) : scheduledPlan.isRestDay ? (
              <button
                type="button"
                onClick={() => setActiveSection('activity')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2E6F5E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#24594B] transition-colors min-h-[44px]"
              >
                <Activity className="w-4 h-4" />
                Log Recovery Walk &amp; Steps
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startWorkout(scheduledPlan.day)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2E6F5E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#24594B] transition-colors min-h-[44px]"
              >
                <Dumbbell className="w-4 h-4" />
                Start Today&apos;s Workout
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveSection('workout')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-3 text-sm font-medium text-[#18191B] dark:text-[#F3F4F6] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] transition-colors min-h-[44px]"
            >
              Weekly Split
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Daily Completion Checklist */}
        <section className="lg:col-span-5 rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Daily Checklist</h3>
            <span className="text-xs font-mono tabular-nums text-[#2E6F5E] dark:text-[#4BA38B] font-medium">
              {pillarsDoneCount} / 4 complete
            </span>
          </div>
          <div className="divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
            {pillars.map((pillar) => (
              <div key={pillar.label} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      pillar.done
                        ? 'text-[#2E6F5E] dark:text-[#4BA38B]'
                        : 'text-[#D1CEC7] dark:text-[#3A404D]'
                    }`}
                  />
                  <span className="text-sm font-medium truncate">{pillar.label}</span>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap">
                  {pillar.detail}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Core Daily Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Nutrition & Macros Card */}
        <section className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold">Calories &amp; Macros</h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {nutrition.remaining.calories >= 0
                  ? `${nutrition.remaining.calories} kcal remaining`
                  : `${Math.abs(nutrition.remaining.calories)} kcal over target`}{' '}
                · Initial estimate (editable in Settings)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('nutrition')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2E6F5E]/10 dark:bg-[#4BA38B]/15 text-[#2E6F5E] dark:text-[#4BA38B] px-3 py-2 text-xs font-semibold hover:bg-[#2E6F5E]/20 transition-colors min-h-[40px]"
            >
              <Utensils className="w-3.5 h-3.5" />
              Log Food
            </button>
          </div>

          <div className="flex items-center gap-5">
            <ProgressRing
              percent={nutrition.percentCalories}
              size={104}
              label={`${nutrition.consumed.calories}`}
              sublabel={`/ ${profile.calorieTarget} kcal`}
            />

            <div className="flex-1 space-y-3 min-w-0">
              {[
                {
                  name: 'Protein',
                  val: nutrition.consumed.proteinG,
                  target: profile.proteinTargetG,
                  pct: nutrition.percentProtein,
                  bar: 'bg-[#2E6F5E] dark:bg-[#4BA38B]',
                },
                {
                  name: 'Carbs',
                  val: nutrition.consumed.carbsG,
                  target: profile.carbsTargetG,
                  pct: nutrition.percentCarbs,
                  bar: 'bg-[#C98A55]',
                },
                {
                  name: 'Fat',
                  val: nutrition.consumed.fatG,
                  target: profile.fatTargetG,
                  pct: nutrition.percentFat,
                  bar: 'bg-[#7A6B8E]',
                },
              ].map((m) => (
                <div key={m.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium">{m.name}</span>
                    <span className="font-mono tabular-nums text-[#525866] dark:text-[#A1A7B3]">
                      {m.val}g / {m.target}g
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${m.bar} transition-all duration-300`}
                      style={{ width: `${m.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Water Intake Quick Tracker Card (accessible directly from dashboard) */}
        <section className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold">Water Intake</h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {Math.max(0, profile.waterTargetMl - waterMl).toLocaleString()} ml remaining today
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('water')}
              className="text-xs font-medium text-[#2E6F5E] dark:text-[#4BA38B] hover:underline min-h-[40px] px-2"
            >
              Details
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums">
                {waterMl.toLocaleString()} <span className="text-sm font-normal text-[#6B7280]">ml</span>
              </span>
              <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                Target {profile.waterTargetMl.toLocaleString()} ml ({waterPct}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#3A7CA5] transition-all duration-300"
                style={{ width: `${waterPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            {[250, 330, 500].map((ml) => (
              <button
                key={ml}
                type="button"
                onClick={() => addWaterEntry(ml, selectedDate)}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] py-2.5 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] transition-colors min-h-[44px]"
              >
                <Droplets className="w-3.5 h-3.5 text-[#3A7CA5]" />+{ml} ml
              </button>
            ))}
          </div>
        </section>

        {/* Daily Steps & Activity Card */}
        <section className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold">Steps &amp; Daily Activity</h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {stepPhase.phaseLabel} target ({stepPhase.rangeLabel})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('activity')}
              className="text-xs font-medium text-[#2E6F5E] dark:text-[#4BA38B] hover:underline min-h-[40px] px-2"
            >
              Open Log
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums">
                {stepsToday.toLocaleString()}
              </span>
              <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                / {stepPhase.activeTarget.toLocaleString()} steps ({stepPct}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#2E6F5E] dark:bg-[#4BA38B] transition-all duration-300"
                style={{ width: `${stepPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                upsertActivityLog(selectedDate, { steps: stepsToday + 1000 })
              }
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] py-2.5 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] transition-colors min-h-[44px]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add 1,000 Steps
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('activity')}
              className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-2.5 text-xs font-medium hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] transition-colors min-h-[44px]"
            >
              Edit
            </button>
          </div>
        </section>

        {/* Weight & Transformation Progress Card */}
        <section className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold">Weight &amp; Transformation</h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                7-day rolling average assesses fat loss without daily noise
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('weight')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-medium hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[40px]"
            >
              <Scale className="w-3.5 h-3.5" />
              Weigh-In
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-1">
            <div>
              <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">7-Day Avg</div>
              <div className="text-xl font-bold font-mono tabular-nums mt-0.5">
                {sevenDayAvg} kg
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Lost So Far</div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#2E6F5E] dark:text-[#4BA38B] mt-0.5">
                {totalLost >= 0 ? `-${totalLost}` : `+${Math.abs(totalLost)}`} kg
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">To Goal</div>
              <div className="text-xl font-bold font-mono tabular-nums mt-0.5">
                {remainingKg} kg
              </div>
            </div>
          </div>

          <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] flex items-center justify-between border-t border-[#E6E3DD] dark:border-[#262A34] pt-3">
            <span>Start: {profile.startWeightKg} kg</span>
            <span>Latest: {latestWeight} kg</span>
            <span>Target: {profile.targetWeightMinKg}–{profile.targetWeightMaxKg} kg</span>
          </div>
        </section>
      </div>
    </div>
  );
};
