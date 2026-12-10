import type {
  ActivityLogEntry,
  DayOfWeek,
  ExerciseDefinition,
  FoodLogEntry,
  SessionExerciseLog,
  UserProfile,
  WaterLogEntry,
  WeightLogEntry,
  WorkoutSession,
} from '../types/fitness';

export interface MacroSummary {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface DailyNutritionSummary {
  consumed: MacroSummary;
  remaining: MacroSummary;
  percentCalories: number;
  percentProtein: number;
  percentCarbs: number;
  percentFat: number;
}

export interface StepPhaseInfo {
  phaseLabel: string;
  rangeLabel: string;
  recommendedTarget: number;
  activeTarget: number;
  weekNumber: number;
}

export interface OverloadGuidance {
  lastPerformanceText: string;
  suggestionText: string;
  suggestedWeightKg: number;
  suggestedReps: number;
  readyToIncrease: boolean;
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function formatDateISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateIso: string, days: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return formatDateISO(dt);
}

export function getDayOfWeekFromISO(dateIso: string): DayOfWeek {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const names: DayOfWeek[] = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  return names[dt.getDay()];
}

export function daysBetweenISO(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const startMs = new Date(sy, sm - 1, sd).getTime();
  const endMs = new Date(ey, em - 1, ed).getTime();
  return Math.floor((endMs - startMs) / (1000 * 60 * 60 * 24));
}

/**
 * Mifflin-St Jeor BMR equation for women:
 * BMR = (10 * weight_kg) + (6.25 * height_cm) - (5 * age) - 161
 */
export function calculateMifflinStJeorBmr(
  weightKg: number,
  heightCm: number,
  age: number,
): number {
  return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age - 161);
}

export function calculateTdeeAndDeficit(profile: UserProfile, latestWeightKg?: number): {
  bmr: number;
  tdee: number;
  suggestedDeficitCalories: number;
  estimatedWeeklyLossKg: number;
} {
  const weight = latestWeightKg ?? profile.startWeightKg;
  const bmr = calculateMifflinStJeorBmr(weight, profile.heightCm, profile.age);
  const tdee = Math.round(bmr * profile.activityMultiplier);
  const suggestedDeficitCalories = Math.max(1300, tdee - 420);
  const dailyDeficit = Math.max(0, tdee - profile.calorieTarget);
  // 7700 kcal ~ 1 kg adipose tissue benchmark
  const estimatedWeeklyLossKg = round1((dailyDeficit * 7) / 7700);
  return {
    bmr,
    tdee,
    suggestedDeficitCalories,
    estimatedWeeklyLossKg,
  };
}

export function summarizeDailyNutrition(
  entries: FoodLogEntry[],
  profile: UserProfile,
): DailyNutritionSummary {
  const consumed = entries.reduce<MacroSummary>(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      proteinG: acc.proteinG + item.proteinG,
      carbsG: acc.carbsG + item.carbsG,
      fatG: acc.fatG + item.fatG,
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
  );

  const rounded: MacroSummary = {
    calories: Math.round(consumed.calories),
    proteinG: round1(consumed.proteinG),
    carbsG: round1(consumed.carbsG),
    fatG: round1(consumed.fatG),
  };

  return {
    consumed: rounded,
    remaining: {
      calories: Math.round(profile.calorieTarget - rounded.calories),
      proteinG: round1(profile.proteinTargetG - rounded.proteinG),
      carbsG: round1(profile.carbsTargetG - rounded.carbsG),
      fatG: round1(profile.fatTargetG - rounded.fatG),
    },
    percentCalories: profile.calorieTarget > 0 ? Math.min(100, Math.round((rounded.calories / profile.calorieTarget) * 100)) : 0,
    percentProtein: profile.proteinTargetG > 0 ? Math.min(100, Math.round((rounded.proteinG / profile.proteinTargetG) * 100)) : 0,
    percentCarbs: profile.carbsTargetG > 0 ? Math.min(100, Math.round((rounded.carbsG / profile.carbsTargetG) * 100)) : 0,
    percentFat: profile.fatTargetG > 0 ? Math.min(100, Math.round((rounded.fatG / profile.fatTargetG) * 100)) : 0,
  };
}

export function sumWaterMl(entries: WaterLogEntry[]): number {
  return entries.reduce((sum, e) => sum + e.amountMl, 0);
}

export function getStepTargetForDate(
  startDateIso: string,
  targetDateIso: string,
  overrideTarget: number | null,
): StepPhaseInfo {
  const elapsedDays = Math.max(0, daysBetweenISO(startDateIso, targetDateIso));
  const weekNumber = Math.floor(elapsedDays / 7) + 1;

  let phaseLabel = 'Weeks 1–2';
  let rangeLabel = '4,000–5,000 steps';
  let recommendedTarget = 4500;

  if (weekNumber >= 13) {
    phaseLabel = 'Months 4–6';
    rangeLabel = '8,000–10,000 steps';
    recommendedTarget = 9000;
  } else if (weekNumber >= 9) {
    phaseLabel = 'Month 3';
    rangeLabel = '7,000–8,000 steps';
    recommendedTarget = 7500;
  } else if (weekNumber >= 5) {
    phaseLabel = 'Month 2';
    rangeLabel = '6,000–7,000 steps';
    recommendedTarget = 6500;
  } else if (weekNumber >= 3) {
    phaseLabel = 'Weeks 3–4';
    rangeLabel = '5,000–6,000 steps';
    recommendedTarget = 5500;
  }

  return {
    phaseLabel,
    rangeLabel,
    recommendedTarget,
    activeTarget: overrideTarget && overrideTarget > 0 ? overrideTarget : recommendedTarget,
    weekNumber,
  };
}

