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
    description: 'Slight deficit (~10%) with elevated protein to gradually reduce fat and build strength.',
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
    | 'weightChangeRateKgPerWeek',
    string
  >>;
  warnings: string[];
}

export interface TimeframeEstimate {
  status: 'loss' | 'gain' | 'maintain' | 'reached' | 'mismatch';
  deltaKg: number;
  effectiveWeeklyChangeKg: number;
  estimatedWeeks: number | null;
  estimatedMonths: number | null;
  projectedDateIso: string | null;
  summaryText: string;
  approximationNote: string;
}

export interface ComprehensivePlanResult {
  calculatedAge: number;
  validation: ProfileValidationResult;
  bmi: BmiResult;
  bmrMifflin: number;
  bmrKatchMcArdle: KatchMcArdleResult | null;
  activeBmr: number;
  activeBmrFormula: 'Mifflin–St Jeor' | 'Katch–McArdle';
  activityMultiplier: number;
  tdee: number;
  recommendedCalories: number;
  minSafeCalories: number;
  safetyFloorApplied: boolean;
  deficitOrSurplusKcal: number;
  macros: MacroDistributionResult;
  recommendedFibreG: number;
  recommendedWaterMl: number;
  timeframe: TimeframeEstimate;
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

export function formatTargetWeightLabel(profile: Pick<UserProfile, 'targetWeightKg' | 'targetWeightMinKg' | 'targetWeightMaxKg'>): string {
  const min = round1(profile.targetWeightMinKg);
  const max = round1(profile.targetWeightMaxKg);
  if (Math.abs(min - max) < 0.05) {
    return `${round1(profile.targetWeightKg ?? min)} kg`;
  }
  return `${min}–${max} kg`;
}

export function normalizeProfile(
  raw: Partial<UserProfile> | undefined,
  referenceIso: string = formatDateISO(),
  latestLoggedWeightKg?: number,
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
    typeof raw?.currentWeightKg === 'number' && Number.isFinite(raw.currentWeightKg)
      ? round1(raw.currentWeightKg)
      : round1(latestLoggedWeightKg ?? startWeightKg);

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

  const defaultRate =
    fitnessGoal === 'fat_loss' ? 0.5 : fitnessGoal === 'muscle_gain' ? 0.25 : 0;
  const weightChangeRateKgPerWeek =
    typeof raw?.weightChangeRateKgPerWeek === 'number' && Number.isFinite(raw.weightChangeRateKgPerWeek)
      ? Math.max(0, Math.min(1.5, Math.round(raw.weightChangeRateKgPerWeek * 20) / 20))
      : defaultRate;

  const calorieTarget =
    typeof raw?.calorieTarget === 'number' && Number.isFinite(raw.calorieTarget)
      ? Math.round(raw.calorieTarget)
      : 1500;
  const proteinTargetG =
    typeof raw?.proteinTargetG === 'number' && Number.isFinite(raw.proteinTargetG)
      ? Math.round(raw.proteinTargetG)
      : 108;
  const carbsTargetG =
    typeof raw?.carbsTargetG === 'number' && Number.isFinite(raw.carbsTargetG)
      ? Math.round(raw.carbsTargetG)
      : 162;
  const fatTargetG =
    typeof raw?.fatTargetG === 'number' && Number.isFinite(raw.fatTargetG)
      ? Math.round(raw.fatTargetG)
      : 47;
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
    weightChangeRateKgPerWeek,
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
    errors.currentWeightKg = 'Current weight must be between 35 kg and 250 kg.';
  }

