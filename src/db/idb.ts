import type {
  ActiveWorkoutDraft,
  ActivityLogEntry,
  ConfirmedProgressionDecision,
  CustomWorkoutPlan,
  DayOfWeek,
  FoodLogEntry,
  HistoricalTargetSnapshot,
  MeasurementLogEntry,
  MenstrualCycleLog,
  ProgressPhotoEntry,
  RecapViewState,
  RecoveryCheckInLog,
  SavedMealTemplate,
  UserProfile,
  WaterLogEntry,
  WeeklyCheckInRecord,
  WeightLogEntry,
  WorkoutSession,
} from '../types/fitness';
import { createSeedBundle } from '../data/seedData';
import {
  calculateEmaTrendWeight,
  formatDateISO,
  normalizeProfile,
} from '../utils/calculations';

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
  scheduleOverrides?: Partial<Record<DayOfWeek, DayOfWeek>>;
  weeklyCheckIns?: WeeklyCheckInRecord[];
  recoveryLogs?: RecoveryCheckInLog[];
  cycleLogs?: MenstrualCycleLog[];
  confirmedProgressions?: Record<string, ConfirmedProgressionDecision>;
  manualDeloadWeekKey?: string | null;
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

function normalizeLoadedAppData(raw: Partial<FullAppData>, todayIso: string): FullAppData {
  const weightLogs = Array.isArray(raw.weightLogs) ? raw.weightLogs : [];
  const fallbackWeight =
    raw.profile?.currentWeightKg ?? raw.profile?.startWeightKg ?? 65;
  const trendWeightKg =
    weightLogs.length > 0
      ? calculateEmaTrendWeight(weightLogs, fallbackWeight, todayIso).trendWeightKg
      : undefined;
  const profile = normalizeProfile(raw.profile, todayIso, trendWeightKg);

  return {
    profile,
    foodLogs: Array.isArray(raw.foodLogs) ? raw.foodLogs : [],
    savedMeals: Array.isArray(raw.savedMeals) ? raw.savedMeals : [],
    waterLogs: Array.isArray(raw.waterLogs) ? raw.waterLogs : [],
    workoutSessions: Array.isArray(raw.workoutSessions) ? raw.workoutSessions : [],
    customWorkouts: normalizeCustomWorkouts(raw.customWorkouts),
    activeWorkoutDraft: raw.activeWorkoutDraft ?? null,
    exerciseSwaps: raw.exerciseSwaps ?? {},
    scheduleOverrides:
      raw.scheduleOverrides && typeof raw.scheduleOverrides === 'object'
        ? raw.scheduleOverrides
        : {},
    weeklyCheckIns: Array.isArray(raw.weeklyCheckIns) ? raw.weeklyCheckIns : [],
    recoveryLogs: Array.isArray(raw.recoveryLogs) ? raw.recoveryLogs : [],
    cycleLogs: Array.isArray(raw.cycleLogs) ? raw.cycleLogs : [],
    confirmedProgressions:
      raw.confirmedProgressions && typeof raw.confirmedProgressions === 'object'
        ? raw.confirmedProgressions
        : {},
    manualDeloadWeekKey:
      typeof raw.manualDeloadWeekKey === 'string' ? raw.manualDeloadWeekKey : null,
    activityLogs: Array.isArray(raw.activityLogs) ? raw.activityLogs : [],
    weightLogs,
    measurementLogs: Array.isArray(raw.measurementLogs) ? raw.measurementLogs : [],
    progressPhotos: Array.isArray(raw.progressPhotos) ? raw.progressPhotos : [],
    targetHistory: normalizeTargetHistory(raw.targetHistory, profile),
    recapState: normalizeRecapState(raw.recapState),
  };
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
  const todayIso = formatDateISO();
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
      return normalizeLoadedAppData(raw, todayIso);
    }
  } catch {
    // Fall back to localStorage mirror or initial seed
  }

  try {
    const ls = localStorage.getItem(STATE_KEY);
    if (ls) {
      const parsed = JSON.parse(ls) as FullAppData;
      if (parsed && parsed.profile) {
        return normalizeLoadedAppData(parsed, todayIso);
      }
    }
  } catch {
    // Ignore storage read failure
  }

  // Brand-new install: start empty. No demo weight, food, water or workout history;
  // the person enters their own details in the first-run setup screen.
  const seed = createSeedBundle(todayIso);
  const blankProfile = {
    ...seed.profile,
    needsSetup: true,
    name: '',
    dietingWeeksCompleted: 0,
    startDate: todayIso,
  };
  const initial: FullAppData = {
    profile: blankProfile,
    foodLogs: [],
    savedMeals: [],
    waterLogs: [],
    workoutSessions: [],
    customWorkouts: [],
    activeWorkoutDraft: null,
    exerciseSwaps: {},
    scheduleOverrides: {},
    weeklyCheckIns: [],
    recoveryLogs: [],
    cycleLogs: [],
    confirmedProgressions: {},
    manualDeloadWeekKey: null,
    activityLogs: [],
    weightLogs: [],
    measurementLogs: [],
    progressPhotos: [],
    targetHistory: [buildSnapshotFromProfile(blankProfile, todayIso)],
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
    lastCheckInDate: null,
    lastAdaptiveTdeeKcal: null,
    lastAdaptiveTdeeUpdatedDate: null,
    activeMaintenanceWeekStart: null,
    dietingWeeksCompleted: 0,
    dismissedCheckInWeekKey: null,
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
    scheduleOverrides: {},
    weeklyCheckIns: [],
    recoveryLogs: [],
    cycleLogs: [],
    confirmedProgressions: {},
    manualDeloadWeekKey: null,
    activityLogs: [
      {
        date: today,
        steps: 0,
        walkingMinutes: 0,
        walkingDistanceKm: 0,
        cyclingMinutes: 0,
        cardioCompleted: false,
      },
    ],
    weightLogs: [
      { id: `wt-${today}`, date: today, weightKg: startWt, note: 'Day 1 starting weigh-in' },
    ],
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

export function sanitizeBackupForExport(data: FullAppData): FullAppData {
  // Never include any AI scan photo thumbnails or API keys in exported backups.
  const sanitizedFoodLogs = data.foodLogs.map((entry) => {
    if (entry.isScanThumbnail || entry.mealBreakdown?.isAiScan) {
      const rest = { ...entry };
      delete rest.photoDataUrl;
      delete rest.isScanThumbnail;
      return rest;
    }
    return entry;
  });

  // Explicitly ensure no stray credential property ever slips onto profile or root
  const cleanProfile: UserProfile = { ...data.profile };
  delete (cleanProfile as unknown as Record<string, unknown>).geminiApiKey;

  return {
    ...data,
    profile: cleanProfile,
    foodLogs: sanitizedFoodLogs,
  };
}

export function validateBackupJson(rawText: string): FullAppData {
  const parsed = JSON.parse(rawText) as Partial<FullAppData>;
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !parsed.profile ||
    typeof parsed.profile.calorieTarget !== 'number'
  ) {
    throw new Error('Invalid backup file format. Expected a Forma JSON export.');
  }
  return normalizeLoadedAppData(parsed, formatDateISO());
}

