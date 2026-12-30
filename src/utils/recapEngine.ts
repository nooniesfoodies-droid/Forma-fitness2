import type { FullAppData } from '../db/idb';
import type {
  DayOfWeek,
  FitnessGoal,
  FoodLogEntry,
  HistoricalTargetSnapshot,
  UserProfile,
  WorkoutSession,
} from '../types/fitness';
import { resolveScheduledPlanForDay } from '../data/workoutProgram';
import {
  addDaysISO,
  calculateRollingWeightAverage,
  daysBetweenISO,
  formatDateISO,
  getDayOfWeekFromISO,
  getStepTargetForDate,
  round1,
  summarizeDailyNutrition,
  sumWaterMl,
} from './calculations';

export interface DailyPersonalRecordHit {
  exerciseId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  date: string;
  previousBestWeightKg: number | null;
}

export interface DailyGoalItem {
  id: string;
  label: string;
  completed: boolean;
  logged: boolean;
  detail: string;
}

export interface DailyRecapData {
  dateIso: string;
  formattedDate: string;
  firstName: string;
  isSparseData: boolean;
  // Story 1
  morningGreeting: string;
  morningSubtitle: string;
  // Story 2
  goalsCompleted: number;
  goalsTotal: number;
  goals: DailyGoalItem[];
  yesterdayScoreSubtitle: string;
  // Story 3 - Nutrition
  hasFoodLogs: boolean;
  mealCount: number;
  caloriesConsumed: number;
  calorieTarget: number;
  caloriesPct: number;
  proteinConsumedG: number;
  proteinTargetG: number;
  proteinPct: number;
  carbsConsumedG: number;
  carbsTargetG: number;
  carbsPct: number;
  fatConsumedG: number;
  fatTargetG: number;
  fatPct: number;
  fibreTargetG: number;
  nutritionGoalsMetCount: number;
  nutritionHeadline: string;
  nutritionSuggestion: string;
  // Story 4 - Training & Movement
  scheduledDay: DayOfWeek;
  scheduledTitle: string;
  isRestDay: boolean;
  workoutCompleted: boolean;
  completedWorkoutsCount: number;
  exercisesCompletedCount: number;
  totalVolumeKg: number;
  workoutDurationMin: number;
  personalRecords: DailyPersonalRecordHit[];
  hasStepLogs: boolean;
  steps: number;
  stepTarget: number;
  stepPct: number;
  cardioMinutes: number;
  trainingHeadline: string;
  trainingFeedback: string;
  // Story 5 - Hydration
  hasWaterLogs: boolean;
  waterMl: number;
  waterTargetMl: number;
  waterPct: number;
  hydrationHeadline: string;
  hydrationTip: string;
  // Story 6 - Wins
  wins: string[];
  winsQuote: string;
  // Story 7 - Room for Improvement
  improvements: string[];
  improvementsToneNote: string;
  // Story 8 - Today's Focus
  todayTitle: string;
  todayPriorities: string[];
  // Story 9 - Closing Motivation
  motivationHeadline: string;
  motivationMessage: string;
}

export interface WeeklyDayBarPoint {
  dateIso: string;
  shortLabel: string; // 'M', 'T', 'W', 'T', 'F', 'S', 'S'
  dayName: DayOfWeek;
  isRestDay: boolean;
  workoutCompleted: boolean;
  steps: number;
  barHeightPct: number; // visual bar height 18..100 for M-S bar chart
}

export interface WeeklyRecapData {
  weekStartIso: string;
  weekEndIso: string;
  weekLabel: string;
  prevWeekStartIso: string;
  prevWeekEndIso: string;
  firstName: string;
  isSparseData: boolean;
  // Overview & Comparison
  workoutsCompleted: number;
  plannedWorkouts: number;
  prevWeekWorkoutsCompleted: number;
  workoutDelta: number;
  comparisonHeadline: string;
  comparisonSubline: string;
  dailyBars: WeeklyDayBarPoint[];
  // Nutrition
  foodLoggedDaysCount: number;
  avgDailyCalories: number;
  avgCalorieTarget: number;
  avgProteinG: number;
  avgProteinTargetG: number;
  avgCarbsG: number;
  avgCarbsTargetG: number;
  avgFatG: number;
  avgFatTargetG: number;
  nutritionConsistentDays: number;
  // Training & Movement
  totalVolumeKg: number;
  prevWeekTotalVolumeKg: number;
  weeklyPRs: DailyPersonalRecordHit[];
  totalSteps: number;
  avgDailySteps: number;
  prevWeekAvgDailySteps: number;
  stepsDeltaPerDay: number;
  stepGoalHitDays: number;
  cardioSessionsCompleted: number;
  // Hydration
  waterLoggedDaysCount: number;
  avgDailyWaterMl: number;
  avgWaterTargetMl: number;
  waterGoalHitDays: number;
  // 7-day Weight Trend (not single-day noise)
  weightWeighInsCount: number;
  startOfWeekRollingAvgKg: number | null;
  endOfWeekRollingAvgKg: number | null;
  weeklyRollingWeightDeltaKg: number | null;
  goalWeightLabel: string;
  goalAlignmentText: string;
  // Habit consistency & streaks
  overallConsistencyPct: number;
  longestActiveHabitStreak: number;
  // Feedback & Next week priorities
  achievements: string[];
  areasToImprove: string[];
  upcomingWeekPriorities: string[];
  closingMotivation: string;
}

export interface WeeklyRangeOption {
  weekStartIso: string;
  weekEndIso: string;
  label: string;
  workoutsCompleted: number;
  foodDaysLogged: number;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickVariant(options: string[], seedStr: string): string {
  if (options.length === 0) return '';
  return options[hashSeed(seedStr) % options.length];
}

export function extractFirstName(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'there';
  if (/my\s+6-?month\s+transformation/i.test(cleaned)) return 'there';
  const first = cleaned.split(/\s+/)[0];
  return first || 'there';
}

export function isMondayISO(dateIso: string): boolean {
  return getDayOfWeekFromISO(dateIso) === 'Monday';
}

/**
 * Returns the latest completed Monday–Sunday week strictly prior to the week containing referenceIso.
 * Also returns the preceding Monday–Sunday week for week-over-week comparison.
 */
export function getPreviousCompletedWeekRange(referenceIso: string): {
  startIso: string;
  endIso: string;
  prevStartIso: string;
  prevEndIso: string;
} {
  const [y, m, d] = referenceIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const jsDay = dt.getDay(); // 0=Sun, 1=Mon..6=Sat
  const daysSinceCurrentMonday = (jsDay + 6) % 7; // Mon->0, Tue->1, ..., Sun->6
  const currentWeekMonday = addDaysISO(referenceIso, -daysSinceCurrentMonday);
  const startIso = addDaysISO(currentWeekMonday, -7);
  const endIso = addDaysISO(currentWeekMonday, -1);
  const prevStartIso = addDaysISO(startIso, -7);
  const prevEndIso = addDaysISO(startIso, -1);
  return { startIso, endIso, prevStartIso, prevEndIso };
}

export function formatReadableDate(dateIso: string): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortWeekRange(startIso: string, endIso: string): string {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const s = new Date(sy, sm - 1, sd).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  const e = new Date(ey, em - 1, ed).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  return `${s} – ${e}`;
}

export function getTimeGreeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getTargetForDate(
  targetHistory: HistoricalTargetSnapshot[] | undefined,
  profile: UserProfile,
  dateIso: string,
): HistoricalTargetSnapshot {
  const list = Array.isArray(targetHistory)
    ? [...targetHistory].sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate))
    : [];

  if (list.length === 0) {
    return {
      effectiveDate: dateIso,
      calorieTarget: profile.calorieTarget,
      proteinTargetG: profile.proteinTargetG,
      carbsTargetG: profile.carbsTargetG,
      fatTargetG: profile.fatTargetG,
      fibreTargetG: profile.fibreTargetG,
      waterTargetMl: profile.waterTargetMl,
    };
  }

  let matched: HistoricalTargetSnapshot | null = null;
  for (const snap of list) {
    if (snap.effectiveDate <= dateIso) {
      matched = snap;
    } else {
      break;
    }
  }
  return matched ?? list[0];
}

