import type {
  ActivityLevel,
  ActivityLogEntry,
  DayOfWeek,
  ExerciseDefinition,
  FitnessGoal,
  FoodLogEntry,
  SessionExerciseLog,
  Sex,
  UserProfile,
  WaterLogEntry,
  WeeklyCheckInRecord,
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
  fibreG: number;
  fibreTargetG: number;
  percentFibre: number;
  sugarG: number;
  saturatedFatG: number;
  saltG: number;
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

export interface ActivityLevelOption {
  value: ActivityLevel;
  label: string;
  multiplier: number;
  description: string;
}

export const ACTIVITY_LEVEL_OPTIONS: ActivityLevelOption[] = [
  {
    value: 'sedentary',
    label: 'Sedentary',
    multiplier: 1.2,
    description: 'Desk-based routine, little structured exercise (< 4,000 steps/day)',
  },
  {
    value: 'lightly_active',
    label: 'Lightly Active',
    multiplier: 1.375,
    description: 'Light daily movement or 1–3 structured workouts/week',
  },
  {
    value: 'moderately_active',
    label: 'Moderately Active',
    multiplier: 1.55,
    description: 'Structured exercise 3–5 days/week + moderate daily steps',
  },
  {
    value: 'very_active',
    label: 'Very Active',
    multiplier: 1.725,
    description: 'Hard training 6–7 days/week or physically active job',
  },
  {
    value: 'extra_active',
    label: 'Extra Active',
    multiplier: 1.9,
    description: 'High-volume athletic training or physically demanding daily work',
  },
];

export interface FitnessGoalOption {
  value: FitnessGoal;
  label: string;
  description: string;
}

export const FITNESS_GOAL_OPTIONS: FitnessGoalOption[] = [
  {
    value: 'fat_loss',
    label: 'Fat Loss',
    description: 'Sustained calorie deficit paired with high protein to lose fat while sparing muscle.',
  },
  {
    value: 'maintenance',
    label: 'Weight Maintenance',
    description: 'Matches estimated TDEE to maintain current body weight and support recovery.',
  },
  {
    value: 'body_recomposition',
    label: 'Body Recomposition',
    description: 'Mild deficit (~10%) with elevated protein to gradually reduce fat and build strength.',
  },
  {
    value: 'muscle_gain',
    label: 'Muscle Gain',
    description: 'Controlled lean calorie surplus to fuel progressive resistance training and hypertrophy.',
  },
];

export interface BmiResult {
  bmi: number;
  category:
    | 'Underweight'
    | 'Normal weight'
    | 'Overweight'
    | 'Obesity (Class I)'
    | 'Obesity (Class II)'
    | 'Obesity (Class III)';
  healthyRangeMinKg: number;
  healthyRangeMaxKg: number;
  explanation: string;
}

export interface KatchMcArdleResult {
  bmr: number;
  leanBodyMassKg: number;
  fatMassKg: number;
}

export interface MacroDistributionResult {
  proteinG: number;
  carbsG: number;
  fatG: number;
  proteinCalories: number;
  carbsCalories: number;
  fatCalories: number;
  totalMacroCalories: number;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
}

export interface ProfileValidationResult {
  valid: boolean;
  errors: Partial<Record<
    | 'name'
    | 'dateOfBirth'
    | 'heightCm'
    | 'currentWeightKg'
    | 'targetWeightKg'
    | 'bodyFatPct'
    | 'weeklyTrainingDays'
    | 'targetLossRatePctPerWeek'
    | 'proteinPerKgGoal',
    string
  >>;
  warnings: string[];
}

export interface WeightTrendPoint {
  date: string;
  rawWeightKg: number;
  trendWeightKg: number;
}

export interface WeightTrendResult {
  trendWeightKg: number;
  latestRawWeightKg: number;
  method: 'ema' | 'rolling_7d' | 'baseline';
  sampleCount: number;
  series: WeightTrendPoint[];
}

export interface AdaptiveTdeeResult {
  formulaTdee: number;
  observedTdee: number | null;
  blendedTdee: number;
  observedBlendRatio: number; // 0 when locked, 0.5..0.8 when unlocked
  isUnlocked: boolean;
  validFoodDays: number;
  weighInsCount: number;
  spanDaysInclusive: number;
  avgDailyCalories: number | null;
  trendDeltaKg: number | null;
  clampedBy100: boolean;
  unlockRequirementText: string;
}

export interface RealisticProjectionResult {
  status: 'loss' | 'gain' | 'maintain' | 'reached' | 'mismatch';
  deltaKg: number;
  weeklyRatePct: number;
  weeklyRateKg: number;
  optimisticWeeks: number | null;
  realisticWeeks: number | null;
  conservativeWeeks: number | null;
  optimisticDateIso: string | null;
  conservativeDateIso: string | null;
  projectedWeightAt6MonthsKg: number;
  sixMonthGoalStatus: 'on_track' | 'ahead' | 'behind' | 'reached' | 'maintain' | 'mismatch';
  sixMonthStatusLabel: string;
  maintenanceWeeksIncluded: number;
  summaryText: string;
  approximationNote: string;
}

export interface WeeklyCheckInEvaluation {
  isDue: boolean;
  weekKey: string;
  nextCheckInDateIso: string;
  trendWeightKg: number;
  weeklyDeltaKg: number;
  weeklyLossPct: number;
  avgDailyCalories7d: number;
  avgDailyProtein7d: number;
  validFoodDaysWeek1: number;
  validFoodDaysWeek2: number;
  lowIntakeBelowFloor: boolean;
  lowIntakeMessage: string | null;
  recommendedCalories: number;
  adjustmentKcal: number;
  reason: string;
  shouldOfferMaintenanceWeek: boolean;
  isMaintenanceWeekActive: boolean;
  checkInRecord: WeeklyCheckInRecord;
}

export interface ComprehensivePlanResult {
  calculatedAge: number;
  validation: ProfileValidationResult;
  effectiveWeightKg: number;
  bmi: BmiResult;
  bmrMifflin: number;
  bmrKatchMcArdle: KatchMcArdleResult | null;
  activeBmr: number;
  activeBmrFormula: 'Mifflin–St Jeor' | 'Katch–McArdle';
  activityMultiplier: number;
  tdee: number;
  formulaTdee: number;
  adaptiveTdee: AdaptiveTdeeResult;
  targetLossRatePctPerWeek: number;
  targetLossRateKgPerWeek: number;
  recommendedCalories: number;
  minSafeCalories: number;
  safetyFloorApplied: boolean;
  deficitOrSurplusKcal: number;
  macros: MacroDistributionResult;
  recommendedFibreG: number;
  recommendedWaterMl: number;
  timeframe: RealisticProjectionResult;
  isMaintenanceWeekActive: boolean;
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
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

export function getMondayOfWeekISO(dateIso: string): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMon = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diffToMon);
  return formatDateISO(dt);
}

export function daysBetweenISO(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const startMs = new Date(sy, sm - 1, sd).getTime();
  const endMs = new Date(ey, em - 1, ed).getTime();
  return Math.floor((endMs - startMs) / (1000 * 60 * 60 * 24));
}

export function calculateAgeFromDob(
  dobIso: string,
  referenceIso: string = formatDateISO(),
): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobIso) || !/^\d{4}-\d{2}-\d{2}$/.test(referenceIso)) {
    return null;
  }
  const [by, bm, bd] = dobIso.split('-').map(Number);
  const [ry, rm, rd] = referenceIso.split('-').map(Number);
  const birthDate = new Date(by, bm - 1, bd);
  if (
    birthDate.getFullYear() !== by ||
    birthDate.getMonth() !== bm - 1 ||
    birthDate.getDate() !== bd
  ) {
    return null;
  }
  let age = ry - by;
  if (rm < bm || (rm === bm && rd < bd)) {
    age -= 1;
  }
  if (!Number.isFinite(age) || age < 0 || age > 125) return null;
  return age;
}

export function getActivityMultiplierForLevel(level: ActivityLevel): number {
  return (
    ACTIVITY_LEVEL_OPTIONS.find((opt) => opt.value === level)?.multiplier ?? 1.55
  );
}

export function inferActivityLevelFromMultiplier(mult?: number): ActivityLevel {
  if (!mult || !Number.isFinite(mult)) return 'moderately_active';
  let best = ACTIVITY_LEVEL_OPTIONS[2];
  let bestDiff = Math.abs(best.multiplier - mult);
  for (const opt of ACTIVITY_LEVEL_OPTIONS) {
    const diff = Math.abs(opt.multiplier - mult);
    if (diff < bestDiff) {
      best = opt;
      bestDiff = diff;
    }
  }
  return best.value;
}

export function formatTargetWeightLabel(
  profile: Pick<UserProfile, 'targetWeightKg' | 'targetWeightMinKg' | 'targetWeightMaxKg'>,
): string {
  const min = round1(profile.targetWeightMinKg);
  const max = round1(profile.targetWeightMaxKg);
  if (Math.abs(min - max) < 0.05) {
    return `${round1(profile.targetWeightKg ?? min)} kg`;
  }
  return `${min}–${max} kg`;
}

/**
 * Computes smoothed trend weight from daily weigh-ins using Exponential Moving Average (alpha = 0.1).
 * Falls back to a 7-day rolling average when fewer than 7 entries exist.
 */
