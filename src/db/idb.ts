import type {
  ActiveWorkoutDraft,
  ActivityLogEntry,
  CustomWorkoutPlan,
  FoodLogEntry,
  HistoricalTargetSnapshot,
  MeasurementLogEntry,
  ProgressPhotoEntry,
  RecapViewState,
  SavedMealTemplate,
  UserProfile,
  WaterLogEntry,
  WeightLogEntry,
  WorkoutSession,
} from '../types/fitness';
import { createSeedBundle } from '../data/seedData';
import { formatDateISO, normalizeProfile } from '../utils/calculations';

const DB_NAME = 'forma_fitness_pwa_db';
const DB_VERSION = 1;

export interface FullAppData {
  profile: UserProfile;
  foodLogs: FoodLogEntry[];
  savedMeals: SavedMealTemplate[];
  waterLogs: WaterLogEntry[];
  workoutSessions: WorkoutSession[];
  customWorkouts: CustomWorkoutPlan[];
  activeWorkoutDraft: ActiveWorkoutDraft | null;
  exerciseSwaps: Record<string, string>;
  activityLogs: ActivityLogEntry[];
  weightLogs: WeightLogEntry[];
  measurementLogs: MeasurementLogEntry[];
  progressPhotos: ProgressPhotoEntry[];
  targetHistory: HistoricalTargetSnapshot[];
  recapState: RecapViewState;
}

const SINGLE_STORE = 'kv';
const STATE_KEY = 'forma_state_v1';

export function buildSnapshotFromProfile(
  profile: UserProfile,
  effectiveDate: string,
): HistoricalTargetSnapshot {
  return {
    effectiveDate,
    calorieTarget: profile.calorieTarget,
    proteinTargetG: profile.proteinTargetG,
    carbsTargetG: profile.carbsTargetG,
    fatTargetG: profile.fatTargetG,
    fibreTargetG: profile.fibreTargetG,
    waterTargetMl: profile.waterTargetMl,
  };
}

function normalizeTargetHistory(
  rawHistory: unknown,
  profile: UserProfile,
): HistoricalTargetSnapshot[] {
  const valid: HistoricalTargetSnapshot[] = Array.isArray(rawHistory)
    ? rawHistory
        .filter(
          (item): item is HistoricalTargetSnapshot =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof (item as HistoricalTargetSnapshot).effectiveDate === 'string' &&
            typeof (item as HistoricalTargetSnapshot).calorieTarget === 'number',
        )
        .map((item) => ({
          effectiveDate: item.effectiveDate,
          calorieTarget: Math.round(item.calorieTarget),
          proteinTargetG: Math.round(item.proteinTargetG || profile.proteinTargetG),
          carbsTargetG: Math.round(item.carbsTargetG || profile.carbsTargetG),
          fatTargetG: Math.round(item.fatTargetG || profile.fatTargetG),
          fibreTargetG: Math.round(item.fibreTargetG || profile.fibreTargetG),
          waterTargetMl: Math.round(item.waterTargetMl || profile.waterTargetMl),
        }))
        .sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate))
    : [];

  if (valid.length === 0) {
    return [buildSnapshotFromProfile(profile, profile.startDate)];
  }
  return valid;
}

function normalizeRecapState(rawState: unknown): RecapViewState {
  const obj = rawState && typeof rawState === 'object' ? (rawState as Partial<RecapViewState>) : {};
  return {
    lastDailyRecapDate: typeof obj.lastDailyRecapDate === 'string' ? obj.lastDailyRecapDate : null,
    lastDailyShownOnDate: typeof obj.lastDailyShownOnDate === 'string' ? obj.lastDailyShownOnDate : null,
    lastWeeklyShownWeekStart:
      typeof obj.lastWeeklyShownWeekStart === 'string' ? obj.lastWeeklyShownWeekStart : null,
  };
}

