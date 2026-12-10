import type {
  ActiveWorkoutDraft,
  ActivityLogEntry,
  FoodLogEntry,
  MeasurementLogEntry,
  ProgressPhotoEntry,
  SavedMealTemplate,
  UserProfile,
  WaterLogEntry,
  WeightLogEntry,
  WorkoutSession,
} from '../types/fitness';
import { createSeedBundle } from '../data/seedData';
import { formatDateISO } from '../utils/calculations';

const DB_NAME = 'forma_fitness_pwa_db';
const DB_VERSION = 1;

export interface FullAppData {
  profile: UserProfile;
  foodLogs: FoodLogEntry[];
  savedMeals: SavedMealTemplate[];
  waterLogs: WaterLogEntry[];
  workoutSessions: WorkoutSession[];
  activeWorkoutDraft: ActiveWorkoutDraft | null;
  exerciseSwaps: Record<string, string>;
  activityLogs: ActivityLogEntry[];
  weightLogs: WeightLogEntry[];
  measurementLogs: MeasurementLogEntry[];
  progressPhotos: ProgressPhotoEntry[];
}

const SINGLE_STORE = 'kv';
const STATE_KEY = 'forma_state_v1';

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
      return raw;
    }
  } catch {
    // Fall back to localStorage mirror or initial seed
  }

  try {
    const ls = localStorage.getItem(STATE_KEY);
    if (ls) {
      const parsed = JSON.parse(ls) as FullAppData;
      if (parsed && parsed.profile) return parsed;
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
    activeWorkoutDraft: null,
    exerciseSwaps: {},
    activityLogs: seed.activityLogs,
    weightLogs: seed.weightLogs,
    measurementLogs: seed.measurementLogs,
    progressPhotos: [],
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
  return {
    profile: {
      ...(existingProfile ?? seed.profile),
      startDate: today,
      startWeightKg: existingProfile?.startWeightKg ?? 65.0,
    },
    foodLogs: [],
    savedMeals: seed.savedMeals,
    waterLogs: [],
    workoutSessions: [],
    activeWorkoutDraft: null,
    exerciseSwaps: {},
    activityLogs: [{ date: today, steps: 0, walkingMinutes: 0, walkingDistanceKm: 0, cyclingMinutes: 0, cardioCompleted: false }],
    weightLogs: [{ id: `wt-${today}`, date: today, weightKg: existingProfile?.startWeightKg ?? 65.0, note: 'Day 1 starting weigh-in' }],
    measurementLogs: [],
    progressPhotos: [],
  };
}

export function validateBackupJson(rawText: string): FullAppData {
  const parsed = JSON.parse(rawText) as Partial<FullAppData>;
  if (!parsed || typeof parsed !== 'object' || !parsed.profile || typeof parsed.profile.calorieTarget !== 'number') {
    throw new Error('Invalid backup file format. Expected a Forma JSON export.');
  }
  return {
    profile: parsed.profile,
    foodLogs: Array.isArray(parsed.foodLogs) ? parsed.foodLogs : [],
    savedMeals: Array.isArray(parsed.savedMeals) ? parsed.savedMeals : [],
    waterLogs: Array.isArray(parsed.waterLogs) ? parsed.waterLogs : [],
    workoutSessions: Array.isArray(parsed.workoutSessions) ? parsed.workoutSessions : [],
    activeWorkoutDraft: parsed.activeWorkoutDraft ?? null,
    exerciseSwaps: parsed.exerciseSwaps ?? {},
    activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
    weightLogs: Array.isArray(parsed.weightLogs) ? parsed.weightLogs : [],
    measurementLogs: Array.isArray(parsed.measurementLogs) ? parsed.measurementLogs : [],
    progressPhotos: Array.isArray(parsed.progressPhotos) ? parsed.progressPhotos : [],
  };
}