export function calculateEmaTrendWeight(
  logs: WeightLogEntry[],
  fallbackWeightKg = 65,
  anchorDateIso?: string,
  alpha = 0.1,
): WeightTrendResult {
  const filtered = anchorDateIso
    ? logs.filter((l) => l.date <= anchorDateIso && Number.isFinite(l.weightKg))
    : logs.filter((l) => Number.isFinite(l.weightKg));

  if (filtered.length === 0) {
    const safeFallback = round1(fallbackWeightKg || 65);
    return {
      trendWeightKg: safeFallback,
      latestRawWeightKg: safeFallback,
      method: 'baseline',
      sampleCount: 0,
      series: [],
    };
  }

  // Deduplicate same-day entries cleanly (keep average per day or latest sorted chronologically)
  const byDate = new Map<string, number>();
  const sorted = [...filtered].sort((a, b) => a.date.localeCompare(b.date));
  for (const item of sorted) {
    byDate.set(item.date, round1(item.weightKg));
  }
  const daily = Array.from(byDate.entries()).map(([date, weightKg]) => ({ date, weightKg }));

  const latestRawWeightKg = daily[daily.length - 1].weightKg;

  if (daily.length < 7) {
    // 7-day rolling fallback for sparse/early entries
    const series: WeightTrendPoint[] = daily.map((pt, idx) => {
      const minIso = addDaysISO(pt.date, -6);
      const windowPts = daily.slice(0, idx + 1).filter((p) => p.date >= minIso);
      const avg = windowPts.reduce((s, p) => s + p.weightKg, 0) / windowPts.length;
      return {
        date: pt.date,
        rawWeightKg: pt.weightKg,
        trendWeightKg: round2(avg),
      };
    });
    return {
      trendWeightKg: round1(series[series.length - 1].trendWeightKg),
      latestRawWeightKg,
      method: 'rolling_7d',
      sampleCount: daily.length,
      series,
    };
  }

  let ema = daily[0].weightKg;
  const series: WeightTrendPoint[] = daily.map((pt, idx) => {
    if (idx === 0) {
      ema = pt.weightKg;
    } else {
      ema = ema + alpha * (pt.weightKg - ema);
    }
    return {
      date: pt.date,
      rawWeightKg: pt.weightKg,
      trendWeightKg: round2(ema),
    };
  });

  return {
    trendWeightKg: round1(ema),
    latestRawWeightKg,
    method: 'ema',
    sampleCount: daily.length,
    series,
  };
}

export function buildWeightTrendSeries(
  logs: WeightLogEntry[],
  fallbackWeightKg = 65,
  anchorDateIso?: string,
): WeightTrendPoint[] {
  return calculateEmaTrendWeight(logs, fallbackWeightKg, anchorDateIso).series;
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

export function calculateSafetyCalorieFloor(sex: Sex, activeBmr: number): number {
  const baseSexFloor = sex === 'male' ? 1500 : 1200;
  return Math.max(baseSexFloor, Math.round(activeBmr));
}

export function isMaintenanceWeekActiveOnDate(
  profile: Pick<UserProfile, 'plannedMaintenanceWeeksEnabled' | 'activeMaintenanceWeekStart'>,
  todayIso: string,
): boolean {
  if (!profile.plannedMaintenanceWeeksEnabled || !profile.activeMaintenanceWeekStart) {
    return false;
  }
  const diff = daysBetweenISO(profile.activeMaintenanceWeekStart, todayIso);
  return diff >= 0 && diff < 7;
}

export function normalizeProfile(
  raw: Partial<UserProfile> | undefined,
  referenceIso: string = formatDateISO(),
  trendOrLatestWeightKg?: number,
): UserProfile {
  const fallbackAge =
    typeof raw?.age === 'number' && Number.isFinite(raw.age) && raw.age >= 18 && raw.age <= 100
      ? Math.round(raw.age)
      : 25;
  const refYear = Number(referenceIso.slice(0, 4)) || new Date().getFullYear();
  const defaultDob =
    fallbackAge === 25 ? `${refYear - 26}-12-20` : `${refYear - fallbackAge}-06-15`;
  const dateOfBirth =
    typeof raw?.dateOfBirth === 'string' && calculateAgeFromDob(raw.dateOfBirth, referenceIso) !== null
      ? raw.dateOfBirth
      : defaultDob;
  const computedAge = calculateAgeFromDob(dateOfBirth, referenceIso) ?? fallbackAge;

  const sex: Sex = raw?.sex === 'male' || raw?.sex === 'female' ? raw.sex : 'female';
  const heightCm =
    typeof raw?.heightCm === 'number' && Number.isFinite(raw.heightCm) ? raw.heightCm : 153;
  const startWeightKg =
    typeof raw?.startWeightKg === 'number' && Number.isFinite(raw.startWeightKg)
      ? round1(raw.startWeightKg)
      : 65.0;
  const currentWeightKg =
    typeof trendOrLatestWeightKg === 'number' && Number.isFinite(trendOrLatestWeightKg)
      ? round1(trendOrLatestWeightKg)
      : typeof raw?.currentWeightKg === 'number' && Number.isFinite(raw.currentWeightKg)
      ? round1(raw.currentWeightKg)
      : startWeightKg;

  const rawMin =
    typeof raw?.targetWeightMinKg === 'number' && Number.isFinite(raw.targetWeightMinKg)
      ? raw.targetWeightMinKg
      : 52.0;
  const rawMax =
    typeof raw?.targetWeightMaxKg === 'number' && Number.isFinite(raw.targetWeightMaxKg)
      ? raw.targetWeightMaxKg
      : 53.0;
  const targetWeightKg =
    typeof raw?.targetWeightKg === 'number' && Number.isFinite(raw.targetWeightKg)
      ? round1(raw.targetWeightKg)
      : round1((rawMin + rawMax) / 2);

  const bodyFatPct =
    typeof raw?.bodyFatPct === 'number' && Number.isFinite(raw.bodyFatPct) && raw.bodyFatPct > 0
      ? round1(raw.bodyFatPct)
      : null;

  const validLevels: ActivityLevel[] = [
    'sedentary',
    'lightly_active',
    'moderately_active',
    'very_active',
    'extra_active',
  ];
  const activityLevel: ActivityLevel = validLevels.includes(raw?.activityLevel as ActivityLevel)
    ? (raw!.activityLevel as ActivityLevel)
    : inferActivityLevelFromMultiplier(raw?.activityMultiplier);
  const activityMultiplier = getActivityMultiplierForLevel(activityLevel);

  const validGoals: FitnessGoal[] = [
    'fat_loss',
    'maintenance',
    'body_recomposition',
    'muscle_gain',
  ];
  const fitnessGoal: FitnessGoal = validGoals.includes(raw?.fitnessGoal as FitnessGoal)
    ? (raw!.fitnessGoal as FitnessGoal)
    : 'fat_loss';

  const weeklyTrainingDays =
    typeof raw?.weeklyTrainingDays === 'number' && Number.isFinite(raw.weeklyTrainingDays)
      ? Math.max(0, Math.min(7, Math.round(raw.weeklyTrainingDays)))
      : 5;

  // Migrate legacy weightChangeRateKgPerWeek to % of body weight per week cleanly
  let targetLossRatePctPerWeek: number;
  if (
    typeof raw?.targetLossRatePctPerWeek === 'number' &&
    Number.isFinite(raw.targetLossRatePctPerWeek)
  ) {
    targetLossRatePctPerWeek = round2(Math.max(0, Math.min(2.0, raw.targetLossRatePctPerWeek)));
  } else if (
    typeof raw?.weightChangeRateKgPerWeek === 'number' &&
    Number.isFinite(raw.weightChangeRateKgPerWeek) &&
    currentWeightKg > 0
  ) {
    if (fitnessGoal === 'fat_loss') {
      const derivedPct = (raw.weightChangeRateKgPerWeek / currentWeightKg) * 100;
      targetLossRatePctPerWeek = round2(Math.max(0.5, Math.min(1.0, derivedPct || 0.7)));
    } else if (fitnessGoal === 'muscle_gain') {
      targetLossRatePctPerWeek = round2(Math.max(0.1, Math.min(0.8, (raw.weightChangeRateKgPerWeek / currentWeightKg) * 100)));
    } else {
      targetLossRatePctPerWeek = fitnessGoal === 'body_recomposition' ? 0.35 : 0;
    }
  } else {
    targetLossRatePctPerWeek =
      fitnessGoal === 'fat_loss'
        ? 0.7
        : fitnessGoal === 'body_recomposition'
        ? 0.35
        : fitnessGoal === 'muscle_gain'
        ? 0.35
        : 0;
  }

  const derivedRateKgPerWeek = round2((targetLossRatePctPerWeek / 100) * currentWeightKg);

  const proteinPerKgGoal =
    typeof raw?.proteinPerKgGoal === 'number' && Number.isFinite(raw.proteinPerKgGoal)
      ? round2(Math.max(1.8, Math.min(2.2, raw.proteinPerKgGoal)))
      : 2.0;

  const weeklyCheckInMode = raw?.weeklyCheckInMode === 'auto' ? 'auto' : 'ask';
  const plannedMaintenanceWeeksEnabled = Boolean(raw?.plannedMaintenanceWeeksEnabled ?? false);

  const calorieTarget =
    typeof raw?.calorieTarget === 'number' && Number.isFinite(raw.calorieTarget)
      ? Math.round(raw.calorieTarget)
      : 1500;
  const proteinTargetG =
    typeof raw?.proteinTargetG === 'number' && Number.isFinite(raw.proteinTargetG)
      ? Math.round(raw.proteinTargetG)
      : 105;
  const carbsTargetG =
    typeof raw?.carbsTargetG === 'number' && Number.isFinite(raw.carbsTargetG)
      ? Math.round(raw.carbsTargetG)
      : 155;
  const fatTargetG =
    typeof raw?.fatTargetG === 'number' && Number.isFinite(raw.fatTargetG)
      ? Math.round(raw.fatTargetG)
      : 45;
  const fibreTargetG =
    typeof raw?.fibreTargetG === 'number' && Number.isFinite(raw.fibreTargetG)
      ? Math.round(raw.fibreTargetG)
      : Math.max(sex === 'female' ? 25 : 30, Math.round((calorieTarget / 1000) * 14));
  const waterTargetMl =
    typeof raw?.waterTargetMl === 'number' && Number.isFinite(raw.waterTargetMl)
      ? Math.round(raw.waterTargetMl)
      : 2200;

  const rawThemeMode = raw?.themeMode;
  const themeMode =
    rawThemeMode === 'light' || rawThemeMode === 'dark' || rawThemeMode === 'system'
      ? rawThemeMode
      : raw?.darkMode
      ? 'dark'
      : 'light';

  const recapDurationSec =
    typeof raw?.recapDurationSec === 'number' &&
    Number.isFinite(raw.recapDurationSec) &&
    raw.recapDurationSec >= 3 &&
    raw.recapDurationSec <= 30
      ? Math.round(raw.recapDurationSec)
      : 7;

  return {
    name: typeof raw?.name === 'string' && raw.name.trim() ? raw.name : 'My 6-Month Transformation',
    dateOfBirth,
    age: computedAge,
    sex,
    heightCm,
    startWeightKg,
    currentWeightKg,
    targetWeightKg,
    targetWeightMinKg:
      typeof raw?.targetWeightMinKg === 'number' ? round1(raw.targetWeightMinKg) : targetWeightKg,
    targetWeightMaxKg:
      typeof raw?.targetWeightMaxKg === 'number' ? round1(raw.targetWeightMaxKg) : targetWeightKg,
    bodyFatPct,
    activityLevel,
    weeklyTrainingDays,
    fitnessGoal,
    targetLossRatePctPerWeek,
    weightChangeRateKgPerWeek: derivedRateKgPerWeek,
    proteinPerKgGoal,
    weeklyCheckInMode,
    plannedMaintenanceWeeksEnabled,
    lastCheckInDate: typeof raw?.lastCheckInDate === 'string' ? raw.lastCheckInDate : null,
    lastAdaptiveTdeeKcal:
      typeof raw?.lastAdaptiveTdeeKcal === 'number' && Number.isFinite(raw.lastAdaptiveTdeeKcal)
        ? Math.round(raw.lastAdaptiveTdeeKcal)
        : null,
    lastAdaptiveTdeeUpdatedDate:
      typeof raw?.lastAdaptiveTdeeUpdatedDate === 'string' ? raw.lastAdaptiveTdeeUpdatedDate : null,
    activeMaintenanceWeekStart:
      typeof raw?.activeMaintenanceWeekStart === 'string' ? raw.activeMaintenanceWeekStart : null,
    dietingWeeksCompleted:
      typeof raw?.dietingWeeksCompleted === 'number' && Number.isFinite(raw.dietingWeeksCompleted)
        ? Math.max(0, Math.round(raw.dietingWeeksCompleted))
        : 0,
    dismissedCheckInWeekKey:
      typeof raw?.dismissedCheckInWeekKey === 'string' ? raw.dismissedCheckInWeekKey : null,
    cycleTrackingEnabled: Boolean(raw?.cycleTrackingEnabled ?? false),
    startDate:
      typeof raw?.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.startDate)
        ? raw.startDate
        : addDaysISO(referenceIso, -13),
    calorieTarget,
    proteinTargetG,
    carbsTargetG,
    fatTargetG,
    fibreTargetG,
    waterTargetMl,
    stepTargetOverride: raw?.stepTargetOverride ?? null,
    darkMode: themeMode === 'dark' ? true : themeMode === 'light' ? false : Boolean(raw?.darkMode),
    themeMode,
    dailyRecapEnabled: raw?.dailyRecapEnabled ?? true,
    weeklyRecapEnabled: raw?.weeklyRecapEnabled ?? true,
    recapAutoAdvance: raw?.recapAutoAdvance ?? true,
    recapDurationSec,
    recapMotivationalEnabled: raw?.recapMotivationalEnabled ?? true,
    timerSoundEnabled: raw?.timerSoundEnabled ?? true,
    timerVibrationEnabled: raw?.timerVibrationEnabled ?? true,
    activityMultiplier,
    aiScanNoticeAccepted: Boolean(raw?.aiScanNoticeAccepted ?? false),
    saveScanThumbnailWithEntry: Boolean(raw?.saveScanThumbnailWithEntry ?? false),
  };
}