function getGoalFocusHint(goal: FitnessGoal): string {
  switch (goal) {
    case 'fat_loss':
      return 'Prioritise lean protein and high-volume produce to stay full within your calorie target.';
    case 'body_recomposition':
      return 'Pair steady training effort with high protein so strength rises while composition tightens.';
    case 'muscle_gain':
      return 'Fuel training sessions with consistent meals and extra carbohydrate around workouts.';
    case 'maintenance':
    default:
      return 'Keep meals balanced and movement steady to sustain energy and recovery.';
  }
}

function detectPRsInDateRange(
  sessions: WorkoutSession[],
  startIso: string,
  endIso: string,
): DailyPersonalRecordHit[] {
  const priorBestByExercise = new Map<string, number>();
  const completedSorted = [...sessions]
    .filter((s) => s.status === 'completed')
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const s of completedSorted) {
    if (s.date >= startIso) break;
    for (const ex of s.exercises) {
      if (ex.skipped || ex.repUnit !== 'reps') continue;
      for (const st of ex.sets) {
        if (!st.completed || st.weightKg <= 0) continue;
        const prev = priorBestByExercise.get(ex.exerciseId) ?? 0;
        if (st.weightKg > prev) {
          priorBestByExercise.set(ex.exerciseId, st.weightKg);
        }
      }
    }
  }

  const hits: DailyPersonalRecordHit[] = [];
  const bestHitInWindow = new Map<string, DailyPersonalRecordHit>();

  for (const s of completedSorted) {
    if (s.date < startIso || s.date > endIso) continue;
    for (const ex of s.exercises) {
      if (ex.skipped || ex.repUnit !== 'reps') continue;
      const baseline = priorBestByExercise.get(ex.exerciseId) ?? 0;
      for (const st of ex.sets) {
        if (!st.completed || st.weightKg <= 0) continue;
        // A PR counts if user had prior history and beat max weight, OR achieved weight > baseline with established baseline
        if (baseline > 0 && st.weightKg > baseline) {
          const existingHit = bestHitInWindow.get(ex.exerciseId);
          if (
            !existingHit ||
            st.weightKg > existingHit.weightKg ||
            (st.weightKg === existingHit.weightKg && st.reps > existingHit.reps)
          ) {
            bestHitInWindow.set(ex.exerciseId, {
              exerciseId: ex.exerciseId,
              exerciseName: ex.exerciseName,
              weightKg: st.weightKg,
              reps: st.reps,
              date: s.date,
              previousBestWeightKg: baseline,
            });
          }
          priorBestByExercise.set(ex.exerciseId, st.weightKg);
        }
      }
    }
  }

  for (const hit of bestHitInWindow.values()) {
    hits.push(hit);
  }
  return hits;
}

function computeSessionVolumeKg(session: WorkoutSession): number {
  let vol = 0;
  for (const ex of session.exercises) {
    if (ex.skipped || ex.repUnit !== 'reps') continue;
    for (const st of ex.sets) {
      if (!st.completed || st.weightKg <= 0 || st.reps <= 0) continue;
      vol += st.weightKg * st.reps;
    }
  }
  return Math.round(vol);
}

function getNutritionTargetsMetCount(
  consumedCalories: number,
  consumedProteinG: number,
  consumedCarbsG: number,
  consumedFatG: number,
  target: HistoricalTargetSnapshot,
): number {
  let hits = 0;
  if (
    consumedCalories >= target.calorieTarget * 0.85 &&
    consumedCalories <= target.calorieTarget * 1.12
  ) {
    hits += 1;
  }
  if (consumedProteinG >= target.proteinTargetG * 0.85) hits += 1;
  if (
    consumedCarbsG >= target.carbsTargetG * 0.7 &&
    consumedCarbsG <= target.carbsTargetG * 1.25
  ) {
    hits += 1;
  }
  if (
    consumedFatG >= target.fatTargetG * 0.7 &&
    consumedFatG <= target.fatTargetG * 1.25
  ) {
    hits += 1;
  }
  return hits;
}

