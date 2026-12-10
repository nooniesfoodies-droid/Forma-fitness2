import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMifflinStJeorBmr,
  calculateRollingWeightAverage,
  calculateTransformationStats,
  getProgressiveOverloadSuggestion,
  getStepTargetForDate,
  summarizeDailyNutrition,
  sumWaterMl,
} from './calculations';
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
};

test('Mifflin-St Jeor BMR calculates accurately for 25yo female 153cm 65kg', () => {
  // 10*65 + 6.25*153 - 5*25 - 161 = 650 + 956.25 - 125 - 161 = 1320.25 -> 1320
  assert.equal(calculateMifflinStJeorBmr(65, 153, 25), 1320);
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
    commonMistakes: ['Flaring ribs.'],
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