  if (
    !Number.isFinite(profile.targetWeightKg) ||
    profile.targetWeightKg < 35 ||
    profile.targetWeightKg > 220
  ) {
    errors.targetWeightKg = 'Target weight must be between 35 kg and 220 kg.';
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

  const maxRate = profile.fitnessGoal === 'muscle_gain' ? 0.6 : 1.0;
  if (
    !Number.isFinite(profile.weightChangeRateKgPerWeek) ||
    profile.weightChangeRateKgPerWeek < 0 ||
    profile.weightChangeRateKgPerWeek > maxRate
  ) {
    errors.weightChangeRateKgPerWeek =
      profile.fitnessGoal === 'muscle_gain'
        ? 'Healthy lean muscle gain rates are typically 0.1–0.6 kg/week.'
        : 'Safe adult weight loss rates should not exceed 1.0 kg/week without clinical supervision.';
  }

  // Advisory adult safety warnings
  if (Number.isFinite(profile.heightCm) && profile.heightCm >= 120 && Number.isFinite(profile.targetWeightKg)) {
    const targetBmi = profile.targetWeightKg / (profile.heightCm / 100) ** 2;
    if (targetBmi < 18.5) {
      warnings.push(
        `Your target weight (${round1(profile.targetWeightKg)} kg) corresponds to a BMI of ${round1(targetBmi)} kg/m² (Underweight range). Discuss underweight targets with a healthcare professional.`,
      );
    }
  }

  if (
    profile.fitnessGoal === 'fat_loss' &&
    Number.isFinite(profile.currentWeightKg) &&
    profile.currentWeightKg > 0 &&
    profile.weightChangeRateKgPerWeek > profile.currentWeightKg * 0.01
  ) {
    warnings.push(
      `A rate above ~1% of body weight/week (${round1(profile.currentWeightKg * 0.01)} kg/wk) increases muscle loss and fatigue risk.`,
    );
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
      'Fitness goal is set to Fat Loss, but target weight is at or above current weight. Consider Maintenance or Body Recomposition.',
    );
  }
  if (profile.fitnessGoal === 'muscle_gain' && profile.targetWeightKg <= profile.currentWeightKg + 0.1) {
    warnings.push(
      'Fitness goal is set to Muscle Gain, but target weight is at or below current weight.',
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

/**
 * Mifflin–St Jeor BMR equation:
 * Female: (10 × weight_kg) + (6.25 × height_cm) - (5 × age) - 161
 * Male:   (10 × weight_kg) + (6.25 × height_cm) - (5 × age) + 5
 */
export function calculateMifflinStJeorBmr(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: Sex = 'female',
): number {
  const sexOffset = sex === 'male' ? 5 : -161;
  return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + sexOffset);
}

/**
 * Katch–McArdle BMR equation (when body fat % is known):
 * Lean Body Mass (kg) = weight_kg × (1 - bodyFat% / 100)
 * BMR = 370 + (21.6 × Lean Body Mass)
 */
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

export function calculateComprehensivePlan(
  profile: UserProfile,
  referenceIso: string = formatDateISO(),
): ComprehensivePlanResult {
  const validation = validateProfileMetrics(profile, referenceIso);
  const rawAge = calculateAgeFromDob(profile.dateOfBirth, referenceIso) ?? profile.age;
  const calculatedAge = Math.max(18, Math.min(100, rawAge));
  const safeHeightCm = Math.max(120, Math.min(230, profile.heightCm || 153));
  const safeWeightKg = Math.max(35, Math.min(250, profile.currentWeightKg || profile.startWeightKg || 65));
  const safeTargetKg = Math.max(35, Math.min(220, profile.targetWeightKg || safeWeightKg));
  const safeTrainingDays = Math.max(0, Math.min(7, Math.round(profile.weeklyTrainingDays ?? 0)));

  const bmi = calculateBmi(safeWeightKg, safeHeightCm);
  const bmrMifflin = calculateMifflinStJeorBmr(safeWeightKg, safeHeightCm, calculatedAge, profile.sex);
  const bmrKatchMcArdle = calculateKatchMcArdleBmr(safeWeightKg, profile.bodyFatPct);

  const activeBmr = bmrKatchMcArdle ? bmrKatchMcArdle.bmr : bmrMifflin;
  const activeBmrFormula = bmrKatchMcArdle ? 'Katch–McArdle' : 'Mifflin–St Jeor';
  const activityMultiplier = getActivityMultiplierForLevel(profile.activityLevel);
  const tdee = Math.round(activeBmr * activityMultiplier);

  const minSafeCalories = profile.sex === 'female' ? 1200 : 1500;
  let desiredDeltaKcal = 0;

  if (profile.fitnessGoal === 'fat_loss') {
    const safeLossRate = Math.max(0.1, Math.min(1.0, profile.weightChangeRateKgPerWeek || 0.5));
    desiredDeltaKcal = -Math.round((safeLossRate * 7700) / 7);
  } else if (profile.fitnessGoal === 'body_recomposition') {
    desiredDeltaKcal = -Math.min(250, Math.max(120, Math.round(tdee * 0.1)));
  } else if (profile.fitnessGoal === 'muscle_gain') {
    const safeGainRate = Math.max(0.1, Math.min(0.6, profile.weightChangeRateKgPerWeek || 0.25));
    desiredDeltaKcal = Math.min(550, Math.round((safeGainRate * 7700) / 7));
  }

  const uncappedCalories = tdee + desiredDeltaKcal;
  const safetyFloorApplied = uncappedCalories < minSafeCalories;
  const recommendedCalories = Math.max(minSafeCalories, Math.round(uncappedCalories));
  const deficitOrSurplusKcal = recommendedCalories - tdee;

  // Evidence-based protein, fat & carb targets
  let targetProteinG: number;
  if (bmrKatchMcArdle) {
    const lbmMult =
      profile.fitnessGoal === 'fat_loss' || profile.fitnessGoal === 'body_recomposition' ? 2.25 : 2.05;
    targetProteinG = Math.round(bmrKatchMcArdle.leanBodyMassKg * lbmMult);
  } else {
    const refWeight =
      profile.fitnessGoal === 'fat_loss' || profile.fitnessGoal === 'body_recomposition'
        ? bmi.bmi >= 25
          ? Math.max(safeTargetKg, safeWeightKg * 0.85)
          : safeWeightKg
        : safeWeightKg;
    const bodyWeightMult =
      profile.fitnessGoal === 'body_recomposition'
        ? 2.0
        : profile.fitnessGoal === 'fat_loss'
        ? 1.95
        : profile.fitnessGoal === 'muscle_gain'
        ? 1.8
        : 1.65;
    targetProteinG = Math.round(refWeight * bodyWeightMult);
  }

  const minProteinG = Math.max(50, Math.round((recommendedCalories * 0.2) / 4));
  const maxProteinG = Math.round((recommendedCalories * 0.4) / 4);
  const proteinG = Math.max(minProteinG, Math.min(maxProteinG, targetProteinG));

  const fatRatio =
    profile.fitnessGoal === 'fat_loss' || profile.fitnessGoal === 'body_recomposition' ? 0.28 : 0.27;
  const minFatG = Math.max(35, Math.round(safeWeightKg * 0.6));
  const maxFatAllowedG = Math.max(
    minFatG,
    Math.floor((recommendedCalories - proteinG * 4 - recommendedCalories * 0.2) / 9),
  );
  const fatG = Math.max(minFatG, Math.min(maxFatAllowedG, Math.round((recommendedCalories * fatRatio) / 9)));

  const remainingCarbCalories = Math.max(0, recommendedCalories - proteinG * 4 - fatG * 9);
  const carbsG = Math.max(50, Math.round(remainingCarbCalories / 4));

  const macros = calculateMacroDistributionPercentages(proteinG, carbsG, fatG);

  const recommendedFibreG = Math.max(
    profile.sex === 'female' ? 25 : 30,
    Math.round((recommendedCalories / 1000) * 14),
  );
  const recommendedWaterMl = Math.min(
    4500,
    Math.max(1600, Math.round((safeWeightKg * 30 + safeTrainingDays * 50) / 50) * 50),
  );

  // Timeframe approximation
  const deltaKg = round1(safeTargetKg - safeWeightKg);
  const effectiveWeeklyChangeKg = round1((deficitOrSurplusKcal * 7) / 7700);
  const approximationNote =
    'Approximation only (based on ~7,700 kcal per kg body mass). Real-world weight loss or gain fluctuates due to metabolic adaptation, water retention, menstrual cycles, adherence, and lean mass shifts.';

  let timeframe: TimeframeEstimate;
  if (Math.abs(deltaKg) < 0.2) {
    timeframe = {
      status: 'reached',
      deltaKg: 0,
      effectiveWeeklyChangeKg,
      estimatedWeeks: 0,
      estimatedMonths: 0,
      projectedDateIso: referenceIso,
      summaryText: 'Current weight is already at your target weight.',
      approximationNote,
    };
  } else if (profile.fitnessGoal === 'maintenance') {
    timeframe = {
      status: 'maintain',
      deltaKg,
      effectiveWeeklyChangeKg: 0,
      estimatedWeeks: null,
      estimatedMonths: null,
      projectedDateIso: null,
      summaryText: 'Maintenance targets are designed to keep your weight steady rather than shift toward a new target.',
      approximationNote,
    };
  } else if (deltaKg < 0 && deficitOrSurplusKcal < -25) {
    const absWeekly = (Math.abs(deficitOrSurplusKcal) * 7) / 7700;
    const weeks = round1(Math.abs(deltaKg) / absWeekly);
    const months = round1(weeks / 4.345);
    timeframe = {
      status: 'loss',
      deltaKg,
      effectiveWeeklyChangeKg: round1(absWeekly),
      estimatedWeeks: weeks,
      estimatedMonths: months,
      projectedDateIso: addDaysISO(referenceIso, Math.round(weeks * 7)),
      summaryText: `Approx. ${weeks} weeks (~${months} months) at ~${round1(absWeekly)} kg/week loss.`,
      approximationNote,
    };
  } else if (deltaKg > 0 && deficitOrSurplusKcal > 25) {
    const absWeekly = (Math.abs(deficitOrSurplusKcal) * 7) / 7700;
    const weeks = round1(deltaKg / absWeekly);
    const months = round1(weeks / 4.345);
    timeframe = {
      status: 'gain',
      deltaKg,
      effectiveWeeklyChangeKg: round1(absWeekly),
      estimatedWeeks: weeks,
      estimatedMonths: months,
      projectedDateIso: addDaysISO(referenceIso, Math.round(weeks * 7)),
      summaryText: `Approx. ${weeks} weeks (~${months} months) at ~${round1(absWeekly)} kg/week gain.`,
      approximationNote,
    };
  } else {
    timeframe = {
      status: 'mismatch',
      deltaKg,
      effectiveWeeklyChangeKg,
      estimatedWeeks: null,
      estimatedMonths: null,
      projectedDateIso: null,
      summaryText: 'Current calorie goal direction does not move toward your target weight.',
      approximationNote,
    };
  }

  return {
    calculatedAge,
    validation,
    bmi,
    bmrMifflin,
    bmrKatchMcArdle,
    activeBmr,
    activeBmrFormula,
    activityMultiplier,
    tdee,
    recommendedCalories,
    minSafeCalories,
    safetyFloorApplied,
    deficitOrSurplusKcal,
    macros,
    recommendedFibreG,
    recommendedWaterMl,
    timeframe,
  };
}

export function calculateTdeeAndDeficit(profile: UserProfile, latestWeightKg?: number): {
  bmr: number;
  tdee: number;
  suggestedDeficitCalories: number;
  estimatedWeeklyLossKg: number;
} {
  const weight = latestWeightKg ?? profile.currentWeightKg ?? profile.startWeightKg;
  const age = calculateAgeFromDob(profile.dateOfBirth) ?? profile.age;
  const bmrMifflin = calculateMifflinStJeorBmr(weight, profile.heightCm, age, profile.sex ?? 'female');
  const katch = calculateKatchMcArdleBmr(weight, profile.bodyFatPct ?? null);
  const bmr = katch ? katch.bmr : bmrMifflin;
  const mult = profile.activityLevel
    ? getActivityMultiplierForLevel(profile.activityLevel)
    : profile.activityMultiplier;
  const tdee = Math.round(bmr * mult);
  const floor = profile.sex === 'male' ? 1500 : 1200;
  const suggestedDeficitCalories = Math.max(floor, tdee - 420);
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
