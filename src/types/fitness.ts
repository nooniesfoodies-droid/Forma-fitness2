export type MealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks';

export type NavSection =
  | 'dashboard'
  | 'nutrition'
  | 'water'
  | 'workout'
  | 'activity'
  | 'weight'
  | 'progress'
  | 'calendar'
  | 'settings';

export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type MuscleGroup =
  | 'shoulders'
  | 'upper_back'
  | 'lower_back'
  | 'lats'
  | 'chest'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'core'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves'
  | 'cardio';

export type ExercisePoseKey =
  | 'overhead_press'
  | 'bent_row'
  | 'incline_press'
  | 'lateral_raise'
  | 'pullup_bar'
  | 'bicep_curl'
  | 'tricep_extension'
  | 'face_pull_rear_delt'
  | 'squat'
  | 'romanian_deadlift'
  | 'hip_thrust'
  | 'lunge_split'
  | 'leg_curl_ball'
  | 'calf_raise'
  | 'plank_ball'
  | 'dead_bug_hanging'
  | 'stationary_bike'
  | 'treadmill_intervals'
  | 'kettlebell_swing'
  | 'floor_press';

export type Sex = 'female' | 'male';

export type ActivityLevel =
  | 'sedentary'
  | 'lightly_active'
  | 'moderately_active'
  | 'very_active'
  | 'extra_active';

export type FitnessGoal =
  | 'fat_loss'
  | 'maintenance'
  | 'body_recomposition'
  | 'muscle_gain';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface HistoricalTargetSnapshot {
  effectiveDate: string; // YYYY-MM-DD
  calorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  fibreTargetG: number;
  waterTargetMl: number;
}

export interface RecapViewState {
  lastDailyRecapDate: string | null; // YYYY-MM-DD of yesterday's recap shown or local calendar date shown
  lastDailyShownOnDate: string | null; // YYYY-MM-DD (local date when auto daily recap was last shown/dismissed)
  lastWeeklyShownWeekStart: string | null; // YYYY-MM-DD (Monday of the completed week shown)
}

export type WeeklyCheckInMode = 'ask' | 'auto';

export interface WeeklyCheckInRecord {
  id: string;
  weekKey: string; // YYYY-MM-DD (Monday of check-in week)
  date: string; // YYYY-MM-DD
  trendWeightKg: number;
  weeklyDeltaKg: number;
  weeklyLossPct: number;
  avgDailyCalories: number;
  avgDailyProteinG: number;
  adaptiveTdeeKcal: number;
  recommendedCalories: number;
  adjustmentKcal: number;
  reason: string;
  status: 'pending' | 'accepted' | 'auto_applied' | 'dismissed';
}

export interface RecoveryCheckInLog {
  date: string; // YYYY-MM-DD
  energy: 1 | 2 | 3 | 4 | 5;
  soreness: 1 | 2 | 3 | 4 | 5;
  sleepHours: number;
  notes?: string;
}

export interface MenstrualCycleLog {
  date: string; // YYYY-MM-DD
  phaseNote?: string;
  highWaterRetentionExpected?: boolean;
}

export interface ConfirmedProgressionDecision {
  exerciseId: string;
  date: string; // YYYY-MM-DD
  approvedWeightKg: number;
}

export interface UserProfile {
  /** True only on a brand-new install until the person has entered their own details. */
  needsSetup?: boolean;
  name: string;
  dateOfBirth: string; // YYYY-MM-DD
  age: number;
  sex: Sex;
  heightCm: number;
  startWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  targetWeightMinKg: number;
  targetWeightMaxKg: number;
  bodyFatPct: number | null;
  activityLevel: ActivityLevel;
  weeklyTrainingDays: number;
  fitnessGoal: FitnessGoal;
  targetLossRatePctPerWeek: number; // default 0.7 (allowed 0.5-1.0 for fat_loss)
  weightChangeRateKgPerWeek?: number; // legacy/derived compatibility field
  proteinPerKgGoal: number; // 1.8 - 2.2 g/kg of goal weight, default 2.0
  weeklyCheckInMode: WeeklyCheckInMode; // 'ask' (default) | 'auto'
  plannedMaintenanceWeeksEnabled: boolean; // default false
  lastCheckInDate: string | null; // YYYY-MM-DD
  lastAdaptiveTdeeKcal: number | null;
  lastAdaptiveTdeeUpdatedDate: string | null;
  activeMaintenanceWeekStart: string | null; // YYYY-MM-DD (Monday or start date of active maintenance week)
  dietingWeeksCompleted: number;
  dismissedCheckInWeekKey: string | null;
  cycleTrackingEnabled?: boolean;
  startDate: string; // YYYY-MM-DD
  calorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  fibreTargetG: number;
  waterTargetMl: number;
  stepTargetOverride: number | null;
  darkMode: boolean;
  themeMode: ThemeMode;
  dailyRecapEnabled: boolean;
  weeklyRecapEnabled: boolean;
  recapAutoAdvance: boolean;
  recapDurationSec: number;
  recapMotivationalEnabled: boolean;
  timerSoundEnabled: boolean;
  timerVibrationEnabled: boolean;
  activityMultiplier: number;
  aiScanNoticeAccepted?: boolean;
  saveScanThumbnailWithEntry?: boolean;
}

export type MealScanComponentRole = 'main' | 'side' | 'cooking_fat' | 'condiment' | 'drink';
export type MealScanConfidence = 'high' | 'medium' | 'low';

