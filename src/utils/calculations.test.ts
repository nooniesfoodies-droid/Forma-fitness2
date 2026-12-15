import test from 'node:test';
import assert from 'node:assert/strict';
import {
  barWidthPct,
  buildNutritionHistory,
  calorieDayStatus,
  summarizeNutritionWeek,
  calculateAdaptiveTdee,
  calculateAgeFromDob,
  calculateBmi,
  calculateComprehensivePlan,
  calculateEmaTrendWeight,
  calculateKatchMcArdleBmr,
  calculateMacroTargets,
  calculateMifflinStJeorBmr,
  calculateRollingWeightAverage,
  calculateSafetyCalorieFloor,
  calculateTransformationStats,
  evaluateWeeklyCheckIn,
  getProgressiveOverloadSuggestion,
  getStepTargetForDate,
  normalizeProfile,
  simulateRealisticProjection,
  summarizeDailyNutrition,
  sumWaterMl,
  validateProfileMetrics,
} from './calculations';
import { validateBackupJson } from '../db/idb';
import type {
  ActivityLogEntry,
  ExerciseDefinition,
  FoodLogEntry,
  SessionExerciseLog,
  UserProfile,
  WaterLogEntry,
  WeightLogEntry,
  WorkoutSession,
} from '../types/fitness';

const sampleProfile: UserProfile = {
  name: 'Personal Profile',
  dateOfBirth: '2000-12-20',
  age: 25,
  sex: 'female',
  heightCm: 153,
  startWeightKg: 65,
  currentWeightKg: 65,
  targetWeightKg: 52.5,
  targetWeightMinKg: 52,
  targetWeightMaxKg: 53,
  bodyFatPct: null,
  activityLevel: 'moderately_active',
  weeklyTrainingDays: 5,
  fitnessGoal: 'fat_loss',
  targetLossRatePctPerWeek: 0.7,
  weightChangeRateKgPerWeek: 0.46,
  proteinPerKgGoal: 2.0,
  weeklyCheckInMode: 'ask',
  plannedMaintenanceWeeksEnabled: false,
  lastCheckInDate: null,
  lastAdaptiveTdeeKcal: null,
  lastAdaptiveTdeeUpdatedDate: null,
  activeMaintenanceWeekStart: null,
  dietingWeeksCompleted: 0,
  dismissedCheckInWeekKey: null,
  cycleTrackingEnabled: false,
  startDate: '2026-11-01',
  calorieTarget: 1450,
  proteinTargetG: 105,
  carbsTargetG: 150,
  fatTargetG: 48,
  fibreTargetG: 25,
  waterTargetMl: 2200,
  stepTargetOverride: null,
  darkMode: false,
  themeMode: 'system',
  dailyRecapEnabled: true,
  weeklyRecapEnabled: true,
  recapAutoAdvance: true,
  recapDurationSec: 7,
  recapMotivationalEnabled: true,
  timerSoundEnabled: true,
  timerVibrationEnabled: true,
  activityMultiplier: 1.55,
};

test('Mifflin-St Jeor BMR calculates accurately for 25yo female and male 153cm 65kg', () => {
  // Female: 10*65 + 6.25*153 - 5*25 - 161 = 1320.25 -> 1320
  assert.equal(calculateMifflinStJeorBmr(65, 153, 25, 'female'), 1320);
  // Male: 10*65 + 6.25*153 - 5*25 + 5 = 1486.25 -> 1486
  assert.equal(calculateMifflinStJeorBmr(65, 153, 25, 'male'), 1486);
});