export function buildDailyRecapData(
  data: FullAppData,
  targetDateIso: string,
  todayIso: string = formatDateISO(),
): DailyRecapData {
  const { profile, foodLogs, waterLogs, workoutSessions, activityLogs, targetHistory } = data;
  const firstName = extractFirstName(profile.name);
  const targets = getTargetForDate(targetHistory, profile, targetDateIso);
  const targetAsProfile: UserProfile = {
    ...profile,
    calorieTarget: targets.calorieTarget,
    proteinTargetG: targets.proteinTargetG,
    carbsTargetG: targets.carbsTargetG,
    fatTargetG: targets.fatTargetG,
    fibreTargetG: targets.fibreTargetG,
    waterTargetMl: targets.waterTargetMl,
  };

  // Nutrition logs for date
  const dayFoods = foodLogs.filter((f) => f.date === targetDateIso);
  const hasFoodLogs = dayFoods.length > 0;
  const nutritionSummary = summarizeDailyNutrition(dayFoods, targetAsProfile);

  // Water logs for date
  const dayWater = waterLogs.filter((w) => w.date === targetDateIso);
  const hasWaterLogs = dayWater.length > 0;
  const waterMl = sumWaterMl(dayWater);
  const waterPct =
    targets.waterTargetMl > 0 ? Math.round((waterMl / targets.waterTargetMl) * 100) : 0;

  // Steps & activity
  const dayActivity = activityLogs.find((a) => a.date === targetDateIso);
  const steps = dayActivity?.steps ?? 0;
  const hasStepLogs = Boolean(dayActivity && (dayActivity.steps > 0 || dayActivity.walkingMinutes > 0 || dayActivity.cyclingMinutes > 0));
  const stepPhase = getStepTargetForDate(profile.startDate, targetDateIso, profile.stepTargetOverride);
  const stepTarget = stepPhase.activeTarget;
  const stepPct = stepTarget > 0 ? Math.round((steps / stepTarget) * 100) : 0;
  const cardioMinutes = (dayActivity?.cyclingMinutes ?? 0) + (dayActivity?.walkingMinutes ?? 0);

  // Training for target date
  const scheduledDay = getDayOfWeekFromISO(targetDateIso);
  const scheduledPlan = resolveScheduledPlanForDay(scheduledDay, data.scheduleOverrides);
  const completedSessions = workoutSessions.filter(
    (s) => s.date === targetDateIso && s.status === 'completed',
  );
  const workoutCompleted = completedSessions.length > 0;
  const exercisesCompletedCount = completedSessions.reduce(
    (acc, s) =>
      acc +
      s.exercises.filter((e) => !e.skipped && e.sets.some((st) => st.completed)).length,
    0,
  );
  const totalVolumeKg = completedSessions.reduce((acc, s) => acc + computeSessionVolumeKg(s), 0);
  const workoutDurationMin = Math.round(
    completedSessions.reduce((acc, s) => acc + s.elapsedSeconds, 0) / 60,
  );
  const personalRecords = detectPRsInDateRange(workoutSessions, targetDateIso, targetDateIso);

  const isSparseData = !hasFoodLogs && !hasWaterLogs && !hasStepLogs && !workoutCompleted;

  // Daily goals (5 crisp pillars matching visual target ring)
  const calorieGoalMet =
    hasFoodLogs &&
    nutritionSummary.consumed.calories >= targets.calorieTarget * 0.85 &&
    nutritionSummary.consumed.calories <= targets.calorieTarget * 1.12;
  const proteinGoalMet =
    hasFoodLogs && nutritionSummary.consumed.proteinG >= targets.proteinTargetG * 0.85;
  const hydrationGoalMet = hasWaterLogs && waterMl >= targets.waterTargetMl * 0.9;
  const stepsGoalMet = hasStepLogs && steps >= stepTarget * 0.9;
  const trainingGoalMet = scheduledPlan.isRestDay ? true : workoutCompleted;

  const goals: DailyGoalItem[] = [
    {
      id: 'training',
      label: scheduledPlan.isRestDay ? 'Planned Rest & Recovery' : scheduledPlan.title,
      completed: trainingGoalMet,
      logged: scheduledPlan.isRestDay || workoutCompleted,
      detail: scheduledPlan.isRestDay
        ? 'Recovery day completed'
        : workoutCompleted
        ? `${exercisesCompletedCount} exercises done`
        : 'Not logged',
    },
    {
      id: 'calories',
      label: 'Daily Calorie Band',
      completed: calorieGoalMet,
      logged: hasFoodLogs,
      detail: hasFoodLogs
        ? `${nutritionSummary.consumed.calories.toLocaleString()} / ${targets.calorieTarget.toLocaleString()} kcal`
        : 'No meals logged',
    },
    {
      id: 'protein',
      label: 'Protein Target',
      completed: proteinGoalMet,
      logged: hasFoodLogs,
      detail: hasFoodLogs
        ? `${nutritionSummary.consumed.proteinG} / ${targets.proteinTargetG} g`
        : 'No meals logged',
    },
    {
      id: 'hydration',
      label: 'Hydration Target',
      completed: hydrationGoalMet,
      logged: hasWaterLogs,
      detail: hasWaterLogs
        ? `${waterMl.toLocaleString()} / ${targets.waterTargetMl.toLocaleString()} ml`
        : 'Not logged',
    },
    {
      id: 'steps',
      label: 'Daily Steps',
      completed: stepsGoalMet,
      logged: hasStepLogs,
      detail: hasStepLogs
        ? `${steps.toLocaleString()} / ${stepTarget.toLocaleString()}`
        : 'Not logged',
    },
  ];

  const goalsCompleted = goals.filter((g) => g.completed).length;
  const goalsTotal = goals.length;

  // Story 1: Morning Greeting
  const greetingName = firstName === 'there' ? '' : `, ${firstName}`;
  const morningGreeting = `Good morning${greetingName}.`;
  const morningSubtitle = isSparseData
    ? 'A fresh day starts now — every log helps build your momentum.'
    : pickVariant(
        [
          `Let’s look back at ${formatReadableDate(targetDateIso)} and set up today cleanly.`,
          'Yesterday was another step towards your goals.',
          'Here is a calm, honest look at how yesterday went.',
        ],
        `greet-${targetDateIso}`,
      );

  // Story 2: Score summary line
  const yesterdayScoreSubtitle = isSparseData
    ? scheduledPlan.isRestDay
      ? 'Yesterday was a planned rest day with no meals or water recorded yet.'
      : 'Nothing was logged yesterday — start fresh whenever you’re ready today.'
    : goalsCompleted >= 4
    ? 'Steady execution across your core daily habits.'
    : goalsCompleted >= 2
    ? 'Solid effort in key areas with clear opportunities for today.'
    : 'Every logged day gives useful feedback — let’s build from here.';

  // Story 3: Nutrition performance & specific actionable suggestion
  const nutritionGoalsMetCount = hasFoodLogs
    ? getNutritionTargetsMetCount(
        nutritionSummary.consumed.calories,
        nutritionSummary.consumed.proteinG,
        nutritionSummary.consumed.carbsG,
        nutritionSummary.consumed.fatG,
        targets,
      )
    : 0;

  let nutritionHeadline = 'You fuelled your body.';
  let nutritionSuggestion = '';
  if (!hasFoodLogs) {
    nutritionHeadline = 'No meals logged yesterday.';
    nutritionSuggestion =
      'Nothing was recorded for food yesterday. Logging even quick estimates helps keep calorie and protein trends accurate.';
  } else {
    const proGap = round1(targets.proteinTargetG - nutritionSummary.consumed.proteinG);
    const calDiff = nutritionSummary.consumed.calories - targets.calorieTarget;
    const breakfastFoods = dayFoods.filter((f) => f.mealType === 'Breakfast');
    const breakfastPro = breakfastFoods.reduce((sum, f) => sum + f.proteinG, 0);

    if (proGap > 12 && breakfastPro < 20) {
      nutritionHeadline = 'Close to your protein target.';
      nutritionSuggestion =
        'A little more protein at breakfast (around 25–30 g) could make hitting your daily target effortless.';
    } else if (proGap > 12) {
      nutritionHeadline = 'Room for extra protein.';
      nutritionSuggestion = `Adding ~${Math.round(proGap)} g of lean protein (such as Greek yogurt, poultry, eggs, or whey) supports muscle retention.`;
    } else if (calDiff > 220) {
      nutritionHeadline = 'Energy intake came in above target.';
      nutritionSuggestion =
        'Focus on fibre-rich vegetables and lean protein at main meals today to stay satisfied comfortably within your target.';
    } else if (calDiff < -250) {
      nutritionHeadline = 'Intake was lighter than planned.';
      nutritionSuggestion = `Try nourishing with full planned meals today so energy stays steady around ${targets.calorieTarget.toLocaleString()} kcal.`;
    } else {
      nutritionHeadline = 'You fuelled your body.';
      nutritionSuggestion = `Protein (${nutritionSummary.consumed.proteinG} g) and calories (${nutritionSummary.consumed.calories.toLocaleString()} kcal) landed right in your target zone — aim for ${targets.fibreTargetG} g fibre from whole produce today.`;
    }
  }

  // Story 4: Training & Movement
  let trainingHeadline = scheduledPlan.title;
  let trainingFeedback = '';
  if (scheduledPlan.isRestDay) {
    trainingHeadline = 'Scheduled Rest & Recovery.';
    trainingFeedback = workoutCompleted
      ? `You planned a recovery day and also fit in a light session (${totalVolumeKg.toLocaleString()} kg volume).`
      : hasStepLogs
      ? `Rest days rebuild muscle tissue and nervous system readiness. You still stayed gently active with ${steps.toLocaleString()} steps.`
      : 'Sunday was a planned rest day — essential recovery time so muscles repair and grow stronger for the week ahead.';
  } else if (workoutCompleted) {
    trainingHeadline = personalRecords.length > 0 ? 'Strength milestone hit.' : 'Planned workout completed.';
    trainingFeedback =
      personalRecords.length > 0
        ? `New personal best in ${personalRecords[0].exerciseName} (${personalRecords[0].weightKg} kg × ${personalRecords[0].reps}), contributing to ${totalVolumeKg.toLocaleString()} kg total training volume.`
        : `Completed ${exercisesCompletedCount} exercises (${totalVolumeKg.toLocaleString()} kg total volume)${hasStepLogs ? ` alongside ${steps.toLocaleString()} daily steps` : ''}.`;
  } else if (hasStepLogs && steps >= stepTarget * 0.8) {
    trainingHeadline = 'Daily movement stayed active.';
    trainingFeedback = `Your scheduled ${scheduledPlan.title} session wasn’t logged, while daily movement reached ${steps.toLocaleString()} steps.`;
  } else {
    trainingHeadline = hasStepLogs ? 'Lighter training day.' : 'Movement wasn’t logged.';
    trainingFeedback = `No ${scheduledPlan.title} session was logged yesterday. Resuming with your next scheduled workout keeps strength habits strong.`;
  }

  // Story 5: Hydration
  let hydrationHeadline = '';
  let hydrationTip = '';
  if (!hasWaterLogs) {
    hydrationHeadline = 'Hydration was not logged.';
    hydrationTip = `Start this morning with a tall glass (~400 ml) of water before coffee to get an early head start toward ${targets.waterTargetMl.toLocaleString()} ml.`;
  } else if (waterPct >= 100) {
    hydrationHeadline = 'Hydration goal reached.';
    hydrationTip = 'Great fluid consistency yesterday — keep steady sips between meals and around workouts today.';
  } else if (waterPct >= 75) {
    hydrationHeadline = 'Nearly at your hydration target.';
    hydrationTip = `Just ${Math.max(250, targets.waterTargetMl - waterMl).toLocaleString()} ml more across the afternoon would close the gap smoothly.`;
  } else {
    hydrationHeadline = 'Room to boost hydration.';
    hydrationTip = 'Keep a 500 ml bottle at arm’s reach during work blocks and pair one glass with each main meal today.';
  }

  // Story 6: Wins (up to 3 honest, non-restriction wins)
  const wins: string[] = [];
  if (personalRecords.length > 0) {
    const pr = personalRecords[0];
    wins.push(`Set a new Personal Record on ${pr.exerciseName}: ${pr.weightKg} kg × ${pr.reps}`);
  }
  if (scheduledPlan.isRestDay) {
    wins.push('Honoured your planned Sunday rest day for muscle & joint recovery');
  } else if (workoutCompleted) {
    wins.push(`Completed your planned ${scheduledPlan.title} session`);
  }
  if (proteinGoalMet && wins.length < 3) {
    wins.push(`Hit ${nutritionSummary.consumed.proteinG} g protein to protect lean muscle`);
  } else if (hasFoodLogs && calorieGoalMet && wins.length < 3) {
    wins.push('Stayed consistent and mindful with nutrition logging');
  }
  if (hydrationGoalMet && wins.length < 3) {
    wins.push('Reached your daily hydration goal');
  }
  if (stepsGoalMet && wins.length < 3) {
    wins.push(`Exceeded your step phase target (${steps.toLocaleString()} steps)`);
  }
  if (wins.length === 0) {
    if (hasFoodLogs || hasWaterLogs || hasStepLogs) {
      wins.push('Showed up to track your habits honestly — awareness creates consistency');
    } else {
      wins.push('Starting today with a clean slate and clear structure');
    }
  }
  const winsQuote = pickVariant(
    [
      'Small victories create lasting results.',
      'Consistency builds confidence one session at a time.',
      'Steady habits compound faster than intensity.',
    ],
    `wins-${targetDateIso}`,
  );

  // Story 7: Room for improvement (up to 3 constructive, supportive, non-shaming areas)
  const improvements: string[] = [];
  if (!hasFoodLogs) {
    improvements.push('Food intake wasn’t logged yesterday — tracking even quick meals keeps calorie and macro guidance tailored to you.');
  } else {
    if (!proteinGoalMet) {
      improvements.push(
        `Protein finished at ${nutritionSummary.consumed.proteinG} g of ${targets.proteinTargetG} g — anchoring breakfast and snacks with lean protein makes hitting target easier.`,
      );
    }
    if (nutritionSummary.consumed.calories > targets.calorieTarget * 1.15) {
      improvements.push(
        'Energy intake ran slightly above target — no need to restrict aggressively today; simply return smoothly to normal balanced meals.',
      );
    } else if (nutritionSummary.consumed.calories < targets.calorieTarget * 0.72) {
      improvements.push(
        'Total logged calories were quite light — make sure all meals are recorded and fuel adequately to support strength and recovery.',
      );
    }
  }

  if (!hasWaterLogs) {
    improvements.push('Water intake wasn’t logged yesterday — use one-tap quick buttons (+250 ml / +500 ml) to build an effortless hydration habit.');
  } else if (!hydrationGoalMet) {
    improvements.push(
      `Hydration finished at ${waterPct}% (${waterMl.toLocaleString()} ml) — front-loading fluids earlier in the day prevents late-evening catch-up.`,
    );
  }

  if (!scheduledPlan.isRestDay && !workoutCompleted) {
    improvements.push(
      `Your ${scheduledPlan.title} session wasn’t completed — preparing workout clothes ahead of time reduces friction on busy days.`,
    );
  }
  if (!hasStepLogs || !stepsGoalMet) {
    improvements.push(
      hasStepLogs
        ? `Steps came in at ${steps.toLocaleString()} vs ${stepTarget.toLocaleString()} — two short 10-minute walks after meals add ~2,000 effortless steps.`
        : `Daily steps weren’t logged yesterday — a brisk walk helps reach your ${stepTarget.toLocaleString()}-step target.`,
    );
  }

  const trimmedImprovements = improvements.slice(0, 3);
  if (trimmedImprovements.length === 0) {
    trimmedImprovements.push('Everything hit a strong groove yesterday — stay mindful of sleep quality and progressive overload today.');
  }

  const improvementsToneNote =
    'Feedback focuses on sustainable habits — never guilt or extreme restriction.';

  // Story 8: Today's focus (3 priorities for todayIso)
  const todayDayName = getDayOfWeekFromISO(todayIso);
  const todayPlan = resolveScheduledPlanForDay(todayDayName, data.scheduleOverrides);
  const todayStepPhase = getStepTargetForDate(profile.startDate, todayIso, profile.stepTargetOverride);

  const todayPriorities: string[] = [];
  if (todayPlan.isRestDay) {
    todayPriorities.push(`Enjoy planned rest & reach ${todayStepPhase.activeTarget.toLocaleString()} recovery steps`);
  } else {
    todayPriorities.push(`Complete ${todayPlan.title} (${todayPlan.exercises.length} exercises · ~${todayPlan.estimatedMinutes} min)`);
  }

  if (!proteinGoalMet || !hasFoodLogs) {
    todayPriorities.push(
      `Aim for ${targets.proteinTargetG} g protein across meals (${getGoalFocusHint(profile.fitnessGoal).split('.')[0]})`,
    );
  } else {
    todayPriorities.push(
      `Stay steady around ${targets.calorieTarget.toLocaleString()} kcal & ${targets.fibreTargetG} g dietary fibre`,
    );
  }

  if (!hydrationGoalMet) {
    todayPriorities.push(`Reach ${targets.waterTargetMl.toLocaleString()} ml hydration (+500 ml before midday)`);
  } else {
    todayPriorities.push(`Log ${todayStepPhase.activeTarget.toLocaleString()} daily steps across the day`);
  }

  // Story 9: Closing Motivation
  const motivationHeadline = pickVariant(
    [
      'Consistency matters more than perfection.',
      'Ready when you are.',
      'Stronger every single week.',
    ],
    `mot-head-${targetDateIso}`,
  );
  const motivationMessage = isSparseData
    ? 'Start with just one small win this morning — a glass of water or logging breakfast.'
    : goalsCompleted >= 4
    ? 'Yesterday showed real follow-through. Carry that steady rhythm straight into today.'
    : pickVariant(
        [
          'Every balanced meal, set, and step adds up over time.',
          'Show up for today’s priorities and let consistency do the heavy lifting.',
          'You don’t need a perfect day to make meaningful progress this week.',
        ],
        `mot-msg-${targetDateIso}`,
      );

  return {
    dateIso: targetDateIso,
    formattedDate: formatReadableDate(targetDateIso),
    firstName,
    isSparseData,
    morningGreeting,
    morningSubtitle,
    goalsCompleted,
    goalsTotal,
    goals,
    yesterdayScoreSubtitle,
    hasFoodLogs,
    mealCount: dayFoods.length,
    caloriesConsumed: nutritionSummary.consumed.calories,
    calorieTarget: targets.calorieTarget,
    caloriesPct: nutritionSummary.percentCalories,
    proteinConsumedG: nutritionSummary.consumed.proteinG,
    proteinTargetG: targets.proteinTargetG,
    proteinPct: nutritionSummary.percentProtein,
    carbsConsumedG: nutritionSummary.consumed.carbsG,
    carbsTargetG: targets.carbsTargetG,
    carbsPct: nutritionSummary.percentCarbs,
    fatConsumedG: nutritionSummary.consumed.fatG,
    fatTargetG: targets.fatTargetG,
    fatPct: nutritionSummary.percentFat,
    fibreTargetG: targets.fibreTargetG,
    nutritionGoalsMetCount,
    nutritionHeadline,
    nutritionSuggestion,
    scheduledDay,
    scheduledTitle: scheduledPlan.title,
    isRestDay: scheduledPlan.isRestDay,
    workoutCompleted,
    completedWorkoutsCount: completedSessions.length,
    exercisesCompletedCount,
    totalVolumeKg,
    workoutDurationMin,
    personalRecords,
    hasStepLogs,
    steps,
    stepTarget,
    stepPct,
    cardioMinutes,
    trainingHeadline,
    trainingFeedback,
    hasWaterLogs,
    waterMl,
    waterTargetMl: targets.waterTargetMl,
    waterPct,
    hydrationHeadline,
    hydrationTip,
    wins: wins.slice(0, 3),
    winsQuote,
    improvements: trimmedImprovements,
    improvementsToneNote,
    todayTitle: todayPlan.title,
    todayPriorities: todayPriorities.slice(0, 3),
    motivationHeadline,
    motivationMessage,
  };
}