export function validateProfileMetrics(
  profile: UserProfile,
  referenceIso: string = formatDateISO(),
): ProfileValidationResult {
  const errors: ProfileValidationResult['errors'] = {};
  const warnings: string[] = [];

  if (!profile.name.trim()) {
    errors.name = 'Enter a profile or transformation name.';
  }

  const age = calculateAgeFromDob(profile.dateOfBirth, referenceIso);
  if (age === null) {
    errors.dateOfBirth = 'Enter a valid date of birth (YYYY-MM-DD).';
  } else if (age < 18 || age > 100) {
    errors.dateOfBirth =
      'Adult formulas require an age between 18 and 100 years. Consult a doctor for youth guidance.';
  }

  if (!Number.isFinite(profile.heightCm) || profile.heightCm < 120 || profile.heightCm > 230) {
    errors.heightCm = 'Height must be between 120 cm and 230 cm.';
  }

  if (
    !Number.isFinite(profile.currentWeightKg) ||
    profile.currentWeightKg < 35 ||
    profile.currentWeightKg > 250
  ) {
    errors.currentWeightKg = 'Trend / current weight must be between 35 kg and 250 kg.';
  }

  if (
    !Number.isFinite(profile.targetWeightKg) ||
    profile.targetWeightKg < 35 ||
    profile.targetWeightKg > 220
  ) {
    errors.targetWeightKg = 'Target weight must be between 35 kg and 220 kg.';
  } else if (Number.isFinite(profile.heightCm) && profile.heightCm >= 120) {
    const targetBmi = profile.targetWeightKg / (profile.heightCm / 100) ** 2;
    if (targetBmi < 18.5) {
      const minHealthyKg = round1(18.5 * (profile.heightCm / 100) ** 2);
      errors.targetWeightKg = `Target weight (${round1(profile.targetWeightKg)} kg) puts BMI at ${round1(targetBmi)} (< 18.5 underweight). Minimum healthy target for ${profile.heightCm} cm is ${minHealthyKg} kg.`;
    }
  }

  if (
    profile.bodyFatPct !== null &&
    (!Number.isFinite(profile.bodyFatPct) || profile.bodyFatPct < 5 || profile.bodyFatPct > 60)
  ) {
    errors.bodyFatPct = 'Optional body fat percentage must be between 5% and 60%.';
  }

  if (
    !Number.isFinite(profile.weeklyTrainingDays) ||
    profile.weeklyTrainingDays < 0 ||
    profile.weeklyTrainingDays > 7
  ) {
    errors.weeklyTrainingDays = 'Training frequency must be between 0 and 7 days/week.';
  }

  if (profile.fitnessGoal === 'fat_loss') {
    if (
      !Number.isFinite(profile.targetLossRatePctPerWeek) ||
      profile.targetLossRatePctPerWeek < 0.25 ||
      profile.targetLossRatePctPerWeek > 1.5
    ) {
      errors.targetLossRatePctPerWeek = 'Enter a weekly fat-loss rate between 0.25% and 1.5% of body weight.';
    } else if (profile.targetLossRatePctPerWeek > 1.0) {
      warnings.push(
        `A rate above 1.0% of body weight/week (${profile.targetLossRatePctPerWeek}%/wk) raises muscle-loss and fatigue risk. Evidence-based safe range is 0.5–1.0%/week.`,
      );
    } else if (profile.targetLossRatePctPerWeek < 0.5) {
      warnings.push('Rates below 0.5%/week are very gentle and extend your timeline.');
    }
  } else if (profile.fitnessGoal === 'muscle_gain') {
    if (
      !Number.isFinite(profile.targetLossRatePctPerWeek) ||
      profile.targetLossRatePctPerWeek < 0.1 ||
      profile.targetLossRatePctPerWeek > 0.8
    ) {
      errors.targetLossRatePctPerWeek = 'Lean muscle gain rate should stay between 0.1% and 0.8% of body weight/week.';
    }
  }

  if (
    !Number.isFinite(profile.proteinPerKgGoal) ||
    profile.proteinPerKgGoal < 1.8 ||
    profile.proteinPerKgGoal > 2.2
  ) {
    errors.proteinPerKgGoal = 'Protein multiplier must be between 1.8 and 2.2 g/kg of goal weight.';
  }

  if (profile.bodyFatPct !== null && Number.isFinite(profile.bodyFatPct)) {
    const essentialLimit = profile.sex === 'female' ? 14 : 6;
    if (profile.bodyFatPct < essentialLimit) {
      warnings.push(
        `Body fat below ${essentialLimit}% is near or below essential physiological fat for ${profile.sex === 'female' ? 'women' : 'men'}.`,
      );
    }
  }

  if (profile.fitnessGoal === 'fat_loss' && profile.targetWeightKg >= profile.currentWeightKg - 0.1) {
    warnings.push(
      'Fitness goal is set to Fat Loss, but target weight is at or above current trend weight. Consider Maintenance or Body Recomposition.',
    );
  }
  if (profile.fitnessGoal === 'muscle_gain' && profile.targetWeightKg <= profile.currentWeightKg + 0.1) {
    warnings.push(
      'Fitness goal is set to Muscle Gain, but target weight is at or below current trend weight.',
    );
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    warnings,
  };
}

export function calculateBmi(weightKg: number, heightCm: number): BmiResult {
  const safeHeightM = Math.max(1.2, Math.min(2.3, heightCm / 100));
  const safeWeightKg = Math.max(35, Math.min(250, weightKg));
  const bmi = round1(safeWeightKg / (safeHeightM * safeHeightM));

  let category: BmiResult['category'] = 'Normal weight';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25.0) category = 'Normal weight';
  else if (bmi < 30.0) category = 'Overweight';
  else if (bmi < 35.0) category = 'Obesity (Class I)';
  else if (bmi < 40.0) category = 'Obesity (Class II)';
  else category = 'Obesity (Class III)';

  const healthyRangeMinKg = round1(18.5 * safeHeightM * safeHeightM);
  const healthyRangeMaxKg = round1(24.9 * safeHeightM * safeHeightM);

  const explanation =
    'BMI (weight ÷ height²) is a general population screening ratio, not a direct body fat test. It does not distinguish lean muscle tissue or bone density from adipose tissue, so waist measurements and strength progress give fuller context.';

  return {
    bmi,
    category,
    healthyRangeMinKg,
    healthyRangeMaxKg,
    explanation,
  };
}