test('summarizeDailyNutrition aggregates consumed and remaining macros accurately', () => {
  const entries: FoodLogEntry[] = [
    {
      id: '1',
      date: '2026-12-09',
      mealType: 'Breakfast',
      name: 'Greek Yogurt & Oats',
      grams: 200,
      calories: 380,
      proteinG: 28,
      carbsG: 45,
      fatG: 9,
      source: 'whole_food_db',
      isEstimated: false,
      createdAt: '2026-12-09T08:00:00Z',
    },
    {
      id: '2',
      date: '2026-12-09',
      mealType: 'Lunch',
      name: 'Chicken Salad',
      grams: 300,
      calories: 470,
      proteinG: 42,
      carbsG: 35,
      fatG: 16,
      source: 'manual',
      isEstimated: true,
      createdAt: '2026-12-09T13:00:00Z',
    },
  ];
  const summary = summarizeDailyNutrition(entries, sampleProfile);
  assert.equal(summary.consumed.calories, 850);
  assert.equal(summary.consumed.proteinG, 70);
  assert.equal(summary.remaining.calories, 600);
  assert.equal(summary.remaining.proteinG, 35);
});

test('summarizeDailyNutrition reports real percentages above 100 when targets are exceeded', () => {
  const big = (id: string, date: string, cal: number, pro: number, createdAt: string): FoodLogEntry => ({
    id,
    date,
    mealType: 'Dinner',
    name: `Feast ${id}`,
    grams: 500,
    calories: cal,
    proteinG: pro,
    carbsG: 10,
    fatG: 10,
    source: 'manual',
    isEstimated: true,
    createdAt,
  });
  const over = summarizeDailyNutrition(
    [big('a', '2026-12-10', sampleProfile.calorieTarget * 1.5, sampleProfile.proteinTargetG * 2, '2026-12-10T19:00:00Z')],
    sampleProfile,
  );
  assert.equal(over.percentCalories, 150);
  assert.equal(over.percentProtein, 200);
  assert.ok(over.remaining.calories < 0);
  assert.equal(barWidthPct(over.percentCalories), 100);
  assert.equal(barWidthPct(-5), 0);
  assert.equal(barWidthPct(42), 42);
});

test('buildNutritionHistory groups by day, newest first, with per-day totals', () => {
  const mk = (id: string, date: string, cal: number, at: string): FoodLogEntry => ({
    id,
    date,
    mealType: 'Lunch',
    name: id,
    grams: 100,
    calories: cal,
    proteinG: 10,
    carbsG: 20,
    fatG: 5,
    source: 'manual',
    isEstimated: true,
    createdAt: at,
  });
  const days = buildNutritionHistory(
    [
      mk('b2', '2026-12-08', 200, '2026-12-08T13:00:00Z'),
      mk('a1', '2026-12-10', 300, '2026-12-10T08:00:00Z'),
      mk('b1', '2026-12-08', 100, '2026-12-08T09:00:00Z'),
    ],
    sampleProfile,
  );
  assert.deepEqual(days.map((d) => d.date), ['2026-12-10', '2026-12-08']);
  assert.equal(days[1].summary.consumed.calories, 300);
  assert.deepEqual(days[1].entries.map((e) => e.id), ['b1', 'b2']); // oldest first within a day
  assert.deepEqual(buildNutritionHistory([], sampleProfile), []);
});

test('calorieDayStatus classifies calendar days', () => {
  assert.equal(calorieDayStatus(false, 0), 'none');
  assert.equal(calorieDayStatus(true, 40), 'low');
  assert.equal(calorieDayStatus(true, 85), 'good');
  assert.equal(calorieDayStatus(true, 100), 'good');
  assert.equal(calorieDayStatus(true, 101), 'over');
});

