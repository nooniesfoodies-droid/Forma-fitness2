import test from 'node:test';
import assert from 'node:assert/strict';
import type { FullAppData } from '../db/idb';
import type { UserProfile, WorkoutSession } from '../types/fitness';
import {
  buildDailyRecapData,
  buildWeeklyRecapData,
  extractFirstName,
  getPreviousCompletedWeekRange,
  getTargetForDate,
  isMondayISO,
  listAvailableDailyRecapDates,
  listAvailableWeeklyRecapRanges,
} from './recapEngine';

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    name: 'Elena Vance',
    dateOfBirth: '2000-05-10',
    age: 26,
    sex: 'female',
    heightCm: 153,
    startWeightKg: 65,
    currentWeightKg: 62.5,
    targetWeightKg: 52.5,
    targetWeightMinKg: 52,
    targetWeightMaxKg: 53,
    bodyFatPct: null,
    activityLevel: 'moderately_active',
    weeklyTrainingDays: 6,
    fitnessGoal: 'fat_loss',
    targetLossRatePctPerWeek: 0.7,
    weightChangeRateKgPerWeek: 0.44,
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
    calorieTarget: 1500,
    proteinTargetG: 115,
    carbsTargetG: 145,
    fatTargetG: 50,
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
    ...overrides,
  };
}

function makeEmptyAppData(profileOverrides: Partial<UserProfile> = {}): FullAppData {
  const profile = makeProfile(profileOverrides);
  return {
    profile,
    targetHistory: [
      {
        effectiveDate: profile.startDate,
        calorieTarget: profile.calorieTarget,
        proteinTargetG: profile.proteinTargetG,
        carbsTargetG: profile.carbsTargetG,
        fatTargetG: profile.fatTargetG,
        fibreTargetG: profile.fibreTargetG,
        waterTargetMl: profile.waterTargetMl,
      },
    ],
    recapState: {
      lastDailyRecapDate: null,
      lastDailyShownOnDate: null,
      lastWeeklyShownWeekStart: null,
    },
    foodLogs: [],
    savedMeals: [],
    waterLogs: [],
    workoutSessions: [],
    activityLogs: [],
    weightLogs: [],
    measurementLogs: [],
    progressPhotos: [],
    exerciseSwaps: {},
    scheduleOverrides: {},
    weeklyCheckIns: [],
    recoveryLogs: [],
    cycleLogs: [],
    confirmedProgressions: {},
    manualDeloadWeekKey: null,
    customWorkouts: [],
    activeWorkoutDraft: null,
  };
}

function makeSession(
  id: string,
  date: string,
  day: WorkoutSession['day'],
  weightKg: number,
  reps = 10,
): WorkoutSession {
  return {
    id,
    date,
    day,
    workoutTitle: `${day} Training`,
    status: 'completed',
    startedAt: `${date}T08:00:00Z`,
    finishedAt: `${date}T08:45:00Z`,
    elapsedSeconds: 2700,
    exercises: [
      {
        exerciseId: 'overhead_press',
        exerciseName: 'Dumbbell Overhead Press',
        category: 'compound',
        restSeconds: 90,
        repUnit: 'reps',
        skipped: false,
        sets: [
          { setNumber: 1, targetReps: reps, weightKg, reps, completed: true },
          { setNumber: 2, targetReps: reps, weightKg, reps, completed: true },
          { setNumber: 3, targetReps: reps, weightKg, reps, completed: true },
        ],
      },
    ],
  };
}