export function calculateRollingWeightAverage(
  logs: WeightLogEntry[],
  anchorDateIso: string,
  windowDays: number,
): number | null {
  const minIso = addDaysISO(anchorDateIso, -(windowDays - 1));
  const relevant = logs.filter((l) => l.date >= minIso && l.date <= anchorDateIso);
  if (relevant.length === 0) return null;
  const total = relevant.reduce((sum, l) => sum + l.weightKg, 0);
  return round1(total / relevant.length);
}

export function getProgressiveOverloadSuggestion(
  exercise: ExerciseDefinition,
  previousLog: SessionExerciseLog | null,
): OverloadGuidance {
  if (!previousLog || previousLog.skipped) {
    return {
      lastPerformanceText: 'No previous session logged yet',
      suggestionText: `Target ${exercise.sets} × ${exercise.repMin}–${exercise.repMax} ${exercise.repUnit} at ${exercise.recommendedWeightKg} kg with controlled form.`,
      suggestedWeightKg: exercise.recommendedWeightKg,
      suggestedReps: exercise.repMin,
      readyToIncrease: false,
    };
  }

  const completedSets = previousLog.sets.filter((s) => s.completed);
  if (completedSets.length === 0) {
    return {
      lastPerformanceText: 'Previous session had 0 completed sets',
      suggestionText: `Start at ${exercise.recommendedWeightKg} kg for ${exercise.repMin} ${exercise.repUnit}.`,
      suggestedWeightKg: exercise.recommendedWeightKg,
      suggestedReps: exercise.repMin,
      readyToIncrease: false,
    };
  }

  const maxWeight = Math.max(...completedSets.map((s) => s.weightKg));
  const repsSummary = completedSets.map((s) => s.reps).join(', ');
  const lastPerformanceText =
    exercise.repUnit === 'reps'
      ? `Last time: ${maxWeight} kg × ${repsSummary} reps`
      : `Last time: ${repsSummary} ${exercise.repUnit}`;

  if (exercise.repUnit !== 'reps') {
    const avgVal = Math.round(
      completedSets.reduce((sum, s) => sum + s.reps, 0) / completedSets.length,
    );
    return {
      lastPerformanceText,
      suggestionText: `Aim to hold or beat ${avgVal} ${exercise.repUnit} with steady breathing.`,
      suggestedWeightKg: maxWeight,
      suggestedReps: Math.min(exercise.repMax, avgVal + 5),
      readyToIncrease: false,
    };
  }

  const allSetsHitCeiling =
    completedSets.length >= exercise.sets &&
    completedSets.every((s) => s.reps >= exercise.repMax && s.weightKg >= maxWeight);

  if (allSetsHitCeiling && exercise.incrementKg > 0) {
    const nextWeight = round1(maxWeight + exercise.incrementKg);
    return {
      lastPerformanceText,
      suggestionText: `All sets reached ${exercise.repMax} reps. Increase to ${nextWeight} kg and reset to ${exercise.repMin} reps.`,
      suggestedWeightKg: nextWeight,
      suggestedReps: exercise.repMin,
      readyToIncrease: true,
    };
  }

  const minRepsHit = Math.min(...completedSets.map((s) => s.reps));
  const nextRepTarget = Math.min(exercise.repMax, minRepsHit + 1);
  return {
    lastPerformanceText,
    suggestionText: `Keep ${maxWeight} kg and aim for ${nextRepTarget}–${exercise.repMax} reps across all ${exercise.sets} sets before adding weight.`,
    suggestedWeightKg: maxWeight,
    suggestedReps: nextRepTarget,
    readyToIncrease: false,
  };
}