test('summarizeNutritionWeek builds a Monday-first week with totals, averages and weekly percentages', () => {
  const mk = (id: string, date: string, cal: number): FoodLogEntry => ({
    id,
    date,
    mealType: 'Lunch',
    name: id,
    grams: 100,
    calories: cal,
    proteinG: 50,
    carbsG: 100,
    fatG: 20,
    source: 'manual',
    isEstimated: true,
    createdAt: `${date}T12:00:00Z`,
  });
  const cal = sampleProfile.calorieTarget;
  // 2026-12-09 is a Wednesday; its week runs Mon 2026-12-07 to Sun 2026-12-13.
  const week = summarizeNutritionWeek(
    [
      mk('a', '2026-12-07', cal * 1.5), // over
      mk('b', '2026-12-09', cal * 0.5),
      mk('c', '2026-12-06', 999), // previous Sunday: must be excluded
      mk('d', '2026-12-14', 999), // next Monday: must be excluded
    ],
    sampleProfile,
    '2026-12-09',
  );
  assert.equal(week.weekStart, '2026-12-07');
  assert.equal(week.weekEnd, '2026-12-13');
  assert.equal(week.days.length, 7);
  assert.equal(week.days[0].date, '2026-12-07');
  assert.equal(week.days[6].date, '2026-12-13');
  assert.equal(week.loggedDays, 2);
  assert.equal(week.totals.calories, Math.round(cal * 2));
  assert.equal(week.averagePerLoggedDay.calories, Math.round(cal));
  assert.equal(week.weeklyTarget.calories, cal * 7);
  assert.equal(week.percentOfWeeklyTarget.calories, Math.round((2 / 7) * 100));
  assert.equal(week.daysOverCalories, 1);
  const empty = summarizeNutritionWeek([], sampleProfile, '2026-12-09');
  assert.equal(empty.loggedDays, 0);
  assert.equal(empty.averagePerLoggedDay.calories, 0);
});

test('gradual step target progresses across the 6-month phases and respects override', () => {
  assert.equal(getStepTargetForDate('2026-11-01', '2026-11-10', null).activeTarget, 4500);
  assert.equal(getStepTargetForDate('2026-11-01', '2026-11-20', null).activeTarget, 5500);
  assert.equal(getStepTargetForDate('2026-11-01', '2026-12-05', null).activeTarget, 6500);
  assert.equal(getStepTargetForDate('2026-11-01', '2027-01-10', null).activeTarget, 7500);
  assert.equal(getStepTargetForDate('2026-11-01', '2027-02-15', null).activeTarget, 9000);
  assert.equal(getStepTargetForDate('2026-11-01', '2026-11-10', 8000).activeTarget, 8000);
});

test('EMA trend weight smooths water/salt spikes and falls back to 7-day rolling under 7 entries', () => {
  const fewLogs: WeightLogEntry[] = [
    { id: '1', date: '2026-12-05', weightKg: 64.9 },
    { id: '2', date: '2026-12-06', weightKg: 64.4 },
    { id: '3', date: '2026-12-07', weightKg: 64.2 },
    { id: '4', date: '2026-12-09', weightKg: 64.1 },
  ];
  const rollingFallback = calculateEmaTrendWeight(fewLogs, 65);
  assert.equal(rollingFallback.method, 'rolling_7d');
  assert.equal(rollingFallback.trendWeightKg, 64.4);

  const fullLogs: WeightLogEntry[] = [
    { id: '1', date: '2026-12-01', weightKg: 65.0 },
    { id: '2', date: '2026-12-02', weightKg: 64.9 },
    { id: '3', date: '2026-12-03', weightKg: 64.8 },
    { id: '4', date: '2026-12-04', weightKg: 64.7 },
    { id: '5', date: '2026-12-05', weightKg: 66.5 }, // +1.8 kg salty meal / water spike
    { id: '6', date: '2026-12-06', weightKg: 64.6 },
    { id: '7', date: '2026-12-07', weightKg: 64.5 },
  ];
  const emaResult = calculateEmaTrendWeight(fullLogs, 65);
  assert.equal(emaResult.method, 'ema');
  // Day 5 spike should barely move EMA (~+0.15 kg instead of +1.8 kg)
  const day5 = emaResult.series.find((p) => p.date === '2026-12-05');
  assert.ok(day5 && day5.trendWeightKg < 65.2);
  assert.equal(calculateRollingWeightAverage(fullLogs, '2026-12-07', 7), 65.0);
});