function summarizeWeekMetrics(
  data: FullAppData,
  startIso: string,
  endIso: string,
) {
  const { profile, foodLogs, waterLogs, workoutSessions, activityLogs, targetHistory } = data;
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    dates.push(addDaysISO(startIso, i));
  }

  const completedInWeek = workoutSessions.filter(
    (s) => s.status === 'completed' && s.date >= startIso && s.date <= endIso,
  );
  const uniqueWorkoutDates = new Set(completedInWeek.map((s) => s.date));

  let totalVolumeKg = 0;
  for (const s of completedInWeek) {
    totalVolumeKg += computeSessionVolumeKg(s);
  }

  const foodByDate = new Map<string, FoodLogEntry[]>();
  for (const f of foodLogs) {
    if (f.date >= startIso && f.date <= endIso) {
      const list = foodByDate.get(f.date) ?? [];
      list.push(f);
      foodByDate.set(f.date, list);
    }
  }

  let totalCal = 0;
  let totalPro = 0;
  let totalCarb = 0;
  let totalFat = 0;
  let totalCalTargetLogged = 0;
  let totalProTargetLogged = 0;
  let totalCarbTargetLogged = 0;
  let totalFatTargetLogged = 0;
  let nutritionConsistentDays = 0;

  for (const [d, entries] of foodByDate.entries()) {
    const snap = getTargetForDate(targetHistory, profile, d);
    const cal = Math.round(entries.reduce((acc, e) => acc + e.calories, 0));
    const pro = round1(entries.reduce((acc, e) => acc + e.proteinG, 0));
    const carb = round1(entries.reduce((acc, e) => acc + e.carbsG, 0));
    const fat = round1(entries.reduce((acc, e) => acc + e.fatG, 0));
    totalCal += cal;
    totalPro += pro;
    totalCarb += carb;
    totalFat += fat;
    totalCalTargetLogged += snap.calorieTarget;
    totalProTargetLogged += snap.proteinTargetG;
    totalCarbTargetLogged += snap.carbsTargetG;
    totalFatTargetLogged += snap.fatTargetG;
    if (
      cal >= snap.calorieTarget * 0.85 &&
      cal <= snap.calorieTarget * 1.12 &&
      pro >= snap.proteinTargetG * 0.85
    ) {
      nutritionConsistentDays += 1;
    }
  }

  const foodLoggedDaysCount = foodByDate.size;
  const fallbackSnap = getTargetForDate(targetHistory, profile, endIso);

  const waterByDate = new Map<string, number>();
  for (const w of waterLogs) {
    if (w.date >= startIso && w.date <= endIso) {
      waterByDate.set(w.date, (waterByDate.get(w.date) ?? 0) + w.amountMl);
    }
  }
  let totalWaterMl = 0;
  let totalWaterTargetLogged = 0;
  let waterGoalHitDays = 0;
  for (const [d, ml] of waterByDate.entries()) {
    const snap = getTargetForDate(targetHistory, profile, d);
    totalWaterMl += ml;
    totalWaterTargetLogged += snap.waterTargetMl;
    if (ml >= snap.waterTargetMl * 0.9) waterGoalHitDays += 1;
  }
  const waterLoggedDaysCount = waterByDate.size;

  const weekActivity = activityLogs.filter((a) => a.date >= startIso && a.date <= endIso);
  const stepsDaysWithLogs = weekActivity.filter((a) => a.steps > 0);
  const totalSteps = weekActivity.reduce((acc, a) => acc + a.steps, 0);
  const avgDailySteps =
    stepsDaysWithLogs.length > 0 ? Math.round(totalSteps / stepsDaysWithLogs.length) : 0;
  const stepGoalHitDays = weekActivity.filter((a) => {
    const tgt = getStepTargetForDate(profile.startDate, a.date, profile.stepTargetOverride).activeTarget;
    return a.steps >= tgt;
  }).length;

  const cardioDates = new Set<string>();
  for (const s of completedInWeek) {
    if (s.day === 'Wednesday' || s.exercises.some((e) => !e.skipped && e.category === 'cardio')) cardioDates.add(s.date);
  }
  for (const a of weekActivity) {
    if (a.cardioCompleted) cardioDates.add(a.date);
  }

  return {
    dates,
    completedInWeek,
    workoutsCompleted: uniqueWorkoutDates.size,
    totalVolumeKg,
    foodLoggedDaysCount,
    avgDailyCalories: foodLoggedDaysCount > 0 ? Math.round(totalCal / foodLoggedDaysCount) : 0,
    avgCalorieTarget:
      foodLoggedDaysCount > 0
        ? Math.round(totalCalTargetLogged / foodLoggedDaysCount)
        : fallbackSnap.calorieTarget,
    avgProteinG: foodLoggedDaysCount > 0 ? round1(totalPro / foodLoggedDaysCount) : 0,
    avgProteinTargetG:
      foodLoggedDaysCount > 0
        ? Math.round(totalProTargetLogged / foodLoggedDaysCount)
        : fallbackSnap.proteinTargetG,
    avgCarbsG: foodLoggedDaysCount > 0 ? round1(totalCarb / foodLoggedDaysCount) : 0,
    avgCarbsTargetG:
      foodLoggedDaysCount > 0
        ? Math.round(totalCarbTargetLogged / foodLoggedDaysCount)
        : fallbackSnap.carbsTargetG,
    avgFatG: foodLoggedDaysCount > 0 ? round1(totalFat / foodLoggedDaysCount) : 0,
    avgFatTargetG:
      foodLoggedDaysCount > 0
        ? Math.round(totalFatTargetLogged / foodLoggedDaysCount)
        : fallbackSnap.fatTargetG,
    nutritionConsistentDays,
    waterLoggedDaysCount,
    avgDailyWaterMl: waterLoggedDaysCount > 0 ? Math.round(totalWaterMl / waterLoggedDaysCount) : 0,
    avgWaterTargetMl:
      waterLoggedDaysCount > 0
        ? Math.round(totalWaterTargetLogged / waterLoggedDaysCount)
        : fallbackSnap.waterTargetMl,
    waterGoalHitDays,
    totalSteps,
    avgDailySteps,
    stepGoalHitDays,
    cardioSessionsCompleted: cardioDates.size,
  };
}