export function calculateTransformationStats(params: {
  profile: UserProfile;
  todayIso: string;
  foodLogs: FoodLogEntry[];
  waterLogs: WaterLogEntry[];
  sessions: WorkoutSession[];
  activityLogs: ActivityLogEntry[];
  weightLogs: WeightLogEntry[];
}) {
  const { profile, todayIso, foodLogs, waterLogs, sessions, activityLogs, weightLogs } = params;
  const sortedWeights = [...weightLogs].sort((a, b) => a.date.localeCompare(b.date));
  const latestWeight = sortedWeights.length > 0 ? sortedWeights[sortedWeights.length - 1].weightKg : profile.startWeightKg;
  const weeklyAvgWeight = calculateRollingWeightAverage(sortedWeights, todayIso, 7) ?? latestWeight;
  const monthlyAvgWeight = calculateRollingWeightAverage(sortedWeights, todayIso, 30) ?? latestWeight;
  const goalMidpoint = round1((profile.targetWeightMinKg + profile.targetWeightMaxKg) / 2);
  const totalWeightLost = round1(profile.startWeightKg - weeklyAvgWeight);
  const remainingToGoal = round1(Math.max(0, weeklyAvgWeight - goalMidpoint));

  // Nutrition consistency across logged days
  const foodByDate = new Map<string, FoodLogEntry[]>();
  for (const f of foodLogs) {
    const list = foodByDate.get(f.date) ?? [];
    list.push(f);
    foodByDate.set(f.date, list);
  }
  const loggedFoodDays = Array.from(foodByDate.values());
  let avgDailyCalories = 0;
  let avgDailyProtein = 0;
  let nutritionConsistentDays = 0;
  if (loggedFoodDays.length > 0) {
    let totalCal = 0;
    let totalPro = 0;
    for (const dayEntries of loggedFoodDays) {
      const s = summarizeDailyNutrition(dayEntries, profile);
      totalCal += s.consumed.calories;
      totalPro += s.consumed.proteinG;
      const withinCalBand =
        s.consumed.calories >= profile.calorieTarget * 0.85 &&
        s.consumed.calories <= profile.calorieTarget * 1.12;
      const proteinHit = s.consumed.proteinG >= profile.proteinTargetG * 0.9;
      if (withinCalBand && proteinHit) nutritionConsistentDays += 1;
    }
    avgDailyCalories = Math.round(totalCal / loggedFoodDays.length);
    avgDailyProtein = round1(totalPro / loggedFoodDays.length);
  }
  const nutritionConsistencyPct =
    loggedFoodDays.length > 0
      ? Math.round((nutritionConsistentDays / loggedFoodDays.length) * 100)
      : 0;

  // Hydration consistency
  const waterByDate = new Map<string, number>();
  for (const w of waterLogs) {
    waterByDate.set(w.date, (waterByDate.get(w.date) ?? 0) + w.amountMl);
  }
  const waterDays = Array.from(waterByDate.values());
  const avgDailyWaterMl =
    waterDays.length > 0
      ? Math.round(waterDays.reduce((a, b) => a + b, 0) / waterDays.length)
      : 0;
  const waterTargetDays = waterDays.filter((ml) => ml >= profile.waterTargetMl).length;
  const hydrationConsistencyPct =
    waterDays.length > 0 ? Math.round((waterTargetDays / waterDays.length) * 100) : 0;

  // Training consistency: completed sessions vs scheduled non-rest days since startDate (6/7 ratio)
  const completedWorkouts = sessions.filter((s) => s.status === 'completed');
  const elapsedDays = Math.max(1, daysBetweenISO(profile.startDate, todayIso) + 1);
  let scheduledTrainingDays = 0;
  for (let i = 0; i < elapsedDays; i++) {
    const iso = addDaysISO(profile.startDate, i);
    if (getDayOfWeekFromISO(iso) !== 'Sunday') scheduledTrainingDays += 1;
  }
  const trainingConsistencyPct =
    scheduledTrainingDays > 0
      ? Math.min(100, Math.round((completedWorkouts.length / scheduledTrainingDays) * 100))
      : 0;

  // Steps & Cardio consistency
  const avgDailySteps =
    activityLogs.length > 0
      ? Math.round(activityLogs.reduce((sum, a) => sum + a.steps, 0) / activityLogs.length)
      : 0;
  const stepGoalHitDays = activityLogs.filter((a) => {
    const target = getStepTargetForDate(profile.startDate, a.date, profile.stepTargetOverride).activeTarget;
    return a.steps >= target;
  }).length;
  const activityConsistencyPct =
    activityLogs.length > 0 ? Math.round((stepGoalHitDays / activityLogs.length) * 100) : 0;
  const cardioDates = new Set<string>();
  for (const s of completedWorkouts) {
    if (s.day === 'Wednesday' || s.day === 'Friday') cardioDates.add(s.date);
  }
  for (const a of activityLogs) {
    if (a.cardioCompleted) cardioDates.add(a.date);
  }
  const cardioSessionsCompleted = cardioDates.size;

  return {
    latestWeight,
    weeklyAvgWeight,
    monthlyAvgWeight,
    goalMidpoint,
    totalWeightLost,
    remainingToGoal,
    avgDailyCalories,
    avgDailyProtein,
    nutritionConsistencyPct,
    loggedFoodDaysCount: loggedFoodDays.length,
    avgDailyWaterMl,
    waterTargetDays,
    waterLoggedDaysCount: waterDays.length,
    hydrationConsistencyPct,
    workoutsCompletedCount: completedWorkouts.length,
    scheduledTrainingDays,
    trainingConsistencyPct,
    avgDailySteps,
    stepGoalHitDays,
    activityLoggedDaysCount: activityLogs.length,
    activityConsistencyPct,
    cardioSessionsCompleted,
  };
}