test('progressive overload recommends weight increase when all sets hit rep ceiling', () => {
  const exercise: ExerciseDefinition = {
    id: 'db-ohp',
    name: 'Seated Dumbbell Shoulder Press',
    category: 'compound',
    equipment: 'Dumbbells (2–20 kg) + Incline Bench',
    primaryMuscles: ['shoulders'],
    secondaryMuscles: ['triceps', 'core'],
    sets: 3,
    repMin: 6,
    repMax: 8,
    repUnit: 'reps',
    recommendedWeightKg: 0,
    incrementKg: 2,
    restSeconds: 120,
    poseKey: 'overhead_press',
    instructions: ['Press overhead smoothly.'],
    breathing: 'Exhale while pressing overhead; inhale as dumbbells lower under control.',
    commonMistakes: ['Flaring ribs.'],
    safetyTips: ['Keep core braced and avoid hyperextending lower back.'],
    alternatives: [],
  };

  const prevReady: SessionExerciseLog = {
    exerciseId: 'db-ohp',
    exerciseName: 'Seated Dumbbell Shoulder Press',
    category: 'compound',
    restSeconds: 120,
    repUnit: 'reps',
    skipped: false,
    sets: [
      { setNumber: 1, targetReps: 8, reps: 8, weightKg: 8, completed: true },
      { setNumber: 2, targetReps: 8, reps: 8, weightKg: 8, completed: true },
      { setNumber: 3, targetReps: 8, reps: 8, weightKg: 8, completed: true },
    ],
  };

  const overloadReady = getProgressiveOverloadSuggestion(exercise, prevReady);
  assert.equal(overloadReady.readyToIncrease, true);
  assert.equal(overloadReady.suggestedWeightKg, 10);
  assert.equal(overloadReady.suggestedReps, 6);

  const prevBuilding: SessionExerciseLog = {
    ...prevReady,
    sets: [
      { setNumber: 1, targetReps: 8, reps: 8, weightKg: 8, completed: true },
      { setNumber: 2, targetReps: 8, reps: 7, weightKg: 8, completed: true },
      { setNumber: 3, targetReps: 8, reps: 6, weightKg: 8, completed: true },
    ],
  };
  const overloadHold = getProgressiveOverloadSuggestion(exercise, prevBuilding);
  assert.equal(overloadHold.readyToIncrease, false);
  assert.equal(overloadHold.suggestedWeightKg, 8);
  assert.equal(overloadHold.suggestedReps, 7);
});

test('sumWaterMl and calculateTransformationStats use trend weight and deduplicate cardio dates', () => {
  const waterLogs: WaterLogEntry[] = [
    { id: 'w1', date: '2026-11-02', time: '09:00', amountMl: 500 },
    { id: 'w2', date: '2026-11-02', time: '14:00', amountMl: 1800 },
  ];
  assert.equal(sumWaterMl(waterLogs), 2300);

  const sessions: WorkoutSession[] = [
    {
      id: 'ws1',
      date: '2026-11-04',
      day: 'Wednesday',
      workoutTitle: 'Conditioning & Core',
      startedAt: '2026-11-04T08:00:00Z',
      elapsedSeconds: 1800,
      status: 'completed',
      exercises: [],
    },
  ];
  const activityLogs: ActivityLogEntry[] = [
    {
      date: '2026-11-04',
      steps: 6200,
      walkingMinutes: 25,
      walkingDistanceKm: 2,
      cyclingMinutes: 20,
      cardioCompleted: true,
    },
    {
      date: '2026-11-05',
      steps: 4800,
      walkingMinutes: 20,
      walkingDistanceKm: 1.6,
      cyclingMinutes: 15,
      cardioCompleted: true,
    },
  ];
  const weightLogs: WeightLogEntry[] = [
    { id: 'wt1', date: '2026-11-01', weightKg: 65.0 },
    { id: 'wt2', date: '2026-11-05', weightKg: 64.2 },
  ];

  const stats = calculateTransformationStats({
    profile: sampleProfile,
    todayIso: '2026-11-05',
    foodLogs: [],
    waterLogs,
    sessions,
    activityLogs,
    weightLogs,
  });

  assert.equal(stats.cardioSessionsCompleted, 2);
  assert.equal(stats.weeklyAvgWeight, 64.6);
  assert.equal(stats.trendWeightKg, 64.6);
  assert.equal(stats.avgDailySteps, 5500);
  assert.equal(stats.hydrationConsistencyPct, 100);
});