export function calculateMifflinStJeorBmr(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: Sex = 'female',
): number {
  const sexOffset = sex === 'male' ? 5 : -161;
  return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + sexOffset);
}

export function calculateKatchMcArdleBmr(
  weightKg: number,
  bodyFatPct: number | null,
): KatchMcArdleResult | null {
  if (
    bodyFatPct === null ||
    !Number.isFinite(bodyFatPct) ||
    bodyFatPct < 5 ||
    bodyFatPct > 60
  ) {
    return null;
  }
  const leanBodyMassKg = round1(weightKg * (1 - bodyFatPct / 100));
  const fatMassKg = round1(weightKg - leanBodyMassKg);
  const bmr = Math.round(370 + 21.6 * leanBodyMassKg);
  return {
    bmr,
    leanBodyMassKg,
    fatMassKg,
  };
}

export function calculateMacroDistributionPercentages(
  proteinG: number,
  carbsG: number,
  fatG: number,
): MacroDistributionResult {
  const safeP = Math.max(0, round1(proteinG));
  const safeC = Math.max(0, round1(carbsG));
  const safeF = Math.max(0, round1(fatG));
  const proteinCalories = Math.round(safeP * 4);
  const carbsCalories = Math.round(safeC * 4);
  const fatCalories = Math.round(safeF * 9);
  const totalMacroCalories = proteinCalories + carbsCalories + fatCalories;

  if (totalMacroCalories <= 0) {
    return {
      proteinG: safeP,
      carbsG: safeC,
      fatG: safeF,
      proteinCalories: 0,
      carbsCalories: 0,
      fatCalories: 0,
      totalMacroCalories: 0,
      proteinPct: 0,
      carbsPct: 0,
      fatPct: 0,
    };
  }

  const proteinPct = Math.round((proteinCalories / totalMacroCalories) * 100);
  const fatPct = Math.round((fatCalories / totalMacroCalories) * 100);
  const carbsPct = Math.max(0, 100 - proteinPct - fatPct);

  return {
    proteinG: safeP,
    carbsG: safeC,
    fatG: safeF,
    proteinCalories,
    carbsCalories,
    fatCalories,
    totalMacroCalories,
    proteinPct,
    carbsPct,
    fatPct,
  };
}

/**
 * Evidence-based macro derivation:
 * - Protein: 1.8–2.2 g/kg of goal weight, floored at >= 1.6 g/kg of trend weight. Stays fixed when calories drop.
 * - Fat: minimum 0.6 g/kg of trend weight OR 20% of calories (whichever is higher).
 * - Carbs: remaining calories after protein and fat, floored at 100 g.
 */
export function calculateMacroTargets(params: {
  calories: number;
  trendWeightKg: number;
  targetWeightKg: number;
  proteinPerKgGoal?: number;
}): MacroDistributionResult {
  const { calories, trendWeightKg, targetWeightKg, proteinPerKgGoal = 2.0 } = params;
  const safeGoalMult = Math.max(1.8, Math.min(2.2, proteinPerKgGoal));
  const safeTrendWt = Math.max(35, trendWeightKg);
  const safeGoalWt = Math.max(35, targetWeightKg);

  const proteinG = Math.max(
    Math.round(safeGoalMult * safeGoalWt),
    Math.round(1.6 * safeTrendWt),
  );
  const minFatG = Math.max(
    Math.round(0.6 * safeTrendWt),
    Math.round((calories * 0.2) / 9),
  );

  // Use ~25% calories for fat when carbs comfortably stay >= 100 g; otherwise trim toward minFatG
  const desiredFatG = Math.max(minFatG, Math.round((calories * 0.25) / 9));
  const maxFatToPreserve100gCarbs = Math.floor((calories - proteinG * 4 - 100 * 4) / 9);
  const fatG =
    maxFatToPreserve100gCarbs >= minFatG
      ? Math.min(desiredFatG, maxFatToPreserve100gCarbs)
      : minFatG;

  const remainingCarbCalories = calories - proteinG * 4 - fatG * 9;
  const carbsG = Math.max(100, Math.round(remainingCarbCalories / 4));

  return calculateMacroDistributionPercentages(proteinG, carbsG, fatG);
}

/**
 * Adaptive TDEE: learns from actual calorie intake and EMA trend weight change over the last 14–21 days.
 * Unlocks ONLY when: >= 14 days span, >= 10 valid food days (>= 800 kcal), and >= 6 weigh-ins.
 * Blends 50% observed at 2 weeks scaling linearly to 80% at 4+ weeks, clamped ±100 kcal/week.
 */
export function calculateAdaptiveTdee(params: {
  profile: UserProfile;
  weightLogs: WeightLogEntry[];
  foodLogs: FoodLogEntry[];
  referenceIso: string;
  formulaTdeeOverride?: number;
  previousAdaptiveTdeeKcal?: number | null;
}): AdaptiveTdeeResult {
  const {
    profile,
    weightLogs,
    foodLogs,
    referenceIso,
    formulaTdeeOverride,
    previousAdaptiveTdeeKcal = profile.lastAdaptiveTdeeKcal,
  } = params;

  const trend = calculateEmaTrendWeight(
    weightLogs,
    profile.currentWeightKg || profile.startWeightKg,
    referenceIso,
  );
  const age = calculateAgeFromDob(profile.dateOfBirth, referenceIso) ?? profile.age;
  const mifflin = calculateMifflinStJeorBmr(
    trend.trendWeightKg,
    profile.heightCm,
    age,
    profile.sex,
  );
  const katch = calculateKatchMcArdleBmr(trend.trendWeightKg, profile.bodyFatPct);
  const activeBmr = katch ? katch.bmr : mifflin;
  const activityMult = getActivityMultiplierForLevel(profile.activityLevel);
  const formulaTdee = formulaTdeeOverride ?? Math.round(activeBmr * activityMult);

  const windowStartIso = addDaysISO(referenceIso, -20); // 21-day lookback inclusive

  // Aggregate daily calories within window; ignore incomplete (<800 kcal) or unlogged days
  const foodByDay = new Map<string, number>();
  for (const entry of foodLogs) {
    if (entry.date >= windowStartIso && entry.date <= referenceIso) {
      foodByDay.set(entry.date, (foodByDay.get(entry.date) ?? 0) + entry.calories);
    }
  }
  const validFoodEntries = Array.from(foodByDay.entries())
    .filter(([, kcal]) => kcal >= 800)
    .sort((a, b) => a[0].localeCompare(b[0]));

  const validFoodDays = validFoodEntries.length;
  const avgDailyCalories =
    validFoodDays > 0
      ? Math.round(validFoodEntries.reduce((s, [, c]) => s + c, 0) / validFoodDays)
      : null;

  const windowWeighIns = trend.series.filter(
    (pt) => pt.date >= windowStartIso && pt.date <= referenceIso,
  );
  const weighInsCount = windowWeighIns.length;

  // Determine span from earliest weigh-in/food day to latest in window (or full history span)
  const earliestWeightInWindow = windowWeighIns[0]?.date;
  const latestWeightInWindow = windowWeighIns[windowWeighIns.length - 1]?.date;
  const spanFromWeights =
    earliestWeightInWindow && latestWeightInWindow
      ? daysBetweenISO(earliestWeightInWindow, latestWeightInWindow) + 1
      : 0;
  const earliestOverall = trend.series[0]?.date;
  const totalTrackingSpan = earliestOverall
    ? daysBetweenISO(earliestOverall, referenceIso) + 1
    : 0;
  const spanDaysInclusive = Math.max(spanFromWeights, validFoodDays);

  const isUnlocked =
    Math.max(spanFromWeights, Math.min(21, totalTrackingSpan)) >= 14 &&
    validFoodDays >= 10 &&
    weighInsCount >= 6 &&
    windowWeighIns.length >= 2 &&
    avgDailyCalories !== null;

  if (!isUnlocked || avgDailyCalories === null) {
    const missingParts: string[] = [];
    if (Math.max(spanFromWeights, Math.min(21, totalTrackingSpan)) < 14) {
      missingParts.push(`${Math.max(spanFromWeights, Math.min(21, totalTrackingSpan))}/14 days`);
    }
    if (validFoodDays < 10) missingParts.push(`${validFoodDays}/10 valid food days (≥800 kcal)`);
    if (weighInsCount < 6) missingParts.push(`${weighInsCount}/6 weigh-ins`);
    return {
      formulaTdee,
      observedTdee: null,
      blendedTdee: formulaTdee,
      observedBlendRatio: 0,
      isUnlocked: false,
      validFoodDays,
      weighInsCount,
      spanDaysInclusive,
      avgDailyCalories,
      trendDeltaKg: null,
      clampedBy100: false,
      unlockRequirementText: `Adaptive TDEE unlocks after 14 days, 10 valid food days, and 6 weigh-ins (${missingParts.join(' · ') || 'gathering baseline'}).`,
    };
  }

  const startPt = windowWeighIns[0];
  const endPt = windowWeighIns[windowWeighIns.length - 1];
  const deltaDays = Math.max(13, daysBetweenISO(startPt.date, endPt.date));
  const trendDeltaKg = round2(endPt.trendWeightKg - startPt.trendWeightKg);

  // TDEE_observed = avgDailyCaloriesEaten - (changeInTrendWeightKg * 7700 / days)
  const rawObserved = avgDailyCalories - (trendDeltaKg * 7700) / deltaDays;
  const observedTdee = Math.max(800, Math.min(4800, Math.round(rawObserved)));

  // Linear blend: 50% at 2 weeks scaling linearly to 80% at 4+ weeks
  const weeksOfData = Math.max(2, totalTrackingSpan / 7);
  const observedBlendRatio = round2(
    Math.min(0.8, 0.5 + ((Math.min(4, weeksOfData) - 2) / 2) * 0.3),
  );

  let blendedTdee = Math.round(
    formulaTdee * (1 - observedBlendRatio) + observedTdee * observedBlendRatio,
  );

  let clampedBy100 = false;
  if (
    typeof previousAdaptiveTdeeKcal === 'number' &&
    Number.isFinite(previousAdaptiveTdeeKcal) &&
    previousAdaptiveTdeeKcal > 0
  ) {
    const diff = blendedTdee - previousAdaptiveTdeeKcal;
    if (Math.abs(diff) > 100) {
      blendedTdee = previousAdaptiveTdeeKcal + Math.sign(diff) * 100;
      clampedBy100 = true;
    }
  }

  return {
    formulaTdee,
    observedTdee,
    blendedTdee,
    observedBlendRatio,
    isUnlocked: true,
    validFoodDays,
    weighInsCount,
    spanDaysInclusive: Math.max(spanDaysInclusive, deltaDays + 1),
    avgDailyCalories,
    trendDeltaKg,
    clampedBy100,
    unlockRequirementText: `Adaptive blend active (${Math.round(observedBlendRatio * 100)}% observed data over ${deltaDays} days).`,
  };
}