const GEMINI_API_KEY_STORAGE_KEY = 'forma_gemini_api_key_v1';

export async function loadGeminiApiKey(): Promise<string> {
  try {
    const db = await openDatabase();
    const val = await new Promise<string | undefined>((resolve, reject) => {
      const tx = db.transaction(SINGLE_STORE, 'readonly');
      const store = tx.objectStore(SINGLE_STORE);
      const req = store.get(GEMINI_API_KEY_STORAGE_KEY);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : undefined);
      req.onerror = () => reject(req.error);
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB read aborted'));
    });
    db.close();
    if (typeof val === 'string') return val.trim();
  } catch {
    // Fall back if IndexedDB unavailable
  }

  try {
    return (localStorage.getItem(GEMINI_API_KEY_STORAGE_KEY) ?? '').trim();
  } catch {
    return '';
  }
}

export async function saveGeminiApiKey(rawKey: string): Promise<string> {
  const trimmed = rawKey.trim();
  try {
    const db = await openDatabase();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(SINGLE_STORE, 'readwrite');
        const store = tx.objectStore(SINGLE_STORE);
        if (trimmed) {
          store.put(trimmed, GEMINI_API_KEY_STORAGE_KEY);
        } else {
          store.delete(GEMINI_API_KEY_STORAGE_KEY);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
        tx.onabort = () => reject(tx.error ?? new Error('IndexedDB write aborted'));
      });
    } finally {
      db.close();
    }
  } catch {
    try {
      if (trimmed) {
        localStorage.setItem(GEMINI_API_KEY_STORAGE_KEY, trimmed);
      } else {
        localStorage.removeItem(GEMINI_API_KEY_STORAGE_KEY);
      }
    } catch {
      // Ignore storage error
    }
  }
  return trimmed;
}

export async function clearGeminiApiKey(): Promise<void> {
  await saveGeminiApiKey('');
}