test('calculateAgeFromDob, calculateBmi, and calculateKatchMcArdleBmr compute accurately', () => {
  assert.equal(calculateAgeFromDob('2000-12-20', '2026-12-10'), 25);
  assert.equal(calculateAgeFromDob('2000-12-10', '2026-12-10'), 26);
  assert.equal(calculateAgeFromDob('invalid-date', '2026-12-10'), null);

  const normal = calculateBmi(52.5, 153);
  assert.equal(normal.category, 'Normal weight');
  assert.ok(normal.bmi >= 22 && normal.bmi <= 23);
  assert.equal(calculateBmi(65, 153).bmi, 27.8);

  assert.equal(calculateKatchMcArdleBmr(65, null), null);
  const katch = calculateKatchMcArdleBmr(65, 28);
  assert.ok(katch !== null);
  assert.equal(katch.leanBodyMassKg, 46.8);
  assert.equal(katch.bmr, 1381);
});

test('safety calorie floor respects Math.max(sexMin, activeBmr) and % target rate scales with weight', () => {
  // Sample female (1320 BMR) floor = 1320; tiny older female (BMR 1111) clamps at 1200; male min = 1500
  assert.equal(calculateSafetyCalorieFloor('female', 1320), 1320);
  assert.equal(calculateSafetyCalorieFloor('female', 1111), 1200);
  assert.equal(calculateSafetyCalorieFloor('male', 1350), 1500);
  assert.equal(calculateSafetyCalorieFloor('male', 1750), 1750);

  const aggressivePlan = calculateComprehensivePlan(
    {
      ...sampleProfile,
      activityLevel: 'sedentary',
      targetLossRatePctPerWeek: 1.0,
    },
    '2026-12-10',
  );
  assert.equal(aggressivePlan.safetyFloorApplied, true);
  assert.equal(aggressivePlan.minSafeCalories, 1320);
  assert.equal(aggressivePlan.recommendedCalories, 1320);

  // Target kg/week shrinks naturally as trend weight gets lighter at same 0.7%/week
  const heavyPlan = calculateComprehensivePlan({ ...sampleProfile, currentWeightKg: 70 }, '2026-12-10');
  const lighterPlan = calculateComprehensivePlan({ ...sampleProfile, currentWeightKg: 55 }, '2026-12-10');
  assert.equal(heavyPlan.targetLossRateKgPerWeek, 0.49);
  assert.equal(lighterPlan.targetLossRateKgPerWeek, 0.38);
});

test('validateProfileMetrics blocks BMI < 18.5 target weight and warns above 1.0%/wk', () => {
  const bmiBlocked = validateProfileMetrics(
    {
      ...sampleProfile,
      heightCm: 165,
      targetWeightKg: 48, // BMI 17.6 < 18.5
    },
    '2026-12-10',
  );
  assert.equal(bmiBlocked.valid, false);
  assert.match(bmiBlocked.errors.targetWeightKg ?? '', /18\.5/);

  const fastWarning = validateProfileMetrics(
    {
      ...sampleProfile,
      targetLossRatePctPerWeek: 1.2,
    },
    '2026-12-10',
  );
  assert.equal(fastWarning.valid, true);
  assert.ok(fastWarning.warnings.some((w) => /1\.0%/.test(w)));

  const invalid = validateProfileMetrics(
    {
      ...sampleProfile,
      dateOfBirth: '2014-01-01',
      heightCm: 90,
      bodyFatPct: 3,
      targetLossRatePctPerWeek: 2.0,
    },
    '2026-12-10',
  );
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.dateOfBirth);
  assert.ok(invalid.errors.heightCm);
  assert.ok(invalid.errors.bodyFatPct);
  assert.ok(invalid.errors.targetLossRatePctPerWeek);
});