test('Monday detection and previous completed Monday-Sunday week boundary calculation', () => {
  // 2026-12-07 is Monday
  assert.equal(isMondayISO('2026-12-07'), true);
  assert.equal(isMondayISO('2026-12-10'), false); // Thursday
  assert.equal(isMondayISO('2026-12-06'), false); // Sunday

  // On Monday Dec 7 -> previous completed week is Nov 30 (Mon) - Dec 6 (Sun)
  const fromMonday = getPreviousCompletedWeekRange('2026-12-07');
  assert.equal(fromMonday.startIso, '2026-11-30');
  assert.equal(fromMonday.endIso, '2026-12-06');
  assert.equal(fromMonday.prevStartIso, '2026-11-23');
  assert.equal(fromMonday.prevEndIso, '2026-11-29');

  // On Thursday Dec 10 -> previous completed week is still Nov 30 - Dec 6
  const fromThursday = getPreviousCompletedWeekRange('2026-12-10');
  assert.equal(fromThursday.startIso, '2026-11-30');
  assert.equal(fromThursday.endIso, '2026-12-06');

  // On Sunday Dec 13 -> current week isn't finished yet, so previous completed week is Nov 30 - Dec 6
  const fromSunday = getPreviousCompletedWeekRange('2026-12-13');
  assert.equal(fromSunday.startIso, '2026-11-30');
  assert.equal(fromSunday.endIso, '2026-12-06');
});

test('Historical target snapshots preserve earlier targets when targets change today', () => {
  const data = makeEmptyAppData({
    calorieTarget: 1850,
    proteinTargetG: 135,
  });
  data.targetHistory = [
    {
      effectiveDate: '2026-11-01',
      calorieTarget: 1450,
      proteinTargetG: 105,
      carbsTargetG: 140,
      fatTargetG: 48,
      fibreTargetG: 25,
      waterTargetMl: 2200,
    },
    {
      effectiveDate: '2026-12-10',
      calorieTarget: 1850,
      proteinTargetG: 135,
      carbsTargetG: 185,
      fatTargetG: 60,
      fibreTargetG: 28,
      waterTargetMl: 2500,
    },
  ];

  const dec09Target = getTargetForDate(data.targetHistory, data.profile, '2026-12-09');
  const dec10Target = getTargetForDate(data.targetHistory, data.profile, '2026-12-10');
  assert.equal(dec09Target.calorieTarget, 1450);
  assert.equal(dec09Target.proteinTargetG, 105);
  assert.equal(dec10Target.calorieTarget, 1850);
  assert.equal(dec10Target.proteinTargetG, 135);

  // Recap on Dec 9 uses historical 1450 kcal / 105 g target rather than today's 1850 kcal target
  data.foodLogs.push({
    id: 'f1',
    date: '2026-12-09',
    mealType: 'Lunch',
    name: 'Salmon Rice Bowl',
    grams: 450,
    calories: 1440,
    proteinG: 106,
    carbsG: 138,
    fatG: 46,
    source: 'manual',
    isEstimated: false,
    createdAt: '2026-12-09T13:00:00Z',
  });

  const recapDec09 = buildDailyRecapData(data, '2026-12-09', '2026-12-10');
  assert.equal(recapDec09.calorieTarget, 1450);
  assert.equal(recapDec09.proteinTargetG, 105);
  assert.equal(recapDec09.goals.find((g) => g.id === 'calories')?.completed, true);
  assert.equal(recapDec09.goals.find((g) => g.id === 'protein')?.completed, true);
});

test('Daily recap explicitly distinguishes unlogged data and avoids shaming copy', () => {
  const data = makeEmptyAppData();
  const sparseRecap = buildDailyRecapData(data, '2026-12-09', '2026-12-10');

  assert.equal(sparseRecap.isSparseData, true);
  assert.equal(sparseRecap.hasFoodLogs, false);
  assert.equal(sparseRecap.hasWaterLogs, false);
  assert.equal(sparseRecap.hasStepLogs, false);
  assert.equal(sparseRecap.workoutCompleted, false);
  assert.equal(sparseRecap.goalsCompleted, 0);
  assert.match(sparseRecap.nutritionHeadline, /no meals logged/i);
  assert.equal(sparseRecap.goals.find((g) => g.id === 'calories')?.detail, 'No meals logged');
  assert.equal(sparseRecap.goals.find((g) => g.id === 'hydration')?.detail, 'Not logged');
  assert.equal(sparseRecap.goals.find((g) => g.id === 'steps')?.detail, 'Not logged');
  assert.equal(sparseRecap.todayPriorities.length, 3);

  const combinedText = [
    ...sparseRecap.wins,
    ...sparseRecap.improvements,
    sparseRecap.nutritionSuggestion,
    sparseRecap.hydrationTip,
  ]
    .join(' ')
    .toLowerCase();
  assert.doesNotMatch(combinedText, /fail|lazy|bad|guilt|burn off|skip meal|starv/);
});