export interface MealScanMatchedFood {
  id: string;
  name: string;
  source: 'whole_food_db' | 'open_food_facts' | 'saved_meal' | 'manual';
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fibrePer100g?: number;
  sugarPer100g?: number;
  saturatedFatPer100g?: number;
  saltPer100g?: number;
}

export interface MealScanComponent {
  id: string;
  name: string;
  role: MealScanComponentRole;
  grams: number;
  searchTerm: string;
  notes?: string;
  matchedFood: MealScanMatchedFood | null;
  autoMatched: boolean;
}

export interface MealBreakdown {
  dishName: string;
  confidence: MealScanConfidence;
  questions: string[];
  components: MealScanComponent[];
  isAiScan: boolean;
}

export interface FoodLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mealType: MealType;
  name: string;
  brand?: string;
  grams: number;
  servingLabel?: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  /** Dietary fibre in grams. Missing on entries logged before fibre tracking. */
  fibreG?: number;
  sugarG?: number;
  saturatedFatG?: number;
  saltG?: number;
  source: 'open_food_facts' | 'whole_food_db' | 'manual' | 'saved_meal';
  isEstimated: boolean;
  barcode?: string;
  photoDataUrl?: string;
  isScanThumbnail?: boolean;
  mealBreakdown?: MealBreakdown;
  createdAt: string;
}

export interface SavedMealTemplate {
  id: string;
  name: string;
  defaultMealType: MealType;
  grams: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG?: number;
  sugarG?: number;
  saturatedFatG?: number;
  saltG?: number;
  isFavourite: boolean;
  notes?: string;
  mealBreakdown?: MealBreakdown;
}

export interface WaterLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  amountMl: number;
}

export interface ExerciseAlternative {
  id: string;
  name: string;
  equipment: string;
  poseKey: ExercisePoseKey;
  primaryMuscles?: MuscleGroup[];
  secondaryMuscles?: MuscleGroup[];
  instructions: string[];
  breathing: string;
  commonMistakes: string[];
  safetyTips: string[];
}

export type ExerciseCategory = 'compound' | 'isolation' | 'core' | 'cardio';

export interface ExerciseDefinition {
  id: string;
  name: string;
  category: ExerciseCategory;
  equipment: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  sets: number;
  repMin: number;
  repMax: number;
  repUnit: 'reps' | 'sec' | 'min';
  repNote?: string;
  recommendedWeightKg: number;
  incrementKg: number;
  restSeconds: number;
  poseKey: ExercisePoseKey;
  instructions: string[];
  breathing: string;
  commonMistakes: string[];
  safetyTips: string[];
  alternatives: ExerciseAlternative[];
}

export interface CustomWorkoutExerciseConfig {
  exerciseId: string;
  sets: number;
  repMin: number;
  repMax: number;
  restSeconds: number;
}

export interface CustomWorkoutPlan {
  id: string;
  title: string;
  focus: string;
  createdAt: string;
  updatedAt: string;
  exercises: CustomWorkoutExerciseConfig[];
}

export interface WorkoutDayPlan {
  day: DayOfWeek;
  title: string;
  focus: string;
  isRestDay: boolean;
  estimatedMinutes: number;
  exercises: ExerciseDefinition[];
}

export interface LoggedSet {
  setNumber: number;
  targetReps: number;
  reps: number;
  weightKg: number;
  rir?: number; // Reps In Reserve (0–5)
  completed: boolean;
  completedAt?: string;
}

export interface SessionExerciseLog {
  exerciseId: string;
  exerciseName: string;
  category: ExerciseDefinition['category'];
  restSeconds: number;
  repUnit: ExerciseDefinition['repUnit'];
  sets: LoggedSet[];
  skipped: boolean;
  replacedWithId?: string;
}

export interface WorkoutSession {
  id: string;
  date: string; // YYYY-MM-DD
  day: DayOfWeek;
  workoutTitle: string;
  customPlanId?: string;
  weekNumber?: number;
  phaseLabel?: string;
  isDeload?: boolean;
  startedAt: string;
  finishedAt?: string;
  elapsedSeconds: number;
  status: 'in_progress' | 'completed' | 'cancelled';
  exercises: SessionExerciseLog[];
}

export interface ActiveWorkoutDraft {
  session: WorkoutSession;
  currentExerciseIdx: number;
  currentSetIdx: number;
  isPaused: boolean;
  restRemainingSec: number;
  restTotalSec: number;
  isResting: boolean;
  lastTickAt: number;
  /** Warm-up step ids the user has ticked off for this session. */
  warmupChecked?: string[];
}

export interface ActivityLogEntry {
  date: string; // YYYY-MM-DD
  steps: number;
  walkingMinutes: number;
  walkingDistanceKm: number;
  cyclingMinutes: number;
  cardioCompleted: boolean;
  notes?: string;
}

export interface WeightLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  note?: string;
}

export interface MeasurementLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  waistCm: number;
  hipsCm: number;
  thighsCm: number;
  upperArmsCm: number;
  chestCm: number;
}

export interface ProgressPhotoEntry {
  id: string;
  date: string; // YYYY-MM-DD
  pose: 'Front' | 'Side' | 'Back';
  photoDataUrl: string;
  originalKb: number;
  compressedKb: number;
  note?: string;
}

export interface WholeFoodItem {
  id: string;
  name: string;
  category: 'Protein' | 'Carbs & Grains' | 'Fats & Nuts' | 'Produce' | 'Dairy';
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fibrePer100g?: number;
  sugarPer100g?: number;
  saturatedFatPer100g?: number;
  saltPer100g?: number;
  commonServingG: number;
  commonServingLabel: string;
}
