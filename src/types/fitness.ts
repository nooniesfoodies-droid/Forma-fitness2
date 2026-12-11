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

export interface UserProfile {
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
  weightChangeRateKgPerWeek: number;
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
  source: 'open_food_facts' | 'whole_food_db' | 'manual' | 'saved_meal';
  isEstimated: boolean;
  barcode?: string;
  photoDataUrl?: string;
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
  isFavourite: boolean;
  notes?: string;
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
  commonServingG: number;
  commonServingLabel: string;
}