test('calculateAdaptiveTdee locks until thresholds met, excludes <800 kcal days, blends 50-80%, and clamps +-100 kcal/wk', () => {
  const lockedWeights: WeightLogEntry[] = [
    { id: 'w1', date: '2026-12-01', weightKg: 65.0 },
    { id: 'w2', date: '2026-12-05', weightKg: 64.7 },
    { id: 'w3', date: '2026-12-10', weightKg: 64.4 },
  ];
  const lockedFood: FoodLogEntry[] = Array.from({ length: 10 }, (_, idx) => ({
    id: `f-${idx}`,
    date: `2026-12-${String(idx + 1).padStart(2, '0')}`,
    mealType: 'Lunch' as const,
    name: 'Meal',
    grams: 400,
    calories: 1500,
    proteinG: 110,
    carbsG: 140,
    fatG: 50,
    source: 'manual' as const,
    isEstimated: false,
    createdAt: '2026-12-10T12:00:00Z',
  }));
  // Only 3 weigh-ins and 10 days -> locked
  const locked = calculateAdaptiveTdee({
    profile: sampleProfile,
    weightLogs: lockedWeights,
    foodLogs: lockedFood,
    referenceIso: '2026-12-10',
  });
  assert.equal(locked.isUnlocked, false);
  assert.equal(locked.observedTdee, null);

  // Full 21-day window: 21 weigh-ins, 16 valid >= 800 kcal days + 2 incomplete 500 kcal days that MUST be excluded
  const startIso = '2026-11-20';
  const weightLogs: WeightLogEntry[] = [];
  const foodLogs: FoodLogEntry[] = [];
  for (let d = 0; d < 21; d++) {
    const dt = new Date(2026, 10, 20 + d);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    weightLogs.push({
      id: `wt-${d}`,
      date: iso,
      weightKg: Number((65.0 - d * 0.05).toFixed(2)),
    });
    if (d < 16) {
      foodLogs.push({
        id: `fd-${d}`,
        date: iso,
        mealType: 'Dinner',
        name: 'Balanced Day',
        grams: 500,
        calories: 1550,
        proteinG: 115,
        carbsG: 150,
        fatG: 50,
        source: 'manual',
        isEstimated: false,
        createdAt: `${iso}T19:00:00Z`,
      });
    } else if (d < 18) {
      // Incomplete < 800 kcal days should be excluded so avgDailyCalories remains 1550
      foodLogs.push({
        id: `fd-inc-${d}`,
        date: iso,
        mealType: 'Breakfast',
        name: 'Coffee & Snack',
        grams: 120,
        calories: 450,
        proteinG: 12,
        carbsG: 45,
        fatG: 18,
        source: 'manual',
        isEstimated: false,
        createdAt: `${iso}T09:00:00Z`,
      });
    }
  }

  const unlocked = calculateAdaptiveTdee({
    profile: { ...sampleProfile, startDate: startIso },
    weightLogs,
    foodLogs,
    referenceIso: '2026-12-10',
    previousAdaptiveTdeeKcal: 2100,
  });
  assert.equal(unlocked.isUnlocked, true);
  assert.equal(unlocked.validFoodDays, 16);
  assert.equal(unlocked.avgDailyCalories, 1550);
  assert.ok(unlocked.observedBlendRatio >= 0.5 && unlocked.observedBlendRatio <= 0.8);
  // Clamped to within +-100 kcal of previousAdaptiveTdeeKcal (2100)
  assert.ok(Math.abs(unlocked.blendedTdee - 2100) <= 100);
});