test('Daily recap recognizes planned Sunday rest day and detects PRs on training days', () => {
  const data = makeEmptyAppData();
  // Baseline workout on Dec 5 (Saturday)
  data.workoutSessions.push(makeSession('s0', '2026-12-05', 'Saturday', 10));
  // Sunday Dec 6 -> planned rest day
  data.activityLogs.push({
    date: '2026-12-06',
    steps: 6800,
    walkingMinutes: 45,
    walkingDistanceKm: 3.5,
    cyclingMinutes: 0,
    cardioCompleted: false,
  });

  const sundayRecap = buildDailyRecapData(data, '2026-12-06', '2026-12-07');
  assert.equal(sundayRecap.isRestDay, true);
  assert.equal(sundayRecap.goals.find((g) => g.id === 'training')?.completed, true);
  assert.match(sundayRecap.trainingHeadline, /rest/i);
  assert.ok(sundayRecap.wins.some((w) => /rest day/i.test(w)));

  // Wednesday Dec 9 -> beat previous 10 kg best with 12 kg + hit all nutrition/water/step goals
  data.workoutSessions.push(makeSession('s1', '2026-12-09', 'Wednesday', 12));
  data.foodLogs.push({
    id: 'f-wed',
    date: '2026-12-09',
    mealType: 'Dinner',
    name: 'Lean Chicken & Quinoa',
    grams: 500,
    calories: 1480,
    proteinG: 118,
    carbsG: 145,
    fatG: 48,
    source: 'whole_food_db',
    isEstimated: false,
    createdAt: '2026-12-09T19:00:00Z',
  });
  data.waterLogs.push({
    id: 'w-wed',
    date: '2026-12-09',
    time: '20:00',
    amountMl: 2300,
  });
  data.activityLogs.push({
    date: '2026-12-09',
    steps: 7200,
    walkingMinutes: 50,
    walkingDistanceKm: 4.1,
    cyclingMinutes: 20,
    cardioCompleted: true,
  });

  const wedRecap = buildDailyRecapData(data, '2026-12-09', '2026-12-10');
  assert.equal(wedRecap.isSparseData, false);
  assert.equal(wedRecap.goalsCompleted, 5);
  assert.equal(wedRecap.personalRecords.length, 1);
  assert.equal(wedRecap.personalRecords[0].weightKg, 12);
  assert.equal(wedRecap.totalVolumeKg, 12 * 10 * 3); // 360 kg
  assert.ok(wedRecap.wins.some((w) => /Personal Record/i.test(w)));
});