function normalizeCustomWorkouts(raw: unknown): CustomWorkoutPlan[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is CustomWorkoutPlan =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as CustomWorkoutPlan).id === 'string' &&
        typeof (item as CustomWorkoutPlan).title === 'string' &&
        Array.isArray((item as CustomWorkoutPlan).exercises),
    )
    .map((item) => ({
      id: item.id,
      title: item.title.trim() || 'Custom Workout',
      focus: typeof item.focus === 'string' ? item.focus : 'Custom Training Session',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
      exercises: item.exercises
        .filter((ex) => ex && typeof ex.exerciseId === 'string')
        .map((ex) => ({
          exerciseId: ex.exerciseId,
          sets: Math.max(1, Math.min(10, Math.round(ex.sets || 3))),
          repMin: Math.max(1, Math.round(ex.repMin || 8)),
          repMax: Math.max(1, Math.round(ex.repMax || 12)),
          restSeconds: Math.max(15, Math.min(300, Math.round(ex.restSeconds || 60))),
        })),
    }));
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SINGLE_STORE)) {
        db.createObjectStore(SINGLE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB failed to open'));
  });
}

let writeQueue: Promise<void> = Promise.resolve();

export async function loadAppDataFromIDB(): Promise<FullAppData> {
  try {
    const db = await openDatabase();
    const raw = await new Promise<FullAppData | undefined>((resolve, reject) => {
      const tx = db.transaction(SINGLE_STORE, 'readonly');
      const store = tx.objectStore(SINGLE_STORE);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as FullAppData | undefined);
      req.onerror = () => reject(req.error);
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB read aborted'));
    });
    db.close();
    if (raw && raw.profile) {
      const latestWt =
        Array.isArray(raw.weightLogs) && raw.weightLogs.length > 0
          ? [...raw.weightLogs].sort((a, b) => b.date.localeCompare(a.date))[0].weightKg
          : undefined;
      const profile = normalizeProfile(raw.profile, formatDateISO(), latestWt);
      return {
        ...raw,
        profile,
        customWorkouts: normalizeCustomWorkouts(raw.customWorkouts),
        targetHistory: normalizeTargetHistory(raw.targetHistory, profile),
        recapState: normalizeRecapState(raw.recapState),
      };
    }
  } catch {
    // Fall back to localStorage mirror or initial seed
  }

  try {
    const ls = localStorage.getItem(STATE_KEY);
    if (ls) {
      const parsed = JSON.parse(ls) as FullAppData;
      if (parsed && parsed.profile) {
        const latestWt =
          Array.isArray(parsed.weightLogs) && parsed.weightLogs.length > 0
            ? [...parsed.weightLogs].sort((a, b) => b.date.localeCompare(a.date))[0].weightKg
            : undefined;
        const profile = normalizeProfile(parsed.profile, formatDateISO(), latestWt);
        return {
          ...parsed,
          profile,
          customWorkouts: normalizeCustomWorkouts(parsed.customWorkouts),
          targetHistory: normalizeTargetHistory(parsed.targetHistory, profile),
          recapState: normalizeRecapState(parsed.recapState),
        };
      }
    }
  } catch {
    // Ignore storage read failure
  }

  const seed = createSeedBundle(formatDateISO());
  const initial: FullAppData = {
    profile: seed.profile,
    foodLogs: seed.foodLogs,
    savedMeals: seed.savedMeals,
    waterLogs: seed.waterLogs,
    workoutSessions: seed.workoutSessions,
    customWorkouts: [],
    activeWorkoutDraft: null,
    exerciseSwaps: {},
    activityLogs: seed.activityLogs,
    weightLogs: seed.weightLogs,
    measurementLogs: seed.measurementLogs,
    progressPhotos: [],
    targetHistory: [buildSnapshotFromProfile(seed.profile, seed.profile.startDate)],
    recapState: {
      lastDailyRecapDate: null,
      lastDailyShownOnDate: null,
      lastWeeklyShownWeekStart: null,
    },
  };
  await saveAppDataToIDB(initial);
  return initial;
}