/**
 * Week-by-week realistic goal projection accounting for shrinking TDEE and ~5% metabolic adaptation.
 */
export function simulateRealisticProjection(params: {
  profile: UserProfile;
  trendWeightKg: number;
  dailyCalories: number;
  safetyFloor: number;
  startingTdee: number;
  referenceIso: string;
}): RealisticProjectionResult {
  const {
    profile,
    trendWeightKg,
    dailyCalories,
    safetyFloor,
    startingTdee,
    referenceIso,
  } = params;

  const safeTargetKg = Math.max(35, Math.min(220, profile.targetWeightKg || trendWeightKg));
  const deltaKg = round1(safeTargetKg - trendWeightKg);
  const weeklyRatePct =
    profile.fitnessGoal === 'fat_loss'
      ? profile.targetLossRatePctPerWeek
      : profile.fitnessGoal === 'body_recomposition'
      ? 0.35
      : profile.fitnessGoal === 'muscle_gain'
      ? profile.targetLossRatePctPerWeek
      : 0;
  const weeklyRateKg = round2((weeklyRatePct / 100) * trendWeightKg);
  const approximationNote =
    'Approximation range factoring shrinking BMR/TDEE as weight changes (~5% metabolic adaptation) plus optional maintenance weeks. Daily water & cycle swings can mask fat loss for 1–2 weeks.';

  if (Math.abs(deltaKg) < 0.2) {
    return {
      status: 'reached',
      deltaKg: 0,
      weeklyRatePct,
      weeklyRateKg: 0,
      optimisticWeeks: 0,
      realisticWeeks: 0,
      conservativeWeeks: 0,
      optimisticDateIso: referenceIso,
      conservativeDateIso: referenceIso,
      projectedWeightAt6MonthsKg: round1(trendWeightKg),
      sixMonthGoalStatus: 'reached',
      sixMonthStatusLabel: 'Target weight reached — ready for maintenance.',
      maintenanceWeeksIncluded: 0,
      summaryText: 'Trend weight is already at your target weight.',
      approximationNote,
    };
  }

  if (profile.fitnessGoal === 'maintenance') {
    return {
      status: 'maintain',
      deltaKg,
      weeklyRatePct: 0,
      weeklyRateKg: 0,
      optimisticWeeks: null,
      realisticWeeks: null,
      conservativeWeeks: null,
      optimisticDateIso: null,
      conservativeDateIso: null,
      projectedWeightAt6MonthsKg: round1(trendWeightKg),
      sixMonthGoalStatus: 'maintain',
      sixMonthStatusLabel: 'Maintenance mode — projected steady around current trend weight.',
      maintenanceWeeksIncluded: 0,
      summaryText: 'Maintenance targets are designed to hold trend weight steady.',
      approximationNote,
    };
  }

  const dailyDeltaInitial = dailyCalories - startingTdee;
  if ((deltaKg < 0 && dailyDeltaInitial >= -25) || (deltaKg > 0 && dailyDeltaInitial <= 25)) {
    return {
      status: 'mismatch',
      deltaKg,
      weeklyRatePct,
      weeklyRateKg,
      optimisticWeeks: null,
      realisticWeeks: null,
      conservativeWeeks: null,
      optimisticDateIso: null,
      conservativeDateIso: null,
      projectedWeightAt6MonthsKg: round1(trendWeightKg),
      sixMonthGoalStatus: 'mismatch',
      sixMonthStatusLabel: 'Current calorie target does not move toward goal weight.',
      maintenanceWeeksIncluded: 0,
      summaryText: 'Current calorie goal direction does not move toward your target weight.',
      approximationNote,
    };
  }

  const age = calculateAgeFromDob(profile.dateOfBirth, referenceIso) ?? profile.age;
  const activityMult = getActivityMultiplierForLevel(profile.activityLevel);
  const startCalorieOffset = startingTdee - calculateMifflinStJeorBmr(trendWeightKg, profile.heightCm, age, profile.sex) * activityMult;

  const runSim = (adherenceFactor: number) => {
    let simWeight = trendWeightKg;
    let weeks = 0;
    let dietingCount = 0;
    let dietingSinceBreak = 0;
    let maintenanceCount = 0;
    let weightAt26Weeks = trendWeightKg;
    const isLoss = deltaKg < 0;
    const maxWeeks = 104;

    while (weeks < maxWeeks && (isLoss ? simWeight > safeTargetKg + 0.05 : simWeight < safeTargetKg - 0.05)) {
      weeks += 1;
      const isBreakWeek =
        profile.plannedMaintenanceWeeksEnabled && dietingSinceBreak >= 10;
      if (isBreakWeek) {
        maintenanceCount += 1;
        dietingSinceBreak = 0;
        // Maintenance week: 0 deficit
        if (weeks === 26) weightAt26Weeks = round1(simWeight);
        continue;
      }
      dietingCount += 1;
      dietingSinceBreak += 1;

      const simBmr = calculateMifflinStJeorBmr(simWeight, profile.heightCm, age, profile.sex);
      // ~5% metabolic adaptation scaling up over first 10 dieting weeks
      const adaptationFactor = isLoss ? 1 - Math.min(0.05, dietingCount * 0.005) : 1;
      const simTdee = Math.max(
        safetyFloor,
        Math.round((simBmr * activityMult + startCalorieOffset) * adaptationFactor),
      );

      let targetIntake: number;
      if (isLoss) {
        const desiredDailyDeficit = (Math.max(0.25, weeklyRatePct) / 100) * simWeight * 7700 / 7;
        targetIntake = Math.max(safetyFloor, Math.round(simTdee - desiredDailyDeficit));
      } else {
        targetIntake = dailyCalories;
      }

      const weeklyKgDelta = ((targetIntake - simTdee) * 7 * adherenceFactor) / 7700;
      // Avoid zero-progress infinite loop if clamped tightly at floor
      const effectiveDelta =
        isLoss && weeklyKgDelta >= -0.02
          ? Math.min(-0.05, ((safetyFloor - simTdee) * 7 * adherenceFactor) / 7700)
          : weeklyKgDelta;
      simWeight += effectiveDelta;
      if (weeks === 26) weightAt26Weeks = round1(simWeight);
    }

    if (weeks < 26) weightAt26Weeks = round1(simWeight);
    return {
      weeks,
      reached: isLoss ? simWeight <= safeTargetKg + 0.05 : simWeight >= safeTargetKg - 0.05,
      weightAt26Weeks: round1(weightAt26Weeks),
      maintenanceCount,
    };
  };

  const realistic = runSim(1.0);
  const optimistic = runSim(1.1);
  const conservative = runSim(0.75);

  const optimisticWeeks = optimistic.reached ? optimistic.weeks : null;
  const realisticWeeks = realistic.reached ? realistic.weeks : null;
  const conservativeWeeks = conservative.reached ? conservative.weeks : null;

  const optimisticDateIso = optimisticWeeks !== null ? addDaysISO(referenceIso, optimisticWeeks * 7) : null;
  const conservativeDateIso = conservativeWeeks !== null ? addDaysISO(referenceIso, conservativeWeeks * 7) : null;

  const elapsedWeeks = Math.max(0, Math.floor(daysBetweenISO(profile.startDate, referenceIso) / 7));
  const remainingWeeksTo6M = Math.max(1, 26 - elapsedWeeks);

  // Project weight specifically at 6 months from startDate
  const runTo6M = () => {
    let simWeight = trendWeightKg;
    let dietingCount = profile.dietingWeeksCompleted || 0;
    let dietingSinceBreak =
      dietingCount > 0 && dietingCount % 10 === 0 ? 10 : dietingCount % 10;
    const isLoss = deltaKg < 0;
    for (let w = 1; w <= remainingWeeksTo6M; w++) {
      if (profile.plannedMaintenanceWeeksEnabled && dietingCount > 0 && dietingSinceBreak >= 10) {
        dietingSinceBreak = 0;
        continue;
      }
      dietingCount += 1;
      dietingSinceBreak += 1;
      const simBmr = calculateMifflinStJeorBmr(simWeight, profile.heightCm, age, profile.sex);
      const adaptationFactor = isLoss ? 1 - Math.min(0.05, dietingCount * 0.005) : 1;
      const simTdee = Math.round((simBmr * activityMult + startCalorieOffset) * adaptationFactor);
      const desiredDailyDeficit = isLoss
        ? ((Math.max(0.25, weeklyRatePct) / 100) * simWeight * 7700) / 7
        : -(dailyCalories - startingTdee);
      const targetIntake = isLoss
        ? Math.max(safetyFloor, Math.round(simTdee - desiredDailyDeficit))
        : dailyCalories;
      const weeklyKgDelta = ((targetIntake - simTdee) * 7) / 7700;
      simWeight = isLoss
        ? Math.max(safeTargetKg, simWeight + weeklyKgDelta)
        : Math.min(safeTargetKg, simWeight + weeklyKgDelta);
    }
    return round1(simWeight);
  };

  const projectedWeightAt6MonthsKg = runTo6M();
  const isLoss = deltaKg < 0;
  let sixMonthGoalStatus: RealisticProjectionResult['sixMonthGoalStatus'];
  let sixMonthStatusLabel: string;

  if (realisticWeeks !== null && realisticWeeks <= remainingWeeksTo6M - 1) {
    sixMonthGoalStatus = 'ahead';
    sixMonthStatusLabel = `Projected to reach ${safeTargetKg} kg before the 6-month mark (~${realisticWeeks} weeks).`;
  } else if (
    realisticWeeks !== null &&
    (realisticWeeks <= remainingWeeksTo6M + 2 || Math.abs(projectedWeightAt6MonthsKg - safeTargetKg) <= 0.8)
  ) {
    sixMonthGoalStatus = 'on_track';
    sixMonthStatusLabel = `On track for ${projectedWeightAt6MonthsKg} kg by month 6 (target: ${safeTargetKg} kg).`;
  } else {
    sixMonthGoalStatus = 'behind';
    const gap = round1(Math.abs(projectedWeightAt6MonthsKg - safeTargetKg));
    sixMonthStatusLabel = `At a safe ${weeklyRatePct}%/week pace, month-6 weight projects to ~${projectedWeightAt6MonthsKg} kg (~${gap} kg from ${safeTargetKg} kg target).`;
  }

  const status = isLoss ? 'loss' : 'gain';
  const summaryText =
    optimisticWeeks !== null && conservativeWeeks !== null
      ? `Estimated ${optimisticWeeks}–${conservativeWeeks} weeks (${optimisticDateIso} to ${conservativeDateIso})`
      : `Estimated ${realistic.weeks}+ weeks at current safety-floored rate`;

  return {
    status,
    deltaKg,
    weeklyRatePct,
    weeklyRateKg,
    optimisticWeeks,
    realisticWeeks,
    conservativeWeeks,
    optimisticDateIso,
    conservativeDateIso,
    projectedWeightAt6MonthsKg,
    sixMonthGoalStatus,
    sixMonthStatusLabel,
    maintenanceWeeksIncluded: realistic.maintenanceCount,
    summaryText,
    approximationNote,
  };
}

