import type {
  ActivityLogEntry,
  FoodLogEntry,
  MeasurementLogEntry,
  SavedMealTemplate,
  UserProfile,
  WaterLogEntry,
  WeightLogEntry,
  WorkoutSession,
} from '../types/fitness';
import {
  addDaysISO,
  calculateComprehensivePlan,
  formatDateISO,
  getDayOfWeekFromISO,
} from '../utils/calculations';
import { getWorkoutPlanForDay } from './workoutProgram';

export interface AppSeedBundle {
  profile: UserProfile;
  foodLogs: FoodLogEntry[];
  savedMeals: SavedMealTemplate[];
  waterLogs: WaterLogEntry[];
  workoutSessions: WorkoutSession[];
  activityLogs: ActivityLogEntry[];
  weightLogs: WeightLogEntry[];
  measurementLogs: MeasurementLogEntry[];
}

export function createDefaultProfile(todayIso: string): UserProfile {
  const refYear = Number(todayIso.slice(0, 4)) || new Date().getFullYear();
  const baseProfile: UserProfile = {
    name: 'My 6-Month Transformation',
    dateOfBirth: `${refYear - 26}-12-20`,
    age: 25,
    sex: 'female',
    heightCm: 153,
    startWeightKg: 65.0,
    currentWeightKg: 64.5,
    targetWeightKg: 52.5,
    targetWeightMinKg: 52.0,
    targetWeightMaxKg: 53.0,
    bodyFatPct: null,
    activityLevel: 'moderately_active',
    weeklyTrainingDays: 5,
    fitnessGoal: 'fat_loss',
    targetLossRatePctPerWeek: 0.7,
    weightChangeRateKgPerWeek: 0.45,
    proteinPerKgGoal: 2.0,
    weeklyCheckInMode: 'ask',
    plannedMaintenanceWeeksEnabled: false,
    lastCheckInDate: null,
    lastAdaptiveTdeeKcal: null,
    lastAdaptiveTdeeUpdatedDate: null,
    activeMaintenanceWeekStart: null,
    dietingWeeksCompleted: 2,
    dismissedCheckInWeekKey: null,
    cycleTrackingEnabled: false,
    startDate: addDaysISO(todayIso, -13), // Week 2 active so trends & step progression feel natural
    calorieTarget: 1500,
    proteinTargetG: 105,
    carbsTargetG: 155,
    fatTargetG: 45,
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

  const plan = calculateComprehensivePlan(baseProfile, todayIso);
  return {
    ...baseProfile,
    age: plan.calculatedAge,
    calorieTarget: plan.recommendedCalories,
    proteinTargetG: plan.macros.proteinG,
    carbsTargetG: plan.macros.carbsG,
    fatTargetG: plan.macros.fatG,
    fibreTargetG: plan.recommendedFibreG,
    waterTargetMl: plan.recommendedWaterMl,
  };
}

export function createSeedBundle(todayIso: string = formatDateISO()): AppSeedBundle {
  const profile = createDefaultProfile(todayIso);
  const savedMeals: SavedMealTemplate[] = [
    {
      id: 'sm-protein-oats',
      name: 'Protein Oats & Blueberries',
      defaultMealType: 'Breakfast',
      grams: 265,
      calories: 348,
      proteinG: 29.4,
      carbsG: 44.6,
      fatG: 5.1,
      isFavourite: true,
      notes: '45g rolled oats + 20g whey + 120ml milk + 80g blueberries',
    },
    {
      id: 'sm-greek-yogurt-bowl',
      name: '0% Greek Yogurt, Almonds & Berries',
      defaultMealType: 'Snacks',
      grams: 270,
      calories: 245,
      proteinG: 21.8,
      carbsG: 17.5,
      fatG: 8.6,
      isFavourite: true,
      notes: '170g Greek yogurt + 15g almonds + 85g strawberries',
    },
    {
      id: 'sm-chicken-quinoa-bowl',
      name: 'Grilled Chicken, Quinoa & Broccoli Bowl',
      defaultMealType: 'Lunch',
      grams: 410,
      calories: 472,
      proteinG: 49.5,
      carbsG: 39.2,
      fatG: 11.4,
      isFavourite: true,
      notes: '140g chicken breast + 140g cooked quinoa + 120g broccoli + 5g olive oil',
    },
    {
      id: 'sm-salmon-sweet-potato',
      name: 'Baked Salmon, Sweet Potato & Spinach',
      defaultMealType: 'Dinner',
      grams: 340,
      calories: 416,
      proteinG: 33.5,
      carbsG: 33.2,
      fatG: 16.6,
      isFavourite: true,
      notes: '130g salmon + 150g baked sweet potato + 60g spinach',
    },
  ];

  const weightCurve = [
    65.0, 64.9, 65.1, 64.8, 64.7, 64.8, 64.6,
    64.5, 64.6, 64.3, 64.4, 64.2, 64.1, 64.0,
  ];
  const stepCurve = [
    4620, 4850, 5120, 4310, 5400, 6100, 3900,
    4780, 5040, 5360, 4910, 5680, 6240, 2850,
  ];

  const weightLogs: WeightLogEntry[] = [];
  const activityLogs: ActivityLogEntry[] = [];
  const foodLogs: FoodLogEntry[] = [];
  const waterLogs: WaterLogEntry[] = [];
  const workoutSessions: WorkoutSession[] = [];

  for (let i = 0; i < 14; i++) {
    const date = addDaysISO(todayIso, -(13 - i));
    const isToday = i === 13;

    weightLogs.push({
      id: `wt-${date}`,
      date,
      weightKg: weightCurve[i],
      note: i === 0 ? 'Starting morning weigh-in' : undefined,
    });

    const dayName = getDayOfWeekFromISO(date);
    const isCardioDay = dayName === 'Wednesday' || dayName === 'Friday';
    activityLogs.push({
      date,
      steps: stepCurve[i],
      walkingMinutes: Math.round(stepCurve[i] / 100),
      walkingDistanceKm: Math.round((stepCurve[i] * 0.00068) * 10) / 10,
      cyclingMinutes: dayName === 'Wednesday' && !isToday ? 22 : 0,
      cardioCompleted: isCardioDay && !isToday,
    });

    if (!isToday) {
      // Populate past 13 days with realistic nutrition & water logs
      foodLogs.push(
        {
          id: `fd-${date}-1`,
          date,
          mealType: 'Breakfast',
          name: 'Protein Oats & Blueberries',
          grams: 265,
          calories: 348,
          proteinG: 29.4,
          carbsG: 44.6,
          fatG: 5.1,
          source: 'saved_meal',
          isEstimated: false,
          createdAt: `${date}T08:15:00Z`,
        },
        {
          id: `fd-${date}-2`,
          date,
          mealType: 'Lunch',
          name: 'Grilled Chicken, Quinoa & Broccoli Bowl',
          grams: 410,
          calories: 472,
          proteinG: 49.5,
          carbsG: 39.2,
          fatG: 11.4,
          source: 'saved_meal',
          isEstimated: false,
          createdAt: `${date}T13:10:00Z`,
        },
        {
          id: `fd-${date}-3`,
          date,
          mealType: 'Snacks',
          name: '0% Greek Yogurt, Almonds & Berries',
          grams: 270,
          calories: 245,
          proteinG: 21.8,
          carbsG: 17.5,
          fatG: 8.6,
          source: 'saved_meal',
          isEstimated: false,
          createdAt: `${date}T16:30:00Z`,
        },
        {
          id: `fd-${date}-4`,
          date,
          mealType: 'Dinner',
          name: i % 2 === 0 ? 'Baked Salmon, Sweet Potato & Spinach' : 'Lean Turkey Mince, Basmati Rice & Greens',
          grams: 340,
          calories: i % 2 === 0 ? 416 : 395,
          proteinG: i % 2 === 0 ? 33.5 : 34.0,
          carbsG: i % 2 === 0 ? 33.2 : 44.0,
          fatG: i % 2 === 0 ? 16.6 : 8.5,
          source: 'whole_food_db',
          isEstimated: false,
          createdAt: `${date}T19:45:00Z`,
        },
      );

      waterLogs.push(
        { id: `wa-${date}-1`, date, time: '08:30', amountMl: 500 },
        { id: `wa-${date}-2`, date, time: '12:30', amountMl: 500 },
        { id: `wa-${date}-3`, date, time: '15:45', amountMl: 500 },
        { id: `wa-${date}-4`, date, time: '19:30', amountMl: i % 3 === 0 ? 500 : 750 },
      );

      const plan = getWorkoutPlanForDay(dayName);
      const seedSampleWeights: Record<string, number> = {
        'bb-bent-over-row': 25,
        'incline-db-press': 8,
        'seated-db-shoulder-press': 7,
        'db-lateral-raise': 4,
        'ez-bicep-curl': 12.5,
        'db-oh-tricep-ext': 8,
        'bb-hip-thrust': 40,
        'goblet-squat': 15,
        'bulgarian-split-squat': 8,
        'standing-calf-raises': 10,
        'single-arm-db-row': 12,
        'flat-db-chest-press': 9,
        'db-pullover': 10,
        'rear-delt-fly': 4,
        'db-hammer-curl': 6,
        'ez-skullcrusher': 12.5,
        'bb-rdl': 35,
        'bb-back-squat': 35,
        'kb-swing': 15,
        'single-leg-hip-thrust': 8,
      };
      if (!plan.isRestDay && i !== 4) {
        // Leave 1 missed day on i=4 so consistency isn't a fake 100%, and progress overload is realistic
        const isSecondWeek = i >= 7;
        workoutSessions.push({
          id: `ws-${date}`,
          date,
          day: dayName,
          workoutTitle: plan.title,
          weekNumber: isSecondWeek ? 2 : 1,
          phaseLabel: isSecondWeek ? 'Week 2 · Foundation & Technique' : 'Week 1 · Foundation & Technique',
          isDeload: false,
          startedAt: `${date}T17:30:00Z`,
          finishedAt: `${date}T18:16:00Z`,
          elapsedSeconds: plan.estimatedMinutes * 60,
          status: 'completed',
          exercises: plan.exercises.map((ex) => ({
            exerciseId: ex.id,
            exerciseName: ex.name,
            category: ex.category,
            restSeconds: ex.restSeconds,
            repUnit: ex.repUnit,
            skipped: false,
            sets: Array.from({ length: Math.min(ex.sets, 2) }, (_, sIdx) => ({
              setNumber: sIdx + 1,
              targetReps: ex.repMax,
              reps:
                ex.repUnit === 'reps'
                  ? isSecondWeek
                    ? Math.min(ex.repMax, ex.repMin + 2)
                    : ex.repMin
                  : ex.repMax,
              weightKg: seedSampleWeights[ex.id] ?? ex.recommendedWeightKg,
              rir: 3,
              completed: true,
              completedAt: `${date}T17:45:00Z`,
            })),
          })),
        });
      }
    } else {
      // Today starts with breakfast + morning water logged so dashboard looks alive yet leaves lunch/dinner/workout ready for interactive logging
      foodLogs.push({
        id: `fd-${date}-1`,
        date,
        mealType: 'Breakfast',
        name: 'Protein Oats & Blueberries',
        grams: 265,
        calories: 348,
        proteinG: 29.4,
        carbsG: 44.6,
        fatG: 5.1,
        source: 'saved_meal',
        isEstimated: false,
        createdAt: `${date}T08:15:00Z`,
      });
      waterLogs.push(
        { id: `wa-${date}-1`, date, time: '08:00', amountMl: 500 },
        { id: `wa-${date}-2`, date, time: '11:15', amountMl: 250 },
      );
    }
  }

  const measurementLogs: MeasurementLogEntry[] = [
    {
      id: 'ms-day1',
      date: addDaysISO(todayIso, -13),
      waistCm: 76.5,
      hipsCm: 99.0,
      thighsCm: 58.5,
      upperArmsCm: 29.5,
      chestCm: 90.0,
    },
    {
      id: 'ms-week2',
      date: todayIso,
      waistCm: 75.2,
      hipsCm: 98.4,
      thighsCm: 58.2,
      upperArmsCm: 29.4,
      chestCm: 89.5,
    },
  ];

  return {
    profile,
    foodLogs,
    savedMeals,
    waterLogs,
    workoutSessions,
    activityLogs,
    weightLogs,
    measurementLogs,
  };
}