export function buildWeeklyRecapData(
  data: FullAppData,
  weekStartIso: string,
  weekEndIso: string = addDaysISO(weekStartIso, 6),
): WeeklyRecapData {
  const { profile, workoutSessions, activityLogs, weightLogs, foodLogs, waterLogs } = data;
  const firstName = extractFirstName(profile.name);
  const prevStartIso = addDaysISO(weekStartIso, -7);
  const prevEndIso = addDaysISO(weekStartIso, -1);

  const cur = summarizeWeekMetrics(data, weekStartIso, weekEndIso);
  const prev = summarizeWeekMetrics(data, prevStartIso, prevEndIso);

  const plannedWorkouts = Math.max(1, Math.min(6, profile.weeklyTrainingDays || 6));
  const workoutDelta = cur.workoutsCompleted - prev.workoutsCompleted;
  const stepsDeltaPerDay = cur.avgDailySteps - prev.avgDailySteps;

  const isSparseData =
    cur.workoutsCompleted === 0 &&
    cur.foodLoggedDaysCount === 0 &&
    cur.waterLoggedDaysCount === 0 &&
    cur.totalSteps === 0;

  let comparisonHeadline = 'Your week in numbers.';
  let comparisonSubline = '';
  if (isSparseData) {
    comparisonHeadline = 'A fresh week ahead.';
    comparisonSubline = 'No activity was logged during this week — use this reset as your clean starting line.';
  } else if (prev.workoutsCompleted > 0 || prev.totalSteps > 0) {
    if (workoutDelta > 0) {
      comparisonHeadline = 'Stronger than last week.';
      comparisonSubline = `${workoutDelta} more workout${workoutDelta > 1 ? 's' : ''} than the previous week.`;
    } else if (workoutDelta === 0 && cur.workoutsCompleted > 0) {
      comparisonHeadline = 'Steady training rhythm.';
      comparisonSubline = `Matched last week with ${cur.workoutsCompleted} completed workout${cur.workoutsCompleted > 1 ? 's' : ''}${
        stepsDeltaPerDay > 250 ? ` and +${stepsDeltaPerDay.toLocaleString()} avg steps/day.` : '.'
      }`;
    } else if (stepsDeltaPerDay > 300) {
      comparisonHeadline = 'More daily movement.';
      comparisonSubline = `${stepsDeltaPerDay.toLocaleString()} more average daily steps than the previous week.`;
    } else {
      comparisonHeadline = 'Staying in motion.';
      comparisonSubline = `${cur.workoutsCompleted} of ${plannedWorkouts} planned sessions completed (${prev.workoutsCompleted} in the prior week).`;
    }
  } else {
    comparisonHeadline = 'Building baseline momentum.';
    comparisonSubline = `${cur.workoutsCompleted} of ${plannedWorkouts} planned sessions completed this week.`;
  }

  // Daily bar chart points M..S
  const dailyBars: WeeklyDayBarPoint[] = cur.dates.map((d) => {
    const dayName = getDayOfWeekFromISO(d);
    const plan = resolveScheduledPlanForDay(dayName, data.scheduleOverrides);
    const doneWorkout = cur.completedInWeek.some((s) => s.date === d);
    const act = activityLogs.find((a) => a.date === d);
    const steps = act?.steps ?? 0;
    const stepTgt = getStepTargetForDate(profile.startDate, d, profile.stepTargetOverride).activeTarget;
    const stepRatio = Math.min(1, steps / Math.max(1, stepTgt));

    let barHeightPct = 22;
    if (doneWorkout) {
      barHeightPct = Math.round(70 + stepRatio * 30);
    } else if (!plan.isRestDay && steps > 0) {
      barHeightPct = Math.round(30 + stepRatio * 30);
    } else if (plan.isRestDay && steps > 0) {
      barHeightPct = Math.round(28 + stepRatio * 20);
    }

    return {
      dateIso: d,
      shortLabel: dayName.slice(0, 1),
      dayName,
      isRestDay: plan.isRestDay,
      workoutCompleted: doneWorkout,
      steps,
      barHeightPct,
    };
  });

  // 7-day rolling weight average trend across the week
  const sortedWeights = [...weightLogs].sort((a, b) => a.date.localeCompare(b.date));
  const weekWeighIns = sortedWeights.filter((w) => w.date >= weekStartIso && w.date <= weekEndIso);
  const startOfWeekRollingAvgKg = calculateRollingWeightAverage(sortedWeights, weekStartIso, 7);
  const endOfWeekRollingAvgKg = calculateRollingWeightAverage(sortedWeights, weekEndIso, 7);
  const weeklyRollingWeightDeltaKg =
    startOfWeekRollingAvgKg !== null && endOfWeekRollingAvgKg !== null
      ? round1(endOfWeekRollingAvgKg - startOfWeekRollingAvgKg)
      : null;

  let goalAlignmentText = '';
  if (weeklyRollingWeightDeltaKg === null) {
    goalAlignmentText = 'Log 3+ morning weigh-ins across a week to reveal a smooth 7-day trend free of daily water noise.';
  } else if (profile.fitnessGoal === 'fat_loss') {
    goalAlignmentText =
      weeklyRollingWeightDeltaKg < 0
        ? `Your 7-day rolling average moved ${weeklyRollingWeightDeltaKg} kg this week, pacing smoothly toward ${profile.targetWeightKg} kg.`
        : '7-day weight trend held steady — focus on consistent nutrition logging and step targets rather than daily scale fluctuations.';
  } else if (profile.fitnessGoal === 'muscle_gain') {
    goalAlignmentText =
      weeklyRollingWeightDeltaKg > 0
        ? `Your 7-day rolling average rose +${weeklyRollingWeightDeltaKg} kg, supporting progressive hypertrophy.`
        : '7-day weight trend held flat — adding modest carbohydrate portions around sessions supports lean gain.';
  } else {
    goalAlignmentText = `Your 7-day rolling average shifted ${weeklyRollingWeightDeltaKg >= 0 ? '+' : ''}${weeklyRollingWeightDeltaKg} kg, holding steady around maintenance.`;
  }

  // Overall consistency & longest streak within the week (consecutive days with >=1 tracked habit)
  let longestStreak = 0;
  let curStreak = 0;
  let activeHabitDays = 0;
  for (const d of cur.dates) {
    const hasHabit =
      foodLogs.some((f) => f.date === d) ||
      waterLogs.some((w) => w.date === d) ||
      cur.completedInWeek.some((s) => s.date === d) ||
      activityLogs.some((a) => a.date === d && a.steps > 0);
    if (hasHabit) {
      activeHabitDays += 1;
      curStreak += 1;
      if (curStreak > longestStreak) longestStreak = curStreak;
    } else {
      curStreak = 0;
    }
  }

  const subScores: number[] = [];
  subScores.push(Math.min(100, Math.round((cur.workoutsCompleted / plannedWorkouts) * 100)));
  if (cur.foodLoggedDaysCount > 0) {
    subScores.push(Math.round((cur.nutritionConsistentDays / cur.foodLoggedDaysCount) * 100));
  }
  if (cur.waterLoggedDaysCount > 0) {
    subScores.push(Math.round((cur.waterGoalHitDays / cur.waterLoggedDaysCount) * 100));
  }
  if (cur.avgDailySteps > 0) {
    subScores.push(Math.min(100, Math.round((cur.stepGoalHitDays / 7) * 100)));
  }
  const overallConsistencyPct =
    subScores.length > 0
      ? Math.round(subScores.reduce((a, b) => a + b, 0) / subScores.length)
      : 0;

  const weeklyPRs = detectPRsInDateRange(workoutSessions, weekStartIso, weekEndIso);

  // Weekly achievements (up to 3)
  const achievements: string[] = [];
  if (weeklyPRs.length > 0) {
    achievements.push(
      `Set ${weeklyPRs.length} Personal Record${weeklyPRs.length > 1 ? 's' : ''} (led by ${weeklyPRs[0].exerciseName} at ${weeklyPRs[0].weightKg} kg)`,
    );
  }
  if (cur.workoutsCompleted >= plannedWorkouts) {
    achievements.push(`Hit ${cur.workoutsCompleted}/${plannedWorkouts} planned workouts across the week`);
  } else if (cur.workoutsCompleted > 0) {
    achievements.push(`Completed ${cur.workoutsCompleted} training session${cur.workoutsCompleted > 1 ? 's' : ''} (${cur.totalVolumeKg.toLocaleString()} kg volume)`);
  }
  if (cur.nutritionConsistentDays >= 4) {
    achievements.push(`Stayed within target calories & protein on ${cur.nutritionConsistentDays} logged days`);
  } else if (cur.waterGoalHitDays >= 4) {
    achievements.push(`Met your hydration goal on ${cur.waterGoalHitDays} days this week`);
  }
  if (cur.stepGoalHitDays >= 4 && achievements.length < 3) {
    achievements.push(`Cleared your daily step goal ${cur.stepGoalHitDays} times (${cur.totalSteps.toLocaleString()} total steps)`);
  }
  if (achievements.length === 0) {
    achievements.push(
      activeHabitDays > 0
        ? `Logged habits across ${activeHabitDays} days to keep visibility on your progress`
        : 'Ready to build momentum into the new Monday–Sunday cycle',
    );
  }

  // Constructive areas to improve (up to 3, non-shaming)
  const areasToImprove: string[] = [];
  if (cur.foodLoggedDaysCount < 4) {
    areasToImprove.push(
      `Food was logged on ${cur.foodLoggedDaysCount} of 7 days — saving favourite meals makes logging a 20-second habit.`,
    );
  } else if (cur.avgProteinG < cur.avgProteinTargetG * 0.9) {
    areasToImprove.push(
      `Weekly protein averaged ${cur.avgProteinG} g vs ${cur.avgProteinTargetG} g target — boosting protein at your first meal bridges that gap.`,
    );
  }
  if (cur.waterLoggedDaysCount === 0 || cur.avgDailyWaterMl < cur.avgWaterTargetMl * 0.85) {
    areasToImprove.push(
      cur.waterLoggedDaysCount === 0
        ? 'Hydration tracking was quiet last week — keep one quick water log after waking up.'
        : `Weekly hydration averaged ${cur.avgDailyWaterMl.toLocaleString()} ml — aim for one extra 500 ml bottle mid-afternoon.`,
    );
  }
  if (cur.workoutsCompleted < plannedWorkouts) {
    areasToImprove.push(
      `Completed ${cur.workoutsCompleted} of ${plannedWorkouts} planned sessions — blocking dedicated gym times on the calendar boosts consistency.`,
    );
  }
  if (cur.stepGoalHitDays < 4 && areasToImprove.length < 3) {
    areasToImprove.push(
      'Daily steps dipped on non-training or busier days — short outdoor walks keep NEAT moving upward.',
    );
  }
  if (areasToImprove.length === 0) {
    areasToImprove.push('Continue progressive overload where reps hit the top of your target range and protect Sunday rest.');
  }

  // 3 Priorities for upcoming week
  const upcomingWeekPriorities: string[] = [
    cur.workoutsCompleted < plannedWorkouts
      ? `Complete ${plannedWorkouts} planned training sessions while protecting Sunday rest`
      : `Progress upper-body & glute lifts gradually across your ${plannedWorkouts}-day split`,
    cur.avgProteinG < cur.avgProteinTargetG * 0.9 || cur.foodLoggedDaysCount < 5
      ? `Log meals consistently and hit ~${profile.proteinTargetG} g protein daily`
      : `Maintain balanced nutrition around ${profile.calorieTarget.toLocaleString()} kcal & ${profile.fibreTargetG} g fibre`,
    cur.avgDailyWaterMl < profile.waterTargetMl * 0.9
      ? `Reach ${profile.waterTargetMl.toLocaleString()} ml water on 5+ days this week`
      : `Log morning weigh-ins on 4+ mornings so your 7-day trend stays crystal clear`,
  ];

  const closingMotivation = pickVariant(
    [
      'Consistency matters more than perfection.',
      'Week by week, steady habits rewrite your baseline.',
      'Trust the trend over the single day — let’s take on this week.',
    ],
    `wk-close-${weekStartIso}`,
  );

  return {
    weekStartIso,
    weekEndIso,
    weekLabel: formatShortWeekRange(weekStartIso, weekEndIso),
    prevWeekStartIso: prevStartIso,
    prevWeekEndIso: prevEndIso,
    firstName,
    isSparseData,
    workoutsCompleted: cur.workoutsCompleted,
    plannedWorkouts,
    prevWeekWorkoutsCompleted: prev.workoutsCompleted,
    workoutDelta,
    comparisonHeadline,
    comparisonSubline,
    dailyBars,
    foodLoggedDaysCount: cur.foodLoggedDaysCount,
    avgDailyCalories: cur.avgDailyCalories,
    avgCalorieTarget: cur.avgCalorieTarget,
    avgProteinG: cur.avgProteinG,
    avgProteinTargetG: cur.avgProteinTargetG,
    avgCarbsG: cur.avgCarbsG,
    avgCarbsTargetG: cur.avgCarbsTargetG,
    avgFatG: cur.avgFatG,
    avgFatTargetG: cur.avgFatTargetG,
    nutritionConsistentDays: cur.nutritionConsistentDays,
    totalVolumeKg: cur.totalVolumeKg,
    prevWeekTotalVolumeKg: prev.totalVolumeKg,
    weeklyPRs,
    totalSteps: cur.totalSteps,
    avgDailySteps: cur.avgDailySteps,
    prevWeekAvgDailySteps: prev.avgDailySteps,
    stepsDeltaPerDay,
    stepGoalHitDays: cur.stepGoalHitDays,
    cardioSessionsCompleted: cur.cardioSessionsCompleted,
    waterLoggedDaysCount: cur.waterLoggedDaysCount,
    avgDailyWaterMl: cur.avgDailyWaterMl,
    avgWaterTargetMl: cur.avgWaterTargetMl,
    waterGoalHitDays: cur.waterGoalHitDays,
    weightWeighInsCount: weekWeighIns.length,
    startOfWeekRollingAvgKg,
    endOfWeekRollingAvgKg,
    weeklyRollingWeightDeltaKg,
    goalWeightLabel: `${profile.targetWeightKg} kg`,
    goalAlignmentText,
    overallConsistencyPct,
    longestActiveHabitStreak: longestStreak,
    achievements: achievements.slice(0, 3),
    areasToImprove: areasToImprove.slice(0, 3),
    upcomingWeekPriorities: upcomingWeekPriorities.slice(0, 3),
    closingMotivation,
  };
}