test('calculateMacroTargets locks protein >= 1.6 g/kg trend, enforces fat floor and >= 100 g carbs', () => {
  const highCalMacros = calculateMacroTargets({
    calories: 1900,
    trendWeightKg: 65,
    targetWeightKg: 52.5,
    proteinPerKgGoal: 2.0,
  });
  // Protein: max(2.0 * 52.5 = 105, 1.6 * 65 = 104) -> 105 g
  assert.equal(highCalMacros.proteinG, 105);
  assert.ok(highCalMacros.fatG >= Math.round(0.6 * 65));
  assert.ok(highCalMacros.carbsG >= 100);

  const lowerCalMacros = calculateMacroTargets({
    calories: 1400,
    trendWeightKg: 65,
    targetWeightKg: 52.5,
    proteinPerKgGoal: 2.0,
  });
  // Protein stays fixed when calories drop
  assert.equal(lowerCalMacros.proteinG, highCalMacros.proteinG);
  assert.ok(lowerCalMacros.fatG >= Math.max(Math.round(0.6 * 65), Math.round((1400 * 0.2) / 9)));
  assert.ok(lowerCalMacros.carbsG >= 100);
});

test('evaluateWeeklyCheckIn triggers on Monday, adjusts +125/-100 with 5-day check, and protects safety floor', () => {
  // Low intake protection: 7-day avg < safety floor emits calm notice and never drops calories
  const lowLogs: FoodLogEntry[] = [1, 2, 3, 4, 5].map((day) => ({
    id: `low-${day}`,
    date: `2026-12-0${day + 2}`,
    mealType: 'Lunch',
    name: 'Small Lunch',
    grams: 300,
    calories: 1050,
    proteinG: 80,
    carbsG: 90,
    fatG: 35,
    source: 'manual',
    isEstimated: false,
    createdAt: '2026-12-07T12:00:00Z',
  }));
  const lowCheck = evaluateWeeklyCheckIn({
    profile: { ...sampleProfile, calorieTarget: 1450 },
    weightLogs: [{ id: 'w1', date: '2026-12-07', weightKg: 64.5 }],
    foodLogs: lowLogs,
    todayIso: '2026-12-07', // Monday
  });
  assert.equal(lowCheck.isDue, true);
  assert.equal(lowCheck.lowIntakeBelowFloor, true);
  assert.ok(lowCheck.lowIntakeMessage && lowCheck.lowIntakeMessage.includes('preserving') || lowCheck.lowIntakeMessage?.includes('preserve'));
  assert.ok(lowCheck.recommendedCalories >= 1320);

  // Too slow across 2 consecutive weeks + >= 5 valid food days/week -> -100 kcal
  const steadyWeights: WeightLogEntry[] = Array.from({ length: 22 }, (_, i) => {
    const dt = new Date(2026, 10, 16 + i);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    return { id: `sw-${i}`, date: iso, weightKg: 65.0 }; // 0% loss across 2 weeks
  });
  const goodFood: FoodLogEntry[] = Array.from({ length: 14 }, (_, i) => {
    const dt = new Date(2026, 10, 24 + i);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    return {
      id: `gf-${i}`,
      date: iso,
      mealType: 'Dinner',
      name: 'Logged Day',
      grams: 500,
      calories: 1600,
      proteinG: 110,
      carbsG: 150,
      fatG: 50,
      source: 'manual',
      isEstimated: false,
      createdAt: `${iso}T18:00:00Z`,
    };
  });
  const slowCheck = evaluateWeeklyCheckIn({
    profile: { ...sampleProfile, startDate: '2026-11-16', calorieTarget: 1600 },
    weightLogs: steadyWeights,
    foodLogs: goodFood,
    todayIso: '2026-12-07',
  });
  assert.equal(slowCheck.adjustmentKcal, -100);
  assert.equal(slowCheck.recommendedCalories, 1500);

  // Fewer than 5 logged days in a week must NOT lower calories (-100 blocked)
  const sparseFood = goodFood.slice(0, 4);
  const sparseSlowCheck = evaluateWeeklyCheckIn({
    profile: { ...sampleProfile, startDate: '2026-11-16', calorieTarget: 1600 },
    weightLogs: steadyWeights,
    foodLogs: sparseFood,
    todayIso: '2026-12-07',
  });
  assert.notEqual(sparseSlowCheck.adjustmentKcal, -100);

  // Losing > 1.0%/week across 2 consecutive weeks -> raises by +125 kcal
  const fastLossWeights: WeightLogEntry[] = Array.from({ length: 22 }, (_, i) => {
    const dt = new Date(2026, 10, 16 + i);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    return { id: `fl-${i}`, date: iso, weightKg: Number((68.0 - i * 0.28).toFixed(2)) };
  });
  const fastCheck = evaluateWeeklyCheckIn({
    profile: { ...sampleProfile, startDate: '2026-11-16', calorieTarget: 1450 },
    weightLogs: fastLossWeights,
    foodLogs: goodFood,
    todayIso: '2026-12-07',
  });
  assert.equal(fastCheck.adjustmentKcal, 125);
  assert.equal(fastCheck.recommendedCalories, 1575);
});

