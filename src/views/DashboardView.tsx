import React from 'react';
import {
  Activity,
  ArrowRight,
  CalendarRange,
  CheckCircle2,
  Circle,
  Clock3,
  Droplets,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { ProgressRing } from '../components/Charts';
import { getScheduledDayPlan, useApp } from '../context/AppContext';
import {
  addDaysISO,
  barWidthPct,
  calculateEmaTrendWeight,
  formatTargetWeightLabel,
  getStepTargetForDate,
  round1,
  summarizeDailyNutrition,
  sumWaterMl,
} from '../utils/calculations';
import { extractFirstName, formatReadableDate, getTimeGreeting } from '../utils/recapEngine';

type PillarStatus = 'completed' | 'ongoing' | 'upcoming';

export const DashboardView: React.FC = () => {
  const {
    data,
    selectedDate,
    todayIso,
    setActiveSection,
    setIsWorkoutActiveScreen,
    addWaterEntry,
    upsertActivityLog,
    startWorkout,
    openDailyRecap,
    openWeeklyRecap,
    weeklyCheckIn,
    acceptWeeklyCheckIn,
    dismissWeeklyCheckIn,
    activateMaintenanceWeek,
    endMaintenanceWeek,
    phaseInfo,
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
  const trendForSelected = calculateEmaTrendWeight(
    sortedWeights,
    profile.currentWeightKg || profile.startWeightKg,
    selectedDate,
  );
  const latestWeight = trendForSelected.latestRawWeightKg;
  const emaTrendWeight = trendForSelected.trendWeightKg;
  const totalLost = round1(profile.startWeightKg - emaTrendWeight);
  const goalMid = round1((profile.targetWeightMinKg + profile.targetWeightMaxKg) / 2);
  const remainingKg = round1(Math.max(0, emaTrendWeight - goalMid));

  const scheduledPlan = getScheduledDayPlan(selectedDate, data.scheduleOverrides);
  const completedSessionToday = workoutSessions.find(
    (s) => s.date === selectedDate && s.status === 'completed',
  );
  const hasDraftToday = Boolean(activeWorkoutDraft);

  const workoutStatus: PillarStatus = scheduledPlan.isRestDay
    ? 'completed'
    : completedSessionToday
    ? 'completed'
    : hasDraftToday
    ? 'ongoing'
    : 'upcoming';

  const nutritionStatus: PillarStatus =
    nutrition.consumed.calories > 0 && nutrition.consumed.proteinG >= profile.proteinTargetG * 0.85
      ? 'completed'
      : dayFoods.length > 0
      ? 'ongoing'
      : 'upcoming';

  const waterStatus: PillarStatus =
    waterMl >= profile.waterTargetMl ? 'completed' : waterMl > 0 ? 'ongoing' : 'upcoming';

  const stepsStatus: PillarStatus =
    stepsToday >= stepPhase.activeTarget ? 'completed' : stepsToday > 0 ? 'ongoing' : 'upcoming';

  const pct = (done: number, total: number) =>
    total > 0 ? Math.max(0, Math.min(100, Math.round((done / total) * 100))) : 0;
  const draftSets = activeWorkoutDraft?.session.exercises.flatMap((ex) => (ex.skipped ? [] : ex.sets)) ?? [];
  const workoutPct =
    scheduledPlan.isRestDay || completedSessionToday
      ? 100
      : hasDraftToday
      ? pct(draftSets.filter((x) => x.completed).length, draftSets.length)
      : 0;

  // 4 Transparent Daily Pillars with explicit Completed / Ongoing / Upcoming distinction
  const pillars: {
    label: string;
    status: PillarStatus;
    statusLabel: string;
    detail: string;
    percent: number;
    section: 'workout' | 'nutrition' | 'water' | 'activity';
  }[] = [
    {
      label: 'Workout',
      percent: workoutPct,
      section: 'workout',
      status: workoutStatus,
      statusLabel:
        workoutStatus === 'completed'
          ? 'Completed'
          : workoutStatus === 'ongoing'
          ? 'Ongoing'
          : 'Upcoming',
      detail: scheduledPlan.isRestDay
        ? 'Rest & recovery'
        : completedSessionToday
        ? scheduledPlan.title
        : hasDraftToday
        ? 'Session in progress'
        : scheduledPlan.title,
    },
    {
      label: 'Nutrition',
      percent: pct(nutrition.consumed.calories, profile.calorieTarget),
      section: 'nutrition',
      status: nutritionStatus,
      statusLabel:
        nutritionStatus === 'completed'
          ? 'Completed'
          : nutritionStatus === 'ongoing'
          ? 'Ongoing'
          : 'Upcoming',
      detail: `${nutrition.consumed.calories} / ${profile.calorieTarget} kcal`,
    },
    {
      label: 'Hydration',
      percent: pct(waterMl, profile.waterTargetMl),
      section: 'water',
      status: waterStatus,
      statusLabel:
        waterStatus === 'completed'
          ? 'Completed'
          : waterStatus === 'ongoing'
          ? 'Ongoing'
          : 'Upcoming',
      detail: `${waterMl.toLocaleString()} / ${profile.waterTargetMl.toLocaleString()} ml`,
    },
    {
      label: 'Daily Steps',
      percent: pct(stepsToday, stepPhase.activeTarget),
      section: 'activity',
      status: stepsStatus,
      statusLabel:
        stepsStatus === 'completed'
          ? 'Completed'
          : stepsStatus === 'ongoing'
          ? 'Ongoing'
          : 'Upcoming',
      detail: `${stepsToday.toLocaleString()} / ${stepPhase.activeTarget.toLocaleString()}`,
    },
  ];
  const pillarsDoneCount = pillars.filter((p) => p.status === 'completed').length;

  const firstName = extractFirstName(profile.name);
  const timeGreeting = getTimeGreeting();
  const personalizedGreeting =
    firstName === 'there' ? `${timeGreeting}.` : `${timeGreeting}, ${firstName}.`;

  return (
    <div className="space-y-6">
      {/* Personalized Greeting & Recap Quick Access */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
            {formatReadableDate(selectedDate)} · Week {phaseInfo.weekNumber}
            {phaseInfo.isDeloadWeek ? ' · Deload' : ''}
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18191B] dark:text-[#F3F4F6]">
            {personalizedGreeting}
          </h2>
          <p className="text-sm text-[#525866] dark:text-[#A1A7B3]">
            {profile.name} · Target {formatTargetWeightLabel(profile)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openDailyRecap()}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-[#18191B] dark:bg-white text-white dark:text-[#18191B] px-4 py-2.5 text-xs font-semibold hover:opacity-90 transition-opacity min-h-[44px] whitespace-nowrap shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Replay Daily Recap
          </button>
          <button
            type="button"
            onClick={() => openWeeklyRecap()}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-4 py-2.5 text-xs font-semibold text-[#18191B] dark:text-[#F3F4F6] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] transition-colors min-h-[44px] whitespace-nowrap"
          >
            <CalendarRange className="w-3.5 h-3.5 text-[#2E6F5E] dark:text-[#4BA38B]" />
            Weekly Review
          </button>
        </div>
      </section>

      {/* Maintenance Week Indicator / Planned Break Prompt */}
      {weeklyCheckIn.isMaintenanceWeekActive && (
        <section
          aria-label="Maintenance week"
          className="rounded-2xl border border-[#2E6F5E]/40 bg-[#2E6F5E]/10 dark:bg-[#4BA38B]/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#2E6F5E] dark:text-[#4BA38B]">
              Maintenance week active
            </div>
            <p className="text-xs text-[#525866] dark:text-[#A1A7B3]">
              Deficit is paused for 7 days at your adaptive TDEE ({profile.calorieTarget} kcal/day) to support recovery and hormones.
            </p>
          </div>
          <button
            type="button"
            onClick={endMaintenanceWeek}
            className="rounded-xl border border-[#2E6F5E]/40 px-3.5 py-2 text-xs font-semibold text-[#2E6F5E] dark:text-[#4BA38B] hover:bg-white/60 dark:hover:bg-[#171A21] shrink-0 min-h-[40px]"
          >
            Resume Deficit
          </button>
        </section>
      )}

      {!weeklyCheckIn.isMaintenanceWeekActive && weeklyCheckIn.shouldOfferMaintenanceWeek && (
        <section className="rounded-2xl border border-[#C98A55]/40 bg-[#C98A55]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-[#9A5B25] dark:text-[#F0B984]">
              Planned Maintenance Week Ready (10 Dieting Weeks Completed)
            </div>
            <p className="text-xs text-[#525866] dark:text-[#A1A7B3]">
              Take 1 week at maintenance calories to ease diet fatigue; your projection automatically adjusts +1 week.
            </p>
          </div>
          <button
            type="button"
            onClick={activateMaintenanceWeek}
            className="rounded-xl bg-[#2E6F5E] text-white px-4 py-2 text-xs font-semibold hover:bg-[#24594B] shrink-0 min-h-[40px]"
          >
            Start Maintenance Week
          </button>
        </section>
      )}

      {/* Calm Low-Intake Support Notice */}
      {weeklyCheckIn.lowIntakeBelowFloor && weeklyCheckIn.lowIntakeMessage && (
        <section
          role="status"
          className="rounded-2xl border border-amber-300/60 dark:border-amber-700/50 bg-amber-50/70 dark:bg-amber-950/20 p-4 text-xs text-amber-900 dark:text-amber-200"
        >
          {weeklyCheckIn.lowIntakeMessage}
        </section>
      )}

      {/* Weekly Check-In Card */}
      {(weeklyCheckIn.isDue || (profile.lastCheckInDate && profile.lastCheckInDate >= addDaysISO(todayIso, -1))) && (
        <section
          aria-label="Weekly check-in"
          className="rounded-3xl border border-[#2E6F5E]/35 dark:border-[#4BA38B]/35 bg-white dark:bg-[#171A21] p-5 space-y-3 shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)]"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold">Weekly check-in</h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {weeklyCheckIn.reason}
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-[#2E6F5E] dark:text-[#4BA38B] shrink-0">
              {weeklyCheckIn.adjustmentKcal > 0
                ? `+${weeklyCheckIn.adjustmentKcal} kcal suggested`
                : weeklyCheckIn.adjustmentKcal < 0
                ? `${weeklyCheckIn.adjustmentKcal} kcal suggested`
                : 'Hold calories steady'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3">
              <div className="text-[#6B7280] dark:text-[#9CA3AF]">Trend Weight Change</div>
              <div className="font-mono font-bold text-sm mt-0.5">
                {weeklyCheckIn.weeklyDeltaKg >= 0 ? `+${weeklyCheckIn.weeklyDeltaKg}` : weeklyCheckIn.weeklyDeltaKg} kg (
                {weeklyCheckIn.weeklyLossPct}%/wk)
              </div>
            </div>
            <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3">
              <div className="text-[#6B7280] dark:text-[#9CA3AF]">7-Day Avg Intake</div>
              <div className="font-mono font-bold text-sm mt-0.5">
                {weeklyCheckIn.avgDailyCalories7d > 0 ? `${weeklyCheckIn.avgDailyCalories7d} kcal` : '—'}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3">
              <div className="text-[#6B7280] dark:text-[#9CA3AF]">7-Day Avg Protein</div>
              <div className="font-mono font-bold text-sm mt-0.5">
                {weeklyCheckIn.avgDailyProtein7d > 0 ? `${weeklyCheckIn.avgDailyProtein7d} g` : '—'}
              </div>
            </div>
            <div className="rounded-xl bg-[#2E6F5E]/8 dark:bg-[#4BA38B]/15 border border-[#2E6F5E]/30 p-3">
              <div className="text-[#2E6F5E] dark:text-[#4BA38B] font-medium">Recommended Target</div>
              <div className="font-mono font-bold text-sm mt-0.5">
                {weeklyCheckIn.recommendedCalories} kcal/day
              </div>
            </div>
          </div>

          {weeklyCheckIn.isDue && profile.weeklyCheckInMode === 'ask' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                Accepting updates your calorie target and recalculates protein, fat, and carbs automatically.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={dismissWeeklyCheckIn}
                  className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3.5 py-2 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[40px]"
                >
                  Dismiss
                </button>
                <button
                  type="button"
                  onClick={acceptWeeklyCheckIn}
                  className="rounded-xl bg-[#2E6F5E] text-white px-4 py-2 text-xs font-semibold hover:bg-[#24594B] min-h-[40px]"
                >
                  Accept
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Top Hero Overview: Today's Workout Anchor + Daily Completion */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section className="lg:col-span-7 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-6 flex flex-col justify-between gap-5 shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)]">
          <div className="space-y-2">
            <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] flex items-center gap-2">
              <span>{scheduledPlan.day}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  workoutStatus === 'completed'
                    ? 'font-semibold text-[#2E6F5E] dark:text-[#4BA38B]'
                    : workoutStatus === 'ongoing'
                    ? 'font-semibold text-[#C98A55]'
                    : 'font-medium text-[#6B7280] dark:text-[#9CA3AF]'
                }
              >
                {completedSessionToday
                  ? 'Completed'
                  : hasDraftToday
                  ? 'In Progress'
                  : scheduledPlan.isRestDay
                  ? 'Active Recovery'
                  : 'Upcoming Session'}
              </span>
            </div>
            <h3 className="text-2xl font-bold tracking-tight text-balance">
              {scheduledPlan.title}
            </h3>
            <p className="text-sm text-[#525866] dark:text-[#A1A7B3] leading-relaxed">
              {scheduledPlan.isRestDay
                ? scheduledPlan.focus
                : `${scheduledPlan.focus} · ${scheduledPlan.exercises.length} exercises · ~${scheduledPlan.estimatedMinutes} min`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {hasDraftToday ? (
              <button
                type="button"
                onClick={() => {
                  setActiveSection('workout');
                  setIsWorkoutActiveScreen(true);
                }}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#C98A55] px-5 py-3 text-sm font-semibold text-white hover:opacity-95 transition-opacity min-h-[44px]"
              >
                <Flame className="w-4 h-4" />
                Resume Active Workout
              </button>
            ) : completedSessionToday ? (
              <button
                type="button"
                onClick={() => setActiveSection('workout')}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#2E6F5E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#24594B] transition-colors min-h-[44px]"
              >
                <CheckCircle2 className="w-4 h-4" />
                View Completed Workout
              </button>
            ) : scheduledPlan.isRestDay ? (
              <button
                type="button"
                onClick={() => setActiveSection('activity')}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#2E6F5E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#24594B] transition-colors min-h-[44px]"
              >
                <Activity className="w-4 h-4" />
                Log Recovery Walk &amp; Steps
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startWorkout(scheduledPlan.day)}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#2E6F5E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#24594B] transition-colors min-h-[44px]"
              >
                <Dumbbell className="w-4 h-4" />
                Start Today&apos;s Workout
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveSection('workout')}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-3 text-sm font-medium text-[#18191B] dark:text-[#F3F4F6] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] transition-colors min-h-[44px]"
            >
              Weekly Split
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Daily Completion Checklist with Completed / Ongoing / Upcoming visual distinction */}
        <section className="lg:col-span-5 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-6 flex flex-col justify-between shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Today&apos;s Goals</h3>
            <span className="text-xs font-mono tabular-nums text-[#2E6F5E] dark:text-[#4BA38B] font-semibold">
              {pillarsDoneCount} / 4 complete
            </span>
          </div>
          <div className="divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
            {pillars.map((pillar) => (
              <button
                key={pillar.label}
                type="button"
                onClick={() => setActiveSection(pillar.section)}
                aria-label={`Open ${pillar.label}: ${pillar.percent}% of today's goal`}
                className="w-full text-left py-3 px-1 -mx-1 hover:bg-[#FAF9F7] dark:hover:bg-[#1F242E] transition-colors"
              >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {pillar.status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2E6F5E] dark:text-[#4BA38B]" />
                  ) : pillar.status === 'ongoing' ? (
                    <Clock3 className="w-4 h-4 shrink-0 text-[#C98A55]" />
                  ) : (
                    <Circle className="w-4 h-4 shrink-0 text-[#D1CEC7] dark:text-[#3A404D]" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-medium truncate ${
                        pillar.status === 'completed'
                          ? 'text-[#18191B] dark:text-white'
                          : pillar.status === 'ongoing'
                          ? 'text-[#18191B] dark:text-[#F3F4F6]'
                          : 'text-[#6B7280] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {pillar.label}
                    </div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] truncate">
                      {pillar.statusLabel}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#525866] dark:text-[#A1A7B3] whitespace-nowrap flex items-center gap-1">
                  {pillar.detail}
                  <ArrowRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div
                  className="h-2 flex-1 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden"
                  role="progressbar"
                  aria-valuenow={pillar.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${pillar.label} progress`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      pillar.status === 'completed' ? 'bg-[#2E6F5E] dark:bg-[#4BA38B]' : 'bg-[#C98A55]'
                    }`}
                    style={{ width: `${pillar.percent}%` }}
                  />
                </div>
                <span className="w-9 text-right text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                  {pillar.percent}%
                </span>
              </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Core Daily Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Nutrition & Macros Card */}
        <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-6 space-y-5 shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)]">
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
              sublabel={
                nutrition.percentCalories > 100
                  ? `${nutrition.percentCalories}% of ${profile.calorieTarget}`
                  : `/ ${profile.calorieTarget} kcal`
              }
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
                {
                  name: 'Fibre',
                  val: nutrition.fibreG,
                  target: profile.fibreTargetG,
                  pct: nutrition.percentFibre,
                  bar: 'bg-[#8AA14B]',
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
                      style={{ width: `${barWidthPct(m.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Water Intake Quick Tracker Card (accessible directly from dashboard) */}
        <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-6 flex flex-col justify-between gap-4 shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)]">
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
        <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-6 flex flex-col justify-between gap-4 shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)]">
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
        <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-6 flex flex-col justify-between gap-4 shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)]">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold">Weight &amp; Transformation</h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {trendForSelected.method === 'ema'
                  ? 'EMA trend weight (α = 0.1) filters daily water swings'
                  : '7-day rolling fallback trend until 7 weigh-ins logged'}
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
              <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {trendForSelected.method === 'ema' ? 'Trend Weight' : '7d Trend'}
              </div>
              <div className="text-xl font-bold font-mono tabular-nums mt-0.5">
                {emaTrendWeight} kg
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
            <span>Target: {formatTargetWeightLabel(profile)}</span>
          </div>
        </section>
      </div>
    </div>
  );
};