export function listAvailableDailyRecapDates(
  data: FullAppData,
  todayIso: string = formatDateISO(),
  limit = 21,
): string[] {
  const yesterdayIso = addDaysISO(todayIso, -1);
  const datesSet = new Set<string>();
  if (data.profile.startDate < todayIso) {
    datesSet.add(yesterdayIso);
  }
  for (const f of data.foodLogs) {
    if (f.date < todayIso) datesSet.add(f.date);
  }
  for (const w of data.waterLogs) {
    if (w.date < todayIso) datesSet.add(w.date);
  }
  for (const s of data.workoutSessions) {
    if (s.status === 'completed' && s.date < todayIso) datesSet.add(s.date);
  }
  for (const a of data.activityLogs) {
    if (a.steps > 0 && a.date < todayIso) datesSet.add(a.date);
  }
  return Array.from(datesSet)
    .sort((a, b) => b.localeCompare(a))
    .slice(0, limit);
}

export function listAvailableWeeklyRecapRanges(
  data: FullAppData,
  todayIso: string = formatDateISO(),
  maxWeeks = 10,
): WeeklyRangeOption[] {
  const { startIso: latestWeekStart } = getPreviousCompletedWeekRange(todayIso);
  const earliestDataCandidates = [
    data.profile.startDate,
    ...data.foodLogs.map((f) => f.date),
    ...data.waterLogs.map((w) => w.date),
    ...data.workoutSessions.map((s) => s.date),
    ...data.activityLogs.map((a) => a.date),
  ].filter(Boolean);
  const earliestIso =
    earliestDataCandidates.length > 0
      ? [...earliestDataCandidates].sort((a, b) => a.localeCompare(b))[0]
      : data.profile.startDate;

  const out: WeeklyRangeOption[] = [];
  let cursorStart = latestWeekStart;
  for (let i = 0; i < maxWeeks; i++) {
    const cursorEnd = addDaysISO(cursorStart, 6);
    if (cursorEnd < earliestIso && i > 0) break;
    const workoutsCompleted = new Set(
      data.workoutSessions
        .filter((s) => s.status === 'completed' && s.date >= cursorStart && s.date <= cursorEnd)
        .map((s) => s.date),
    ).size;
    const foodDaysLogged = new Set(
      data.foodLogs
        .filter((f) => f.date >= cursorStart && f.date <= cursorEnd)
        .map((f) => f.date),
    ).size;

    const spanDays = daysBetweenISO(earliestIso, cursorEnd);
    if (spanDays >= 0 || i === 0) {
      out.push({
        weekStartIso: cursorStart,
        weekEndIso: cursorEnd,
        label: formatShortWeekRange(cursorStart, cursorEnd),
        workoutsCompleted,
        foodDaysLogged,
      });
    }
    cursorStart = addDaysISO(cursorStart, -7);
  }
  return out;
}