export function saveAppDataToIDB(data: FullAppData): Promise<void> {
  const run = async () => {
    try {
      const db = await openDatabase();
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(SINGLE_STORE, 'readwrite');
          const store = tx.objectStore(SINGLE_STORE);
          store.put(data, STATE_KEY);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
          tx.onabort = () => reject(tx.error ?? new Error('IndexedDB write aborted'));
        });
      } finally {
        db.close();
      }
    } catch {
      // Fallback mirror in localStorage for environments restricting IDB
      try {
        localStorage.setItem(STATE_KEY, JSON.stringify(data));
      } catch {
        // Ignore quota exceeded on fallback
      }
    }
  };

  writeQueue = writeQueue.then(run, run);
  return writeQueue;
}

export function createFreshDayOneData(existingProfile?: UserProfile): FullAppData {
  const today = formatDateISO();
  const seed = createSeedBundle(today);
  const startWt = existingProfile?.startWeightKg ?? seed.profile.startWeightKg;
  const normalizedBase = normalizeProfile(existingProfile ?? seed.profile, today, startWt);
  const profile: UserProfile = {
    ...normalizedBase,
    startDate: today,
    startWeightKg: startWt,
    currentWeightKg: startWt,
  };
  return {
    profile,
    foodLogs: [],
    savedMeals: seed.savedMeals,
    waterLogs: [],
    workoutSessions: [],
    customWorkouts: [],
    activeWorkoutDraft: null,
    exerciseSwaps: {},
    activityLogs: [{ date: today, steps: 0, walkingMinutes: 0, walkingDistanceKm: 0, cyclingMinutes: 0, cardioCompleted: false }],
    weightLogs: [{ id: `wt-${today}`, date: today, weightKg: startWt, note: 'Day 1 starting weigh-in' }],
    measurementLogs: [],
    progressPhotos: [],
    targetHistory: [buildSnapshotFromProfile(profile, today)],
    recapState: {
      lastDailyRecapDate: null,
      lastDailyShownOnDate: null,
      lastWeeklyShownWeekStart: null,
    },
  };
}

export function validateBackupJson(rawText: string): FullAppData {
  const parsed = JSON.parse(rawText) as Partial<FullAppData>;
  if (!parsed || typeof parsed !== 'object' || !parsed.profile || typeof parsed.profile.calorieTarget !== 'number') {
    throw new Error('Invalid backup file format. Expected a Forma JSON export.');
  }
  const weightLogs = Array.isArray(parsed.weightLogs) ? parsed.weightLogs : [];
  const latestWt =
    weightLogs.length > 0
      ? [...weightLogs].sort((a, b) => b.date.localeCompare(a.date))[0].weightKg
      : undefined;
  const profile = normalizeProfile(parsed.profile, formatDateISO(), latestWt);
  return {
    profile,
    foodLogs: Array.isArray(parsed.foodLogs) ? parsed.foodLogs : [],
    savedMeals: Array.isArray(parsed.savedMeals) ? parsed.savedMeals : [],
    waterLogs: Array.isArray(parsed.waterLogs) ? parsed.waterLogs : [],
    workoutSessions: Array.isArray(parsed.workoutSessions) ? parsed.workoutSessions : [],
    customWorkouts: normalizeCustomWorkouts(parsed.customWorkouts),
    activeWorkoutDraft: parsed.activeWorkoutDraft ?? null,
    exerciseSwaps: parsed.exerciseSwaps ?? {},
    activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
    weightLogs,
    measurementLogs: Array.isArray(parsed.measurementLogs) ? parsed.measurementLogs : [],
    progressPhotos: Array.isArray(parsed.progressPhotos) ? parsed.progressPhotos : [],
    targetHistory: normalizeTargetHistory(parsed.targetHistory, profile),
    recapState: normalizeRecapState(parsed.recapState),
  };
}