test('Weekly recap averages only logged days, computes week-over-week deltas and 7-day rolling weight delta', () => {
  const data = makeEmptyAppData();

  // Prior week: Nov 23 - Nov 29 -> 2 workouts
  data.workoutSessions.push(makeSession('p1', '2026-11-24', 'Tuesday', 8));
  data.workoutSessions.push(makeSession('p2', '2026-11-26', 'Thursday', 8));
  data.activityLogs.push({
    date: '2026-11-24',
    steps: 5000,
    walkingMinutes: 20,
    walkingDistanceKm: 1.8,
    cyclingMinutes: 0,
    cardioCompleted: false,
  });

  // Target week: Nov 30 - Dec 6 -> 4 workouts, PR on Dec 2 (10 kg)
  data.workoutSessions.push(makeSession('c1', '2026-11-30', 'Monday', 8));
  data.workoutSessions.push(makeSession('c2', '2026-12-02', 'Wednesday', 10));
  data.workoutSessions.push(makeSession('c3', '2026-12-04', 'Friday', 10));
  data.workoutSessions.push(makeSession('c4', '2026-12-05', 'Saturday', 10));

  // Only 2 days of food logged -> weekly average divides by 2, not 7!
  data.foodLogs.push(
    {
      id: 'cf1',
      date: '2026-11-30',
      mealType: 'Lunch',
      name: 'Meal 1',
      grams: 400,
      calories: 1400,
      proteinG: 110,
      carbsG: 130,
      fatG: 45,
      source: 'manual',
      isEstimated: false,
      createdAt: '2026-11-30T12:00:00Z',
    },
    {
      id: 'cf2',
      date: '2026-12-02',
      mealType: 'Lunch',
      name: 'Meal 2',
      grams: 400,
      calories: 1600,
      proteinG: 130,
      carbsG: 150,
      fatG: 55,
      source: 'manual',
      isEstimated: false,
      createdAt: '2026-12-02T12:00:00Z',
    },
  );

  // Water logged on 2 days
  data.waterLogs.push(
    { id: 'cw1', date: '2026-11-30', time: '18:00', amountMl: 2000 },
    { id: 'cw2', date: '2026-12-02', time: '18:00', amountMl: 2400 },
  );

  // Rolling weight logs before & during target week
  data.weightLogs.push(
    { id: 'w1', date: '2026-11-28', weightKg: 63.4 },
    { id: 'w2', date: '2026-11-30', weightKg: 63.2 },
    { id: 'w3', date: '2026-12-03', weightKg: 62.8 },
    { id: 'w4', date: '2026-12-06', weightKg: 62.4 },
  );

  const weekly = buildWeeklyRecapData(data, '2026-11-30', '2026-12-06');
  assert.equal(weekly.workoutsCompleted, 4);
  assert.equal(weekly.prevWeekWorkoutsCompleted, 2);
  assert.equal(weekly.workoutDelta, 2);
  assert.equal(weekly.comparisonHeadline, 'Stronger than last week.');
  assert.equal(weekly.dailyBars.length, 7);
  assert.deepEqual(
    weekly.dailyBars.map((b) => b.shortLabel),
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  );

  // Average across 2 logged days: (1400 + 1600) / 2 = 1500
  assert.equal(weekly.foodLoggedDaysCount, 2);
  assert.equal(weekly.avgDailyCalories, 1500);
  assert.equal(weekly.avgProteinG, 120);

  // Water averaged across 2 logged days: (2000 + 2400) / 2 = 2200
  assert.equal(weekly.waterLoggedDaysCount, 2);
  assert.equal(weekly.avgDailyWaterMl, 2200);

  // PR detected in target week
  assert.equal(weekly.weeklyPRs.length, 1);
  assert.equal(weekly.weeklyPRs[0].weightKg, 10);

  // 7-day rolling weight delta negative
  assert.ok(weekly.weeklyRollingWeightDeltaKg !== null && weekly.weeklyRollingWeightDeltaKg < 0);
  assert.equal(weekly.upcomingWeekPriorities.length, 3);
});

test('extractFirstName and recap history listers return valid sorted dates and completed weeks', () => {
  assert.equal(extractFirstName('Personal Profile'), 'Personal');
  assert.equal(extractFirstName('My 6-Month Transformation'), 'there');
  assert.equal(extractFirstName('Maya Lin'), 'Maya');

  const data = makeEmptyAppData();
  data.foodLogs.push({
    id: 'f-old',
    date: '2026-12-04',
    mealType: 'Breakfast',
    name: 'Oats',
    grams: 100,
    calories: 350,
    proteinG: 12,
    carbsG: 55,
    fatG: 7,
    source: 'whole_food_db',
    isEstimated: false,
    createdAt: '2026-12-04T08:00:00Z',
  });

  const dailyDates = listAvailableDailyRecapDates(data, '2026-12-10');
  assert.ok(dailyDates.includes('2026-12-09')); // yesterday
  assert.ok(dailyDates.includes('2026-12-04'));
  assert.equal(dailyDates[0], '2026-12-09');

  const weeks = listAvailableWeeklyRecapRanges(data, '2026-12-10');
  assert.ok(weeks.length >= 1);
  assert.equal(weeks[0].weekStartIso, '2026-11-30');
  assert.equal(weeks[0].weekEndIso, '2026-12-06');
  assert.equal(weeks[0].foodDaysLogged, 1);
});