test('simulateRealisticProjection outputs optimistic-conservative date range, 6-month weight, and extends with maintenance weeks', () => {
  const withoutBreaks = simulateRealisticProjection({
    profile: { ...sampleProfile, plannedMaintenanceWeeksEnabled: false },
    trendWeightKg: 65,
    dailyCalories: 1500,
    safetyFloor: 1320,
    startingTdee: 2046,
    referenceIso: '2026-12-10',
  });
  assert.equal(withoutBreaks.status, 'loss');
  assert.ok(withoutBreaks.optimisticWeeks !== null && withoutBreaks.conservativeWeeks !== null);
  assert.ok(withoutBreaks.optimisticWeeks <= withoutBreaks.conservativeWeeks);
  assert.ok(withoutBreaks.optimisticDateIso && withoutBreaks.conservativeDateIso);
  assert.ok(withoutBreaks.projectedWeightAt6MonthsKg < 65);
  assert.equal(withoutBreaks.maintenanceWeeksIncluded, 0);

  const withBreaks = simulateRealisticProjection({
    profile: { ...sampleProfile, plannedMaintenanceWeeksEnabled: true },
    trendWeightKg: 65,
    dailyCalories: 1500,
    safetyFloor: 1320,
    startingTdee: 2046,
    referenceIso: '2026-12-10',
  });
  assert.ok(withBreaks.maintenanceWeeksIncluded >= 1);
  assert.ok((withBreaks.realisticWeeks ?? 0) > (withoutBreaks.realisticWeeks ?? 0));
});

test('normalizeProfile & validateBackupJson migrate legacy profiles safely without dropping history', () => {
  const legacyBackup = JSON.stringify({
    profile: {
      name: 'Legacy User',
      age: 25,
      heightCm: 153,
      startWeightKg: 65,
      targetWeightMinKg: 52,
      targetWeightMaxKg: 53,
      weightChangeRateKgPerWeek: 0.45,
      startDate: '2026-11-01',
      calorieTarget: 1450,
      proteinTargetG: 105,
      carbsTargetG: 150,
      fatTargetG: 48,
      waterTargetMl: 2200,
      stepTargetOverride: null,
      darkMode: false,
      timerSoundEnabled: true,
      timerVibrationEnabled: true,
      activityMultiplier: 1.425,
    },
    weightLogs: [{ id: 'w1', date: '2026-12-09', weightKg: 63.8 }],
  });

  const migrated = validateBackupJson(legacyBackup);
  assert.equal(migrated.profile.sex, 'female');
  assert.equal(migrated.profile.currentWeightKg, 63.8);
  assert.equal(migrated.profile.targetWeightKg, 52.5);
  assert.equal(migrated.profile.calorieTarget, 1450);
  assert.ok(
    migrated.profile.targetLossRatePctPerWeek >= 0.5 &&
      migrated.profile.targetLossRatePctPerWeek <= 1.0,
  );
  assert.equal(migrated.profile.weeklyCheckInMode, 'ask');
  assert.equal(migrated.profile.plannedMaintenanceWeeksEnabled, false);
  assert.ok(migrated.profile.dateOfBirth.length === 10);

  const normalizedStandalone = normalizeProfile(undefined, '2026-12-10');
  assert.equal(normalizedStandalone.age, 25);
});