/**
 * Evaluates weekly check-in trigger (Monday OR >= 7 days since last check-in) and adaptive calorie adjustments.
 */
export function evaluateWeeklyCheckIn(params: {
  profile: UserProfile;
  weightLogs: WeightLogEntry[];
  foodLogs: FoodLogEntry[];
  todayIso: string;
}): WeeklyCheckInEvaluation {
  const { profile, weightLogs, foodLogs, todayIso } = params;
  const weekKey = getMondayOfWeekISO(todayIso);
  const daysSinceStart = daysBetweenISO(profile.startDate, todayIso);
  const daysSinceLastCheckIn = profile.lastCheckInDate
    ? daysBetweenISO(profile.lastCheckInDate, todayIso)
    : daysSinceStart;

  const isMonday = getDayOfWeekFromISO(todayIso) === 'Monday';
  const isDue =
    daysSinceStart >= 7 &&
    profile.lastCheckInDate !== todayIso &&
    profile.dismissedCheckInWeekKey !== weekKey &&
    (isMonday || daysSinceLastCheckIn >= 7);

  const nextCheckInDateIso = profile.lastCheckInDate
    ? addDaysISO(profile.lastCheckInDate, 7)
    : addDaysISO(weekKey, 7);

  const trendNow = calculateEmaTrendWeight(
    weightLogs,
    profile.currentWeightKg || profile.startWeightKg,
    todayIso,
  );
  const trend7Ago = calculateEmaTrendWeight(
    weightLogs,
    trendNow.trendWeightKg,
    addDaysISO(todayIso, -7),
  );
  const trend14Ago = calculateEmaTrendWeight(
    weightLogs,
    trend7Ago.trendWeightKg,
    addDaysISO(todayIso, -14),
  );

  const weeklyDeltaKg = round2(trendNow.trendWeightKg - trend7Ago.trendWeightKg);
  const weeklyLossPct =
    trend7Ago.trendWeightKg > 0
      ? round2(((trend7Ago.trendWeightKg - trendNow.trendWeightKg) / trend7Ago.trendWeightKg) * 100)
      : 0;
  const prevWeeklyLossPct =
    trend14Ago.trendWeightKg > 0
      ? round2(((trend14Ago.trendWeightKg - trend7Ago.trendWeightKg) / trend14Ago.trendWeightKg) * 100)
      : 0;

  // Analyze Week 1 ([-6..0]) and Week 2 ([-13..-7]) food intake (ignore incomplete <800 kcal days)
  const foodByDay = new Map<string, { cal: number; pro: number }>();
  for (const f of foodLogs) {
    const prev = foodByDay.get(f.date) ?? { cal: 0, pro: 0 };
    foodByDay.set(f.date, { cal: prev.cal + f.calories, pro: prev.pro + f.proteinG });
  }

  const w1Start = addDaysISO(todayIso, -6);
  const w2Start = addDaysISO(todayIso, -13);
  const w2End = addDaysISO(todayIso, -7);

  const w1Valid: Array<{ cal: number; pro: number }> = [];
  const w2Valid: Array<{ cal: number; pro: number }> = [];
  for (const [dt, sums] of foodByDay.entries()) {
    if (sums.cal < 800) continue;
    if (dt >= w1Start && dt <= todayIso) w1Valid.push(sums);
    else if (dt >= w2Start && dt <= w2End) w2Valid.push(sums);
  }

  const avgDailyCalories7d =
    w1Valid.length > 0
      ? Math.round(w1Valid.reduce((s, d) => s + d.cal, 0) / w1Valid.length)
      : 0;
  const avgDailyProtein7d =
    w1Valid.length > 0
      ? round1(w1Valid.reduce((s, d) => s + d.pro, 0) / w1Valid.length)
      : 0;

  const age = calculateAgeFromDob(profile.dateOfBirth, todayIso) ?? profile.age;
  const mifflin = calculateMifflinStJeorBmr(
    trendNow.trendWeightKg,
    profile.heightCm,
    age,
    profile.sex,
  );
  const katch = calculateKatchMcArdleBmr(trendNow.trendWeightKg, profile.bodyFatPct);
  const activeBmr = katch ? katch.bmr : mifflin;
  const safetyFloor = calculateSafetyCalorieFloor(profile.sex, activeBmr);

  const adaptive = calculateAdaptiveTdee({
    profile,
    weightLogs,
    foodLogs,
    referenceIso: todayIso,
  });

  const lowIntakeBelowFloor = w1Valid.length >= 2 && avgDailyCalories7d < safetyFloor;
  const lowIntakeMessage = lowIntakeBelowFloor
    ? `Your 7-day average (${avgDailyCalories7d} kcal) is below your safe minimum (${safetyFloor} kcal). Eating closer to your daily target helps preserve muscle, hormones, and energy — calories were not lowered.`
    : null;

  const isMaintenanceWeekActive = isMaintenanceWeekActiveOnDate(profile, todayIso);
  const shouldOfferMaintenanceWeek =
    profile.plannedMaintenanceWeeksEnabled &&
    !isMaintenanceWeekActive &&
    profile.fitnessGoal === 'fat_loss' &&
    profile.dietingWeeksCompleted >= 10 &&
    profile.dietingWeeksCompleted % 10 === 0;

  let recommendedCalories = profile.calorieTarget;
  let adjustmentKcal = 0;
  let reason = 'Pace matches your target rate — keep targets steady this week.';

  if (isMaintenanceWeekActive) {
    recommendedCalories = adaptive.blendedTdee;
    adjustmentKcal = recommendedCalories - profile.calorieTarget;
    reason = 'Planned maintenance week active: calories set to adaptive TDEE to support recovery and hormone balance.';
  } else if (lowIntakeBelowFloor) {
    // Safety rule: do NOT lower calories when 7-day average is below safety floor
    recommendedCalories = Math.max(safetyFloor, profile.calorieTarget);
    adjustmentKcal = recommendedCalories - profile.calorieTarget;
    reason =
      '7-day average intake is below the safety floor — keeping target at or above floor rather than reducing calories.';
  } else if (profile.fitnessGoal === 'fat_loss' && daysSinceStart >= 14) {
    const targetPct = Math.max(0.5, profile.targetLossRatePctPerWeek || 0.7);
    const hasTwoWeeksTrend = trend14Ago.sampleCount >= 2 && trend7Ago.sampleCount >= 2;
    const lostTooFastBothWeeks =
      hasTwoWeeksTrend && weeklyLossPct > 1.0 && prevWeeklyLossPct > 1.0;
    const lostTooSlowBothWeeks =
      hasTwoWeeksTrend &&
      weeklyLossPct < targetPct * 0.5 &&
      prevWeeklyLossPct < targetPct * 0.5 &&
      w1Valid.length >= 5 &&
      w2Valid.length >= 5;

    if (lostTooFastBothWeeks) {
      recommendedCalories = Math.min(adaptive.blendedTdee, profile.calorieTarget + 125);
      adjustmentKcal = recommendedCalories - profile.calorieTarget;
      reason = `Trend weight dropped >1.0%/wk for two consecutive weeks (${prevWeeklyLossPct}% & ${weeklyLossPct}%) — raising target by +${adjustmentKcal} kcal to spare lean muscle.`;
    } else if (lostTooSlowBothWeeks) {
      recommendedCalories = Math.max(safetyFloor, profile.calorieTarget - 100);
      adjustmentKcal = recommendedCalories - profile.calorieTarget;
      reason =
        adjustmentKcal < 0
          ? `Trend weight changed below half your ${targetPct}%/wk goal for 2 consecutive weeks with consistent logging (${w1Valid.length} & ${w2Valid.length} days) — adjusting by ${adjustmentKcal} kcal.`
          : `Loss was slower than half your ${targetPct}%/wk goal, but target is already at your ${safetyFloor} kcal safety floor.`;
    } else if (adaptive.isUnlocked) {
      const targetWeeklyKg = (targetPct / 100) * trendNow.trendWeightKg;
      const desiredDailyDeficit = Math.round((targetWeeklyKg * 7700) / 7);
      const modelRec = Math.max(safetyFloor, adaptive.blendedTdee - desiredDailyDeficit);
      const rawDiff = modelRec - profile.calorieTarget;
      const clampedDiff = Math.max(-100, Math.min(100, rawDiff));
      recommendedCalories = Math.max(safetyFloor, profile.calorieTarget + clampedDiff);
      adjustmentKcal = recommendedCalories - profile.calorieTarget;
      reason =
        Math.abs(adjustmentKcal) >= 15
          ? `Updated from adaptive TDEE (${adaptive.blendedTdee} kcal) & ${targetPct}%/wk goal on ${trendNow.trendWeightKg} kg trend weight.`
          : 'Trend weight and adaptive TDEE are right on pace this week.';
    }
  } else if (adaptive.isUnlocked && profile.fitnessGoal === 'maintenance') {
    const rawDiff = adaptive.blendedTdee - profile.calorieTarget;
    const clampedDiff = Math.max(-100, Math.min(100, rawDiff));
    recommendedCalories = Math.max(safetyFloor, profile.calorieTarget + clampedDiff);
    adjustmentKcal = recommendedCalories - profile.calorieTarget;
    reason = 'Maintenance calories synced with adaptive TDEE.';
  }

  const checkInRecord: WeeklyCheckInRecord = {
    id: `checkin-${weekKey}`,
    weekKey,
    date: todayIso,
    trendWeightKg: trendNow.trendWeightKg,
    weeklyDeltaKg,
    weeklyLossPct,
    avgDailyCalories: avgDailyCalories7d,
    avgDailyProteinG: avgDailyProtein7d,
    adaptiveTdeeKcal: adaptive.blendedTdee,
    recommendedCalories,
    adjustmentKcal,
    reason,
    status: profile.weeklyCheckInMode === 'auto' ? 'auto_applied' : 'pending',
  };

  return {
    isDue,
    weekKey,
    nextCheckInDateIso,
    trendWeightKg: trendNow.trendWeightKg,
    weeklyDeltaKg,
    weeklyLossPct,
    avgDailyCalories7d,
    avgDailyProtein7d,
    validFoodDaysWeek1: w1Valid.length,
    validFoodDaysWeek2: w2Valid.length,
    lowIntakeBelowFloor,
    lowIntakeMessage,
    recommendedCalories,
    adjustmentKcal,
    reason,
    shouldOfferMaintenanceWeek,
    isMaintenanceWeekActive,
    checkInRecord,
  };
}

