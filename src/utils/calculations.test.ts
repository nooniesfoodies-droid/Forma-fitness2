import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAgeFromDob,
  calculateBmi,
  calculateComprehensivePlan,
  calculateKatchMcArdleBmr,
  calculateMifflinStJeorBmr,
  calculateRollingWeightAverage,
  calculateTransformationStats,
  getProgressiveOverloadSuggestion,
  getStepTargetForDate,
  normalizeProfile,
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
  weightChangeRateKgPerWeek: 0.5,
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

test('gradual step target progresses across the 6-month phases and respects override', () => {
  assert.equal(getStepTargetForDate('2026-11-01', '2026-11-10', null).activeTarget, 4500);
  assert.equal(getStepTargetForDate('2026-11-01', '2026-11-20', null).activeTarget, 5500);
  assert.equal(getStepTargetForDate('2026-11-01', '2026-12-05', null).activeTarget, 6500);
  assert.equal(getStepTargetForDate('2026-11-01', '2027-01-10', null).activeTarget, 7500);
  assert.equal(getStepTargetForDate('2026-11-01', '2027-02-15', null).activeTarget, 9000);
  assert.equal(getStepTargetForDate('2026-11-01', '2026-11-10', 8000).activeTarget, 8000);
});

test('7-day rolling weight average smooths daily fluctuations', () => {
  const logs: WeightLogEntry[] = [
    { id: '1', date: '2026-12-03', weightKg: 64.8 },
    { id: '2', date: '2026-12-04', weightKg: 64.5 },
    { id: '3', date: '2026-12-05', weightKg: 64.9 }, // water retention spike
    { id: '4', date: '2026-12-06', weightKg: 64.4 },
    { id: '5', date: '2026-12-07', weightKg: 64.2 },
    { id: '6', date: '2026-12-08', weightKg: 64.3 },
    { id: '7', date: '2026-12-09', weightKg: 64.1 },
  ];
  assert.equal(calculateRollingWeightAverage(logs, '2026-12-09', 7), 64.5);
});

test('progressive overload recommends weight increase and reset to 6 reps when all compound sets hit 8 reps', () => {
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
    recommendedWeightKg: 8,
    incrementKg: 2,
    restSeconds: 90,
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
    restSeconds: 90,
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

test('sumWaterMl and calculateTransformationStats deduplicate cardio dates and compute averages accurately', () => {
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
      date: '2026-11-04', // same Wednesday date also marked cardioCompleted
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

  // Wednesday (session + activityLog) counts once + Thursday activityLog = 2 unique cardio dates
  assert.equal(stats.cardioSessionsCompleted, 2);
  assert.equal(stats.weeklyAvgWeight, 64.6);
  assert.equal(stats.avgDailySteps, 5500);
  assert.equal(stats.hydrationConsistencyPct, 100);
});

test('calculateAgeFromDob derives exact age across birthday boundaries', () => {
  assert.equal(calculateAgeFromDob('2000-12-20', '2026-12-10'), 25);
  assert.equal(calculateAgeFromDob('2000-12-10', '2026-12-10'), 26);
  assert.equal(calculateAgeFromDob('invalid-date', '2026-12-10'), null);
});

test('calculateBmi classifies WHO categories and healthy height weight band', () => {
  const normal = calculateBmi(52.5, 153);
  assert.equal(normal.category, 'Normal weight');
  assert.ok(normal.bmi >= 22 && normal.bmi <= 23);

  const overweight = calculateBmi(65, 153);
  assert.equal(overweight.category, 'Overweight');
  assert.equal(overweight.bmi, 27.8);

  const obese = calculateBmi(85, 160);
  assert.equal(obese.category, 'Obesity (Class I)');
});

test('calculateKatchMcArdleBmr computes LBM and BMR only when valid body fat % is supplied', () => {
  assert.equal(calculateKatchMcArdleBmr(65, null), null);
  const res = calculateKatchMcArdleBmr(65, 28);
  assert.ok(res !== null);
  // LBM = 65 * 0.72 = 46.8 kg; BMR = 370 + 21.6 * 46.8 = 1380.88 -> 1381
  assert.equal(res.leanBodyMassKg, 46.8);
  assert.equal(res.bmr, 1381);
});

test('calculateComprehensivePlan enforces adult calorie floors, computes macros summing to 100%, fibre, hydration, and timeframe', () => {
  // Very sedentary + aggressive rate should hit 1,200 kcal female safety floor
  const aggressivePlan = calculateComprehensivePlan(
    {
      ...sampleProfile,
      activityLevel: 'sedentary',
      weightChangeRateKgPerWeek: 0.9,
    },
    '2026-12-10',
  );
  assert.equal(aggressivePlan.safetyFloorApplied, true);
  assert.equal(aggressivePlan.recommendedCalories, 1200);
  assert.equal(
    aggressivePlan.macros.proteinPct + aggressivePlan.macros.carbsPct + aggressivePlan.macros.fatPct,
    100,
  );
  assert.ok(aggressivePlan.recommendedFibreG >= 25);
  assert.ok(aggressivePlan.recommendedWaterMl >= 1600);

  // Muscle gain profile switches deficitOrSurplusKcal positive and projects gain weeks
  const gainPlan = calculateComprehensivePlan(
    {
      ...sampleProfile,
      sex: 'male',
      currentWeightKg: 70,
      targetWeightKg: 75,
      fitnessGoal: 'muscle_gain',
      weightChangeRateKgPerWeek: 0.25,
    },
    '2026-12-10',
  );
  assert.ok(gainPlan.deficitOrSurplusKcal > 0);
  assert.equal(gainPlan.timeframe.status, 'gain');
  assert.ok((gainPlan.timeframe.estimatedWeeks ?? 0) > 10);
});

test('validateProfileMetrics flags out-of-range metrics and emits clinical advisories', () => {
  const invalid = validateProfileMetrics(
    {
      ...sampleProfile,
      dateOfBirth: '2014-01-01', // under 18
      heightCm: 90,
      bodyFatPct: 3,
      weightChangeRateKgPerWeek: 2.0,
    },
    '2026-12-10',
  );
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.dateOfBirth);
  assert.ok(invalid.errors.heightCm);
  assert.ok(invalid.errors.bodyFatPct);
  assert.ok(invalid.errors.weightChangeRateKgPerWeek);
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
  assert.ok(migrated.profile.dateOfBirth.length === 10);

  const normalizedStandalone = normalizeProfile(undefined, '2026-12-10');
  assert.equal(normalizedStandalone.age, 25);
});