export function calculateComprehensivePlan(
  profile: UserProfile,
  referenceIso: string = formatDateISO(),
  context?: {
    weightLogs?: WeightLogEntry[];
    foodLogs?: FoodLogEntry[];
  },
): ComprehensivePlanResult {
  const trendWeightKg =
    context?.weightLogs && context.weightLogs.length > 0
      ? calculateEmaTrendWeight(
          context.weightLogs,
          profile.currentWeightKg || profile.startWeightKg || 65,
          referenceIso,
        ).trendWeightKg
      : Math.max(35, Math.min(250, profile.currentWeightKg || profile.startWeightKg || 65));

  const profileWithTrend: UserProfile = {
    ...profile,
    currentWeightKg: trendWeightKg,
  };

  const validation = validateProfileMetrics(profileWithTrend, referenceIso);
  const rawAge = calculateAgeFromDob(profile.dateOfBirth, referenceIso) ?? profile.age;
  const calculatedAge = Math.max(18, Math.min(100, rawAge));
  const safeHeightCm = Math.max(120, Math.min(230, profile.heightCm || 153));
  const safeWeightKg = Math.max(35, Math.min(250, trendWeightKg));
  const safeTargetKg = Math.max(35, Math.min(220, profile.targetWeightKg || safeWeightKg));
  const safeTrainingDays = Math.max(0, Math.min(7, Math.round(profile.weeklyTrainingDays ?? 0)));

  const bmi = calculateBmi(safeWeightKg, safeHeightCm);
  const bmrMifflin = calculateMifflinStJeorBmr(
    safeWeightKg,
    safeHeightCm,
    calculatedAge,
    profile.sex,
  );
  const bmrKatchMcArdle = calculateKatchMcArdleBmr(safeWeightKg, profile.bodyFatPct);

  const activeBmr = bmrKatchMcArdle ? bmrKatchMcArdle.bmr : bmrMifflin;
  const activeBmrFormula = bmrKatchMcArdle ? 'Katch–McArdle' : 'Mifflin–St Jeor';
  const activityMultiplier = getActivityMultiplierForLevel(profile.activityLevel);
  const formulaTdee = Math.round(activeBmr * activityMultiplier);

  const adaptiveTdee = calculateAdaptiveTdee({
    profile: profileWithTrend,
    weightLogs: context?.weightLogs ?? [],
    foodLogs: context?.foodLogs ?? [],
    referenceIso,
    formulaTdeeOverride: formulaTdee,
  });

  const tdee = adaptiveTdee.blendedTdee;
  const minSafeCalories = calculateSafetyCalorieFloor(profile.sex, activeBmr);
  const isMaintenanceWeekActive = isMaintenanceWeekActiveOnDate(profile, referenceIso);

  const targetLossRatePctPerWeek =
    profile.fitnessGoal === 'fat_loss'
      ? Math.max(0.25, Math.min(1.5, profile.targetLossRatePctPerWeek || 0.7))
      : profile.fitnessGoal === 'muscle_gain'
      ? Math.max(0.1, Math.min(0.8, profile.targetLossRatePctPerWeek || 0.35))
      : profile.fitnessGoal === 'body_recomposition'
      ? 0.35
      : 0;
  const targetLossRateKgPerWeek = round2((targetLossRatePctPerWeek / 100) * safeWeightKg);

  let desiredDeltaKcal = 0;
  if (isMaintenanceWeekActive || profile.fitnessGoal === 'maintenance') {
    desiredDeltaKcal = 0;
  } else if (profile.fitnessGoal === 'fat_loss') {
    desiredDeltaKcal = -Math.round((targetLossRateKgPerWeek * 7700) / 7);
  } else if (profile.fitnessGoal === 'body_recomposition') {
    desiredDeltaKcal = -Math.min(250, Math.max(120, Math.round(tdee * 0.1)));
  } else if (profile.fitnessGoal === 'muscle_gain') {
    desiredDeltaKcal = Math.min(550, Math.round((targetLossRateKgPerWeek * 7700) / 7));
  }

  const uncappedCalories = tdee + desiredDeltaKcal;
  const safetyFloorApplied = uncappedCalories < minSafeCalories;
  const recommendedCalories = Math.max(minSafeCalories, Math.round(uncappedCalories));
  const deficitOrSurplusKcal = recommendedCalories - tdee;

  const macros = calculateMacroTargets({
    calories: recommendedCalories,
    trendWeightKg: safeWeightKg,
    targetWeightKg: safeTargetKg,
    proteinPerKgGoal: profile.proteinPerKgGoal ?? 2.0,
  });

  const recommendedFibreG = Math.max(
    profile.sex === 'female' ? 25 : 30,
    Math.round((recommendedCalories / 1000) * 14),
  );
  const recommendedWaterMl = Math.min(
    4500,
    Math.max(1600, Math.round((safeWeightKg * 30 + safeTrainingDays * 50) / 50) * 50),
  );

  const timeframe = simulateRealisticProjection({
    profile: profileWithTrend,
    trendWeightKg: safeWeightKg,
    dailyCalories: recommendedCalories,
    safetyFloor: minSafeCalories,
    startingTdee: tdee,
    referenceIso,
  });

  return {
    calculatedAge,
    validation,
    effectiveWeightKg: safeWeightKg,
    bmi,
    bmrMifflin,
    bmrKatchMcArdle,
    activeBmr,
    activeBmrFormula,
    activityMultiplier,
    tdee,
    formulaTdee,
    adaptiveTdee,
    targetLossRatePctPerWeek,
    targetLossRateKgPerWeek,
    recommendedCalories,
    minSafeCalories,
    safetyFloorApplied,
    deficitOrSurplusKcal,
    macros,
    recommendedFibreG,
    recommendedWaterMl,
    timeframe,
    isMaintenanceWeekActive,
  };
}

export function calculateTdeeAndDeficit(profile: UserProfile, trendWeightKg?: number): {
  bmr: number;
  tdee: number;
  suggestedDeficitCalories: number;
  estimatedWeeklyLossKg: number;
} {
  const weight = trendWeightKg ?? profile.currentWeightKg ?? profile.startWeightKg;
  const age = calculateAgeFromDob(profile.dateOfBirth) ?? profile.age;
  const bmrMifflin = calculateMifflinStJeorBmr(weight, profile.heightCm, age, profile.sex ?? 'female');
  const katch = calculateKatchMcArdleBmr(weight, profile.bodyFatPct ?? null);
  const bmr = katch ? katch.bmr : bmrMifflin;
  const mult = profile.activityLevel
    ? getActivityMultiplierForLevel(profile.activityLevel)
    : profile.activityMultiplier;
  const tdee = profile.lastAdaptiveTdeeKcal ?? Math.round(bmr * mult);
  const floor = calculateSafetyCalorieFloor(profile.sex ?? 'female', bmr);
  const weeklyKg = ((profile.targetLossRatePctPerWeek || 0.7) / 100) * weight;
  const suggestedDeficitCalories = Math.max(floor, Math.round(tdee - (weeklyKg * 7700) / 7));
  const dailyDeficit = Math.max(0, tdee - profile.calorieTarget);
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

  const sumOpt = (pick: (e: FoodLogEntry) => number | undefined) =>
    entries.reduce((sum, item) => sum + (pick(item) ?? 0), 0);
  const fibreTotal = round1(entries.reduce((sum, item) => sum + (item.fibreG ?? 0), 0));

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
    // Not capped at 100: 150 means "50% over target". Clamp only when drawing a bar or ring.
    percentCalories: profile.calorieTarget > 0 ? Math.round((rounded.calories / profile.calorieTarget) * 100) : 0,
    percentProtein: profile.proteinTargetG > 0 ? Math.round((rounded.proteinG / profile.proteinTargetG) * 100) : 0,
    percentCarbs: profile.carbsTargetG > 0 ? Math.round((rounded.carbsG / profile.carbsTargetG) * 100) : 0,
    percentFat: profile.fatTargetG > 0 ? Math.round((rounded.fatG / profile.fatTargetG) * 100) : 0,
    fibreG: fibreTotal,
    sugarG: round1(sumOpt((e) => e.sugarG)),
    saturatedFatG: round1(sumOpt((e) => e.saturatedFatG)),
    saltG: Math.round(sumOpt((e) => e.saltG) * 100) / 100,
    fibreTargetG: profile.fibreTargetG,
    percentFibre: profile.fibreTargetG > 0 ? Math.min(100, Math.round((fibreTotal / profile.fibreTargetG) * 100)) : 0,
  };
}

export type CalorieDayStatus = 'none' | 'low' | 'good' | 'over';

/** Colour class for a calendar day: nothing logged, under 85% of target, 85–100%, or over target. */
export function calorieDayStatus(hasLogs: boolean, percentCalories: number): CalorieDayStatus {
  if (!hasLogs) return 'none';
  if (percentCalories > 100) return 'over';
  if (percentCalories >= 85) return 'good';
  return 'low';
}

export interface NutritionWeekDay {
  date: string;
  hasLogs: boolean;
  summary: DailyNutritionSummary;
}

export interface NutritionWeekSummary {
  weekStart: string; // Monday
  weekEnd: string; // Sunday
  days: NutritionWeekDay[]; // always 7, Monday first
  loggedDays: number;
  totals: MacroSummary;
  /** Average per day that has food logged (0 when nothing is logged). */
  averagePerLoggedDay: MacroSummary;
  /** Weekly target = daily target x 7. */
  weeklyTarget: MacroSummary;
  /** Week total as % of the weekly target. Not capped, 120 means 20% over. */
  percentOfWeeklyTarget: { calories: number; proteinG: number; carbsG: number; fatG: number };
  /** Fibre for the week: more is better, so going over is never flagged. */
  fibre: { totalG: number; targetG: number; percent: number; averagePerLoggedDayG: number };
  daysOverCalories: number;
}

export function summarizeNutritionWeek(
  foodLogs: FoodLogEntry[],
  profile: UserProfile,
  anyDateInWeekIso: string,
): NutritionWeekSummary {
  const weekStart = getMondayOfWeekISO(anyDateInWeekIso);
  const days: NutritionWeekDay[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDaysISO(weekStart, i);
    const entries = foodLogs.filter((f) => f.date === date);
    days.push({ date, hasLogs: entries.length > 0, summary: summarizeDailyNutrition(entries, profile) });
  }
  const logged = days.filter((d) => d.hasLogs);
  const sum = (pick: (m: MacroSummary) => number) => days.reduce((a, d) => a + pick(d.summary.consumed), 0);
  const totals: MacroSummary = {
    calories: Math.round(sum((m) => m.calories)),
    proteinG: round1(sum((m) => m.proteinG)),
    carbsG: round1(sum((m) => m.carbsG)),
    fatG: round1(sum((m) => m.fatG)),
  };
  const n = logged.length;
  const averagePerLoggedDay: MacroSummary = {
    calories: n ? Math.round(totals.calories / n) : 0,
    proteinG: n ? round1(totals.proteinG / n) : 0,
    carbsG: n ? round1(totals.carbsG / n) : 0,
    fatG: n ? round1(totals.fatG / n) : 0,
  };
  const weeklyTarget: MacroSummary = {
    calories: profile.calorieTarget * 7,
    proteinG: profile.proteinTargetG * 7,
    carbsG: profile.carbsTargetG * 7,
    fatG: profile.fatTargetG * 7,
  };
  const pct = (value: number, target: number) => (target > 0 ? Math.round((value / target) * 100) : 0);
  const fibreTotal = round1(days.reduce((a, d) => a + d.summary.fibreG, 0));
  const fibreTarget = round1((profile.fibreTargetG || 0) * 7);
  return {
    weekStart,
    weekEnd: addDaysISO(weekStart, 6),
    days,
    loggedDays: n,
    totals,
    averagePerLoggedDay,
    weeklyTarget,
    percentOfWeeklyTarget: {
      calories: pct(totals.calories, weeklyTarget.calories),
      proteinG: pct(totals.proteinG, weeklyTarget.proteinG),
      carbsG: pct(totals.carbsG, weeklyTarget.carbsG),
      fatG: pct(totals.fatG, weeklyTarget.fatG),
    },
    fibre: {
      totalG: fibreTotal,
      targetG: fibreTarget,
      percent: pct(fibreTotal, fibreTarget),
      averagePerLoggedDayG: n ? round1(fibreTotal / n) : 0,
    },
    daysOverCalories: logged.filter((d) => d.summary.percentCalories > 100).length,
  };
}

/** Width (0–100) for a progress bar, whatever the real percentage is. */
export function barWidthPct(percent: number): number {
  return Math.max(0, Math.min(100, percent));
}

export interface NutritionHistoryDay {
  date: string; // YYYY-MM-DD
  entries: FoodLogEntry[];
  summary: DailyNutritionSummary;
}

/** One row per day that has food logged, newest day first, with that day's totals vs. the targets. */
export function buildNutritionHistory(
  foodLogs: FoodLogEntry[],
  profile: UserProfile,
): NutritionHistoryDay[] {
  const byDate = new Map<string, FoodLogEntry[]>();
  for (const entry of foodLogs) {
    const list = byDate.get(entry.date);
    if (list) list.push(entry);
    else byDate.set(entry.date, [entry]);
  }
  return Array.from(byDate.entries())
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([date, entries]) => ({
      date,
      entries: [...entries].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      summary: summarizeDailyNutrition(entries, profile),
    }));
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

export function getProgressiveOverloadSuggestion(
  exercise: ExerciseDefinition,
  previousLog: SessionExerciseLog | null,
): OverloadGuidance {
  if (!previousLog || previousLog.skipped) {
    return {
      lastPerformanceText: 'No previous session logged yet',
      suggestionText: `Choose a starting load that leaves ~3–4 reps in reserve (RIR) for ${exercise.sets} × ${exercise.repMin}–${exercise.repMax} ${exercise.repUnit}.`,
      suggestedWeightKg: exercise.recommendedWeightKg,
      suggestedReps: exercise.repMin,
      readyToIncrease: false,
    };
  }

  const completedSets = previousLog.sets.filter((s) => s.completed);
  if (completedSets.length === 0) {
    return {
      lastPerformanceText: 'Previous session had 0 completed sets',
      suggestionText: `Start with a controlled load for ${exercise.repMin} ${exercise.repUnit}.`,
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
    maxWeight > 0 &&
    completedSets.length >= exercise.sets &&
    completedSets.every((s) => s.reps >= exercise.repMax && s.weightKg >= maxWeight);

  if (allSetsHitCeiling && exercise.incrementKg > 0) {
    const nextWeight = round1(maxWeight + exercise.incrementKg);
    return {
      lastPerformanceText,
      suggestionText: `All sets reached ${exercise.repMax} reps. Consider confirming +${exercise.incrementKg} kg (${nextWeight} kg) and resetting to ${exercise.repMin} reps.`,
      suggestedWeightKg: nextWeight,
      suggestedReps: exercise.repMin,
      readyToIncrease: true,
    };
  }

  const minRepsHit = Math.min(...completedSets.map((s) => s.reps));
  const nextRepTarget = Math.min(exercise.repMax, minRepsHit + 1);
  return {
    lastPerformanceText,
    suggestionText:
      maxWeight > 0
        ? `Keep ${maxWeight} kg and aim for ${nextRepTarget}–${exercise.repMax} reps across all ${exercise.sets} sets before adding weight.`
        : `Record your working weight and aim for ${exercise.repMin}–${exercise.repMax} reps.`,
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
  const latestWeight =
    sortedWeights.length > 0
      ? sortedWeights[sortedWeights.length - 1].weightKg
      : profile.startWeightKg;
  const trendResult = calculateEmaTrendWeight(sortedWeights, profile.startWeightKg, todayIso);
  const trendWeightKg = trendResult.trendWeightKg;
  const weeklyAvgWeight = calculateRollingWeightAverage(sortedWeights, todayIso, 7) ?? trendWeightKg;
  const monthlyAvgWeight = calculateRollingWeightAverage(sortedWeights, todayIso, 30) ?? trendWeightKg;
  const goalMidpoint = round1((profile.targetWeightMinKg + profile.targetWeightMaxKg) / 2);
  const totalWeightLost = round1(profile.startWeightKg - trendWeightKg);
  const remainingToGoal = round1(Math.max(0, trendWeightKg - goalMidpoint));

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
    if (s.day === 'Wednesday' || s.exercises.some((e) => !e.skipped && e.category === 'cardio')) cardioDates.add(s.date);
  }
  for (const a of activityLogs) {
    if (a.cardioCompleted) cardioDates.add(a.date);
  }
  const cardioSessionsCompleted = cardioDates.size;

  return {
    latestWeight,
    trendWeightKg,
    trendMethod: trendResult.method,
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
