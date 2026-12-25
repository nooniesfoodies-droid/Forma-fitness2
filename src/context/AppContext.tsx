import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  buildSnapshotFromProfile,
  clearGeminiApiKey,
  createFreshDayOneData,
  loadAppDataFromIDB,
  loadGeminiApiKey,
  saveAppDataToIDB,
  saveGeminiApiKey,
  type FullAppData,
} from '../db/idb';
import type {
  ActiveWorkoutDraft,
  ActivityLogEntry,
  CustomWorkoutPlan,
  DayOfWeek,
  FoodLogEntry,
  MealType,
  MeasurementLogEntry,
  MenstrualCycleLog,
  NavSection,
  ProgressPhotoEntry,
  RecoveryCheckInLog,
  SavedMealTemplate,
  SessionExerciseLog,
  UserProfile,
  WaterLogEntry,
  WeightLogEntry,
  WorkoutDayPlan,
  WorkoutSession,
} from '../types/fitness';
import {
  addDaysISO,
  calculateComprehensivePlan,
  calculateEmaTrendWeight,
  calculateMacroTargets,
  evaluateWeeklyCheckIn,
  formatDateISO,
  getDayOfWeekFromISO,
  getMondayOfWeekISO,
  type ComprehensivePlanResult,
  type WeeklyCheckInEvaluation,
  type WeightTrendResult,
} from '../utils/calculations';
import { resolveScheduledPlanForDay } from '../data/workoutProgram';
import { findCatalogExerciseById } from '../utils/exerciseLibrary';
import {
  applyPhaseToWorkoutPlan,
  getEffectiveWeightForExercise,
  getProgrammePhaseInfo,
  type ProgrammePhaseInfo,
} from '../utils/programmeEngine';

export type ActiveRecapRequest =
  | { kind: 'daily'; dateIso: string }
  | { kind: 'weekly'; weekStartIso: string; weekEndIso: string }
  | null;

interface AppContextValue {
  isReady: boolean;
  data: FullAppData;
  selectedDate: string;
  setSelectedDate: (dateIso: string) => void;
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  isWorkoutActiveScreen: boolean;
  setIsWorkoutActiveScreen: (open: boolean) => void;
  todayIso: string;
  resolvedDarkMode: boolean;

  // Recap viewer controls
  activeRecap: ActiveRecapRequest;
  openDailyRecap: (dateIso?: string) => void;
  openWeeklyRecap: (weekStartIso?: string) => void;
  closeRecap: () => void;

  // Exercise Form Detail Modal controls
  inspectedExerciseId: string | null;
  openExerciseDetail: (exerciseId: string) => void;
  closeExerciseDetail: () => void;

  // Derived evidence-based intelligence
  trendWeightInfo: WeightTrendResult;
  comprehensivePlan: ComprehensivePlanResult;
  weeklyCheckIn: WeeklyCheckInEvaluation;
  phaseInfo: ProgrammePhaseInfo;
  getResolvedWorkoutPlanForDay: (day: DayOfWeek) => WorkoutDayPlan;

  // Actions
  updateProfile: (patch: Partial<UserProfile>) => void;
  acceptWeeklyCheckIn: () => void;
  dismissWeeklyCheckIn: () => void;
  activateMaintenanceWeek: () => void;
  endMaintenanceWeek: () => void;
  setDayScheduleOverride: (calendarDay: DayOfWeek, templateDay: DayOfWeek) => void;
  resetScheduleOverrides: () => void;
  toggleManualDeload: () => void;
  logRecoveryCheckIn: (entry: RecoveryCheckInLog) => void;
  logCycleDay: (entry: MenstrualCycleLog) => void;
  confirmExerciseProgression: (exerciseId: string, approvedWeightKg: number) => void;

  addFoodEntry: (entry: Omit<FoodLogEntry, 'id' | 'createdAt'>) => void;
  updateFoodEntry: (id: string, patch: Partial<FoodLogEntry>) => void;
  deleteFoodEntry: (id: string) => void;
  duplicateFoodEntry: (entry: FoodLogEntry, targetMealType?: MealType, targetDate?: string) => void;
  saveMealTemplate: (tpl: Omit<SavedMealTemplate, 'id'>) => void;
  toggleFavouriteMeal: (id: string) => void;
  deleteSavedMeal: (id: string) => void;

  addWaterEntry: (amountMl: number, dateIso?: string) => void;
  updateWaterEntry: (id: string, amountMl: number) => void;
  deleteWaterEntry: (id: string) => void;

  startWorkout: (day: DayOfWeek) => void;
  startCustomWorkout: (planId: string) => void;
  createCustomWorkout: (plan: Omit<CustomWorkoutPlan, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateCustomWorkout: (id: string, patch: Partial<Omit<CustomWorkoutPlan, 'id' | 'createdAt'>>) => void;
  deleteCustomWorkout: (id: string) => void;
  updateActiveDraft: (updater: (prev: ActiveWorkoutDraft) => ActiveWorkoutDraft, immediate?: boolean) => void;
  finishActiveWorkout: () => void;
  cancelActiveWorkout: () => void;
  swapExerciseInProgram: (originalId: string, replacementId: string) => void;
  getLastExercisePerformance: (exerciseId: string) => SessionExerciseLog | null;

  upsertActivityLog: (dateIso: string, patch: Partial<ActivityLogEntry>) => void;

  upsertWeightLog: (dateIso: string, weightKg: number, note?: string) => void;
  deleteWeightLog: (id: string) => void;

  addMeasurementLog: (entry: Omit<MeasurementLogEntry, 'id'>) => void;
  deleteMeasurementLog: (id: string) => void;

  addProgressPhoto: (entry: Omit<ProgressPhotoEntry, 'id'>) => void;
  deleteProgressPhoto: (id: string) => void;

  importFullBackup: (backup: FullAppData) => void;
  resetToFreshDayOne: () => void;

  geminiApiKey: string;
  updateGeminiApiKey: (nextKey: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const ACTIVE_SCREEN_SS_KEY = 'forma_workout_active_screen';

function findNextTargetPosition(
  exercises: SessionExerciseLog[],
  fromExIdx: number,
  fromSetIdx: number,
): { nextExIdx: number; nextSetIdx: number } {
  const curEx = exercises[fromExIdx];
  if (curEx && !curEx.skipped) {
    for (let s = fromSetIdx + 1; s < curEx.sets.length; s++) {
      if (!curEx.sets[s].completed) return { nextExIdx: fromExIdx, nextSetIdx: s };
    }
  }
  for (let i = fromExIdx + 1; i < exercises.length; i++) {
    if (exercises[i].skipped) continue;
    const firstUndone = exercises[i].sets.findIndex((s) => !s.completed);
    if (firstUndone !== -1) return { nextExIdx: i, nextSetIdx: firstUndone };
  }
  for (let i = 0; i < fromExIdx; i++) {
    if (exercises[i].skipped) continue;
    const firstUndone = exercises[i].sets.findIndex((s) => !s.completed);
    if (firstUndone !== -1) return { nextExIdx: i, nextSetIdx: firstUndone };
  }
  return { nextExIdx: fromExIdx, nextSetIdx: fromSetIdx };
}

function reconcileActiveDraftElapsed(draft: ActiveWorkoutDraft): ActiveWorkoutDraft {
  if (draft.isPaused || !draft.lastTickAt) return draft;
  const rawDelta = Math.floor((Date.now() - draft.lastTickAt) / 1000);
  const delta = Math.max(0, Math.min(1800, rawDelta));
  if (delta <= 0) return draft;

  let restRemainingSec = draft.restRemainingSec;
  let isResting = draft.isResting;
  let currentExerciseIdx = draft.currentExerciseIdx;
  let currentSetIdx = draft.currentSetIdx;

  if (isResting) {
    if (restRemainingSec > delta) {
      restRemainingSec -= delta;
    } else {
      restRemainingSec = 0;
      isResting = false;
      const nextPos = findNextTargetPosition(
        draft.session.exercises,
        draft.currentExerciseIdx,
        draft.currentSetIdx,
      );
      currentExerciseIdx = nextPos.nextExIdx;
      currentSetIdx = nextPos.nextSetIdx;
    }
  }

  return {
    ...draft,
    session: {
      ...draft.session,
      elapsedSeconds: draft.session.elapsedSeconds + delta,
    },
    restRemainingSec,
    isResting,
    currentExerciseIdx,
    currentSetIdx,
    lastTickAt: Date.now(),
  };
}

/**
 * An unfinished workout lives in a single "draft" slot. Starting another workout used to overwrite it
 * silently, which lost any sets already logged. This moves a draft that has at least one completed set
 * into the history (as a finished, partly-done session) before the slot is reused.
 */
export function archiveDraftIntoHistory(prev: FullAppData): FullAppData['workoutSessions'] {
  const draft = prev.activeWorkoutDraft;
  if (!draft) return prev.workoutSessions;
  const hasLoggedSets = draft.session.exercises.some(
    (e) => !e.skipped && e.sets.some((st) => st.completed),
  );
  if (!hasLoggedSets) return prev.workoutSessions;
  if (prev.workoutSessions.some((w) => w.id === draft.session.id)) return prev.workoutSessions;
  const saved: WorkoutSession = {
    ...draft.session,
    status: 'completed',
    finishedAt: new Date().toISOString(),
  };
  return [saved, ...prev.workoutSessions];
}

import { getPreviousCompletedWeekRange, isMondayISO } from '../utils/recapEngine';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [todayIso] = useState(() => formatDateISO());
  const [selectedDate, setSelectedDate] = useState<string>(() => formatDateISO());
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [isWorkoutActiveScreen, setIsWorkoutActiveScreenState] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [data, setData] = useState<FullAppData | null>(null);
  const [activeRecap, setActiveRecap] = useState<ActiveRecapRequest>(null);
  const [inspectedExerciseId, setInspectedExerciseId] = useState<string | null>(null);
  const [geminiApiKey, setGeminiApiKeyState] = useState<string>('');
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const persistTimerRef = useRef<number | null>(null);
  const latestDataRef = useRef<FullAppData | null>(null);
  const autoRecapCheckedRef = useRef(false);

  const setIsWorkoutActiveScreen = useCallback((open: boolean) => {
    setIsWorkoutActiveScreenState(open);
    try {
      if (open) {
        sessionStorage.setItem(ACTIVE_SCREEN_SS_KEY, '1');
      } else {
        sessionStorage.removeItem(ACTIVE_SCREEN_SS_KEY);
      }
    } catch {
      // Ignore sessionStorage unavailable
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([loadAppDataFromIDB(), loadGeminiApiKey()]).then(([loaded, storedKey]) => {
      if (!active) return;
      const hydrated: FullAppData = loaded.activeWorkoutDraft
        ? { ...loaded, activeWorkoutDraft: reconcileActiveDraftElapsed(loaded.activeWorkoutDraft) }
        : loaded;
      latestDataRef.current = hydrated;
      setData(hydrated);
      setGeminiApiKeyState(storedKey);
      try {
        if (hydrated.activeWorkoutDraft && sessionStorage.getItem(ACTIVE_SCREEN_SS_KEY) === '1') {
          setActiveSection('workout');
          setIsWorkoutActiveScreenState(true);
        } else if (!hydrated.activeWorkoutDraft) {
          sessionStorage.removeItem(ACTIVE_SCREEN_SS_KEY);
        }
      } catch {
        // Ignore sessionStorage errors
      }
      setIsReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const resolvedDarkMode = data
    ? data.profile.themeMode === 'dark' ||
      (data.profile.themeMode === 'system' && systemPrefersDark)
    : false;

  useEffect(() => {
    if (!data) return;
    document.documentElement.classList.toggle('dark', resolvedDarkMode);
  }, [data, resolvedDarkMode]);

  useEffect(() => {
    const flushPending = () => {
      if (persistTimerRef.current) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
      if (latestDataRef.current) {
        void saveAppDataToIDB(latestDataRef.current);
      }
    };
    window.addEventListener('pagehide', flushPending);
    window.addEventListener('beforeunload', flushPending);
    return () => {
      window.removeEventListener('pagehide', flushPending);
      window.removeEventListener('beforeunload', flushPending);
    };
  }, []);

  const mutateData = useCallback((updater: (prev: FullAppData) => FullAppData, immediate = false) => {
    setData((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      latestDataRef.current = next;
      if (persistTimerRef.current) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
      if (immediate) {
        void saveAppDataToIDB(next);
      } else {
        persistTimerRef.current = window.setTimeout(() => {
          persistTimerRef.current = null;
          void saveAppDataToIDB(next);
        }, 120);
      }
      return next;
    });
  }, []);

  // Auto-open Weekly Recap on Monday mornings OR Daily Morning Recap once per calendar day
  useEffect(() => {
    if (!isReady || !data || autoRecapCheckedRef.current) return;
    autoRecapCheckedRef.current = true;

    const searchParams =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    if (searchParams?.get('autostart') === '1') return;
    if (data.activeWorkoutDraft && isWorkoutActiveScreen) return;

    const { profile, recapState } = data;
    const prevWeek = getPreviousCompletedWeekRange(todayIso);
    const yesterdayIso = addDaysISO(todayIso, -1);

    if (
      isMondayISO(todayIso) &&
      profile.weeklyRecapEnabled &&
      recapState.lastWeeklyShownWeekStart !== prevWeek.startIso
    ) {
      setActiveRecap({
        kind: 'weekly',
        weekStartIso: prevWeek.startIso,
        weekEndIso: prevWeek.endIso,
      });
      mutateData(
        (prev) => ({
          ...prev,
          recapState: {
            ...prev.recapState,
            lastWeeklyShownWeekStart: prevWeek.startIso,
            lastDailyShownOnDate: todayIso,
            lastDailyRecapDate: yesterdayIso,
          },
        }),
        true,
      );
      return;
    }

    if (profile.dailyRecapEnabled && recapState.lastDailyShownOnDate !== todayIso) {
      setActiveRecap({ kind: 'daily', dateIso: yesterdayIso });
      mutateData(
        (prev) => ({
          ...prev,
          recapState: {
            ...prev.recapState,
            lastDailyShownOnDate: todayIso,
            lastDailyRecapDate: yesterdayIso,
          },
        }),
        true,
      );
    }
  }, [isReady, data, todayIso, isWorkoutActiveScreen, mutateData]);

  const openDailyRecap = useCallback(
    (dateIso?: string) => {
      const targetIso = dateIso ?? addDaysISO(todayIso, -1);
      setActiveRecap({ kind: 'daily', dateIso: targetIso });
    },
    [todayIso],
  );

  const openWeeklyRecap = useCallback(
    (weekStartIso?: string) => {
      const range = weekStartIso
        ? {
            startIso: weekStartIso,
            endIso: addDaysISO(weekStartIso, 6),
          }
        : getPreviousCompletedWeekRange(todayIso);
      setActiveRecap({
        kind: 'weekly',
        weekStartIso: range.startIso,
        weekEndIso: range.endIso,
      });
    },
    [todayIso],
  );

  const closeRecap = useCallback(() => {
    setActiveRecap(null);
  }, []);

  const openExerciseDetail = useCallback((exerciseId: string) => {
    setInspectedExerciseId(exerciseId);
  }, []);

  const closeExerciseDetail = useCallback(() => {
    setInspectedExerciseId(null);
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      mutateData((prev) => {
        const nextThemeMode =
          patch.themeMode !== undefined
            ? patch.themeMode
            : patch.darkMode !== undefined
            ? patch.darkMode
              ? 'dark'
              : 'light'
            : prev.profile.themeMode;

        const nextDarkBool =
          nextThemeMode === 'dark'
            ? true
            : nextThemeMode === 'light'
            ? false
            : patch.darkMode ?? prev.profile.darkMode;

        const nextProfile: UserProfile = {
          ...prev.profile,
          ...patch,
          themeMode: nextThemeMode,
          darkMode: nextDarkBool,
        };

        const targetChanged =
          patch.calorieTarget !== undefined ||
          patch.proteinTargetG !== undefined ||
          patch.carbsTargetG !== undefined ||
          patch.fatTargetG !== undefined ||
          patch.fibreTargetG !== undefined ||
          patch.waterTargetMl !== undefined;

        let nextTargetHistory = prev.targetHistory;
        if (targetChanged) {
          const snap = buildSnapshotFromProfile(nextProfile, todayIso);
          const filtered = prev.targetHistory.filter((h) => h.effectiveDate !== todayIso);
          nextTargetHistory = [...filtered, snap].sort((a, b) =>
            a.effectiveDate.localeCompare(b.effectiveDate),
          );
        }

        return {
          ...prev,
          profile: nextProfile,
          targetHistory: nextTargetHistory,
        };
      }, true);
    },
    [mutateData, todayIso],
  );

  const addFoodEntry = useCallback(
    (entry: Omit<FoodLogEntry, 'id' | 'createdAt'>) => {
      const full: FoodLogEntry = {
        ...entry,
        id: makeId('fd'),
        createdAt: new Date().toISOString(),
      };
      mutateData((prev) => ({ ...prev, foodLogs: [full, ...prev.foodLogs] }), true);
    },
    [mutateData],
  );

  const updateFoodEntry = useCallback(
    (id: string, patch: Partial<FoodLogEntry>) => {
      mutateData(
        (prev) => ({
          ...prev,
          foodLogs: prev.foodLogs.map((f) => (f.id === id ? { ...f, ...patch } : f)),
        }),
        true,
      );
    },
    [mutateData],
  );

  const deleteFoodEntry = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, foodLogs: prev.foodLogs.filter((f) => f.id !== id) }), true);
    },
    [mutateData],
  );

  const duplicateFoodEntry = useCallback(
    (entry: FoodLogEntry, targetMealType?: MealType, targetDate?: string) => {
      const copy: FoodLogEntry = {
        ...entry,
        id: makeId('fd'),
        mealType: targetMealType ?? entry.mealType,
        date: targetDate ?? selectedDate,
        createdAt: new Date().toISOString(),
      };
      mutateData((prev) => ({ ...prev, foodLogs: [copy, ...prev.foodLogs] }), true);
    },
    [mutateData, selectedDate],
  );

  const saveMealTemplate = useCallback(
    (tpl: Omit<SavedMealTemplate, 'id'>) => {
      const item: SavedMealTemplate = { ...tpl, id: makeId('sm') };
      mutateData((prev) => ({ ...prev, savedMeals: [item, ...prev.savedMeals] }), true);
    },
    [mutateData],
  );

  const toggleFavouriteMeal = useCallback(
    (id: string) => {
      mutateData(
        (prev) => ({
          ...prev,
          savedMeals: prev.savedMeals.map((m) =>
            m.id === id ? { ...m, isFavourite: !m.isFavourite } : m,
          ),
        }),
        true,
      );
    },
    [mutateData],
  );

  const deleteSavedMeal = useCallback(
    (id: string) => {
      mutateData(
        (prev) => ({ ...prev, savedMeals: prev.savedMeals.filter((m) => m.id !== id) }),
        true,
      );
    },
    [mutateData],
  );

  const addWaterEntry = useCallback(
    (amountMl: number, dateIso?: string) => {
      if (!Number.isFinite(amountMl) || amountMl <= 0) return;
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const entry: WaterLogEntry = {
        id: makeId('wa'),
        date: dateIso ?? selectedDate,
        time,
        amountMl: Math.round(amountMl),
      };
      mutateData((prev) => ({ ...prev, waterLogs: [entry, ...prev.waterLogs] }), true);
    },
    [mutateData, selectedDate],
  );

  const updateWaterEntry = useCallback(
    (id: string, amountMl: number) => {
      mutateData(
        (prev) => ({
          ...prev,
          waterLogs: prev.waterLogs.map((w) =>
            w.id === id ? { ...w, amountMl: Math.max(10, Math.round(amountMl)) } : w,
          ),
        }),
        true,
      );
    },
    [mutateData],
  );

  const deleteWaterEntry = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, waterLogs: prev.waterLogs.filter((w) => w.id !== id) }), true);
    },
    [mutateData],
  );

  const getLastExercisePerformance = useCallback(
    (exerciseId: string): SessionExerciseLog | null => {
      if (!data) return null;
      const completed = [...data.workoutSessions]
        .filter((s) => s.status === 'completed')
        .sort((a, b) => b.date.localeCompare(a.date));
      for (const session of completed) {
        const match = session.exercises.find(
          (e) => (e.exerciseId === exerciseId || e.replacedWithId === exerciseId) && !e.skipped,
        );
        if (match) return match;
      }
      return null;
    },
    [data],
  );

  const startWorkout = useCallback(
    (day: DayOfWeek) => {
      if (!data) return;
      const basePlan = resolveScheduledPlanForDay(day, data.scheduleOverrides);
      const weekKey = getMondayOfWeekISO(selectedDate);
      const phase = getProgrammePhaseInfo(
        data.profile.startDate,
        selectedDate,
        data.recoveryLogs ?? [],
        data.manualDeloadWeekKey === weekKey,
      );
      const plan = applyPhaseToWorkoutPlan(basePlan, phase);
      if (plan.isRestDay || plan.exercises.length === 0) return;

      const sessionExercises: SessionExerciseLog[] = plan.exercises.map((ex) => {
        const swapId = data.exerciseSwaps[ex.id];
        const alt = swapId ? ex.alternatives.find((a) => a.id === swapId) : undefined;
        const prevPerf = getLastExercisePerformance(ex.id);
        const confirmedDecision = data.confirmedProgressions?.[ex.id];
        const baseWeight = getEffectiveWeightForExercise(
          ex,
          prevPerf,
          confirmedDecision?.approvedWeightKg,
          phase.isDeloadWeek,
        );
        const lastCompleted = prevPerf?.sets.filter((s) => s.completed) ?? [];

        return {
          exerciseId: ex.id,
          exerciseName: alt ? alt.name : ex.name,
          category: ex.category,
          restSeconds: ex.restSeconds,
          repUnit: ex.repUnit,
          skipped: false,
          replacedWithId: alt?.id,
          sets: Array.from({ length: ex.sets }, (_, i) => ({
            setNumber: i + 1,
            targetReps: ex.repMax,
            reps: lastCompleted[i]?.reps ?? ex.repMin,
            weightKg: baseWeight,
            rir: phase.targetRirDefault,
            completed: false,
          })),
        };
      });

      const session: WorkoutSession = {
        id: makeId('ws'),
        date: selectedDate,
        day,
        workoutTitle: plan.title,
        weekNumber: phase.weekNumber,
        phaseLabel: phase.phaseName,
        isDeload: phase.isDeloadWeek,
        startedAt: new Date().toISOString(),
        elapsedSeconds: 0,
        status: 'in_progress',
        exercises: sessionExercises,
      };

      const draft: ActiveWorkoutDraft = {
        session,
        currentExerciseIdx: 0,
        currentSetIdx: 0,
        isPaused: false,
        restRemainingSec: 0,
        restTotalSec: 0,
        isResting: false,
        lastTickAt: Date.now(),
      };

      mutateData(
        (prev) => ({ ...prev, workoutSessions: archiveDraftIntoHistory(prev), activeWorkoutDraft: draft }),
        true,
      );
      setActiveSection('workout');
      setIsWorkoutActiveScreen(true);
    },
    [data, getLastExercisePerformance, mutateData, selectedDate, setIsWorkoutActiveScreen],
  );

  const updateActiveDraft = useCallback(
    (updater: (prev: ActiveWorkoutDraft) => ActiveWorkoutDraft, immediate = false) => {
      mutateData((prev) => {
        if (!prev.activeWorkoutDraft) return prev;
        return {
          ...prev,
          activeWorkoutDraft: updater(prev.activeWorkoutDraft),
        };
      }, immediate);
    },
    [mutateData],
  );

  const createCustomWorkout = useCallback(
    (plan: Omit<CustomWorkoutPlan, 'id' | 'createdAt' | 'updatedAt'>): string => {
      const id = makeId('cw');
      const now = new Date().toISOString();
      const full: CustomWorkoutPlan = {
        ...plan,
        id,
        createdAt: now,
        updatedAt: now,
      };
      mutateData((prev) => ({ ...prev, customWorkouts: [full, ...prev.customWorkouts] }), true);
      return id;
    },
    [mutateData],
  );

  const updateCustomWorkout = useCallback(
    (id: string, patch: Partial<Omit<CustomWorkoutPlan, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          customWorkouts: prev.customWorkouts.map((cw) =>
            cw.id === id ? { ...cw, ...patch, updatedAt: now } : cw,
          ),
        }),
        true,
      );
    },
    [mutateData],
  );

  const deleteCustomWorkout = useCallback(
    (id: string) => {
      mutateData(
        (prev) => ({
          ...prev,
          customWorkouts: prev.customWorkouts.filter((cw) => cw.id !== id),
        }),
        true,
      );
    },
    [mutateData],
  );

  const startCustomWorkout = useCallback(
    (planId: string) => {
      if (!data) return;
      const customPlan = data.customWorkouts.find((cw) => cw.id === planId);
      if (!customPlan || customPlan.exercises.length === 0) return;

      const sessionExercises: SessionExerciseLog[] = customPlan.exercises
        .map((cfg) => {
          const catalogEx = findCatalogExerciseById(cfg.exerciseId);
          if (!catalogEx) return null;
          const prevPerf = getLastExercisePerformance(catalogEx.id);
          const lastCompleted = prevPerf?.sets.filter((s) => s.completed) ?? [];
          const confirmedDecision = data.confirmedProgressions?.[catalogEx.id];
          const baseWeight =
            typeof confirmedDecision?.approvedWeightKg === 'number'
              ? confirmedDecision.approvedWeightKg
              : lastCompleted.length > 0
              ? Math.max(...lastCompleted.map((s) => s.weightKg))
              : catalogEx.recommendedWeightKg;

          return {
            exerciseId: catalogEx.id,
            exerciseName: catalogEx.name,
            category: catalogEx.category,
            restSeconds: cfg.restSeconds,
            repUnit: catalogEx.repUnit,
            skipped: false,
            sets: Array.from({ length: cfg.sets }, (_, i) => ({
              setNumber: i + 1,
              targetReps: cfg.repMax,
              reps: lastCompleted[i]?.reps ?? cfg.repMin,
              weightKg: Math.round(baseWeight * 10) / 10,
              rir: 2,
              completed: false,
            })),
          } as SessionExerciseLog;
        })
        .filter((x): x is SessionExerciseLog => x !== null);

      if (sessionExercises.length === 0) return;

      const dayOfSelected = getDayOfWeekFromISO(selectedDate);
      const session: WorkoutSession = {
        id: makeId('ws'),
        date: selectedDate,
        day: dayOfSelected,
        workoutTitle: customPlan.title,
        customPlanId: customPlan.id,
        startedAt: new Date().toISOString(),
        elapsedSeconds: 0,
        status: 'in_progress',
        exercises: sessionExercises,
      };

      const draft: ActiveWorkoutDraft = {
        session,
        currentExerciseIdx: 0,
        currentSetIdx: 0,
        isPaused: false,
        restRemainingSec: 0,
        restTotalSec: 0,
        isResting: false,
        lastTickAt: Date.now(),
      };

      mutateData(
        (prev) => ({ ...prev, workoutSessions: archiveDraftIntoHistory(prev), activeWorkoutDraft: draft }),
        true,
      );
      setActiveSection('workout');
      setIsWorkoutActiveScreen(true);
    },
    [data, getLastExercisePerformance, mutateData, selectedDate, setIsWorkoutActiveScreen],
  );

  const finishActiveWorkout = useCallback(() => {
    mutateData((prev) => {
      if (!prev.activeWorkoutDraft) return prev;
      const finished: WorkoutSession = {
        ...prev.activeWorkoutDraft.session,
        status: 'completed',
        finishedAt: new Date().toISOString(),
      };
      // If cardio day or workout contained cardio exercise, also mark activity log cardioCompleted
      const existingAct = prev.activityLogs.find((a) => a.date === finished.date);
      const isCardio =
        finished.day === 'Wednesday' ||
        finished.day === 'Friday' ||
        finished.exercises.some((e) => !e.skipped && e.category === 'cardio');
      const nextActivities = isCardio
        ? existingAct
          ? prev.activityLogs.map((a) =>
              a.date === finished.date ? { ...a, cardioCompleted: true } : a,
            )
          : [
              ...prev.activityLogs,
              {
                date: finished.date,
                steps: 0,
                walkingMinutes: 0,
                walkingDistanceKm: 0,
                cyclingMinutes: finished.day === 'Wednesday' ? 20 : 15,
                cardioCompleted: true,
              },
            ]
        : prev.activityLogs;

      return {
        ...prev,
        workoutSessions: [finished, ...prev.workoutSessions],
        activeWorkoutDraft: null,
        activityLogs: nextActivities,
      };
    }, true);
    setIsWorkoutActiveScreen(false);
  }, [mutateData, setIsWorkoutActiveScreen]);

  const cancelActiveWorkout = useCallback(() => {
    mutateData((prev) => ({ ...prev, activeWorkoutDraft: null }), true);
    setIsWorkoutActiveScreen(false);
  }, [mutateData, setIsWorkoutActiveScreen]);

  const swapExerciseInProgram = useCallback(
    (originalId: string, replacementId: string) => {
      mutateData((prev) => {
        const nextSwaps = { ...prev.exerciseSwaps };
        if (replacementId === originalId) {
          delete nextSwaps[originalId];
        } else {
          nextSwaps[originalId] = replacementId;
        }
        return { ...prev, exerciseSwaps: nextSwaps };
      }, true);
    },
    [mutateData],
  );

  const upsertActivityLog = useCallback(
    (dateIso: string, patch: Partial<ActivityLogEntry>) => {
      mutateData((prev) => {
        const exists = prev.activityLogs.find((a) => a.date === dateIso);
        const updated: ActivityLogEntry = exists
          ? { ...exists, ...patch }
          : {
              date: dateIso,
              steps: 0,
              walkingMinutes: 0,
              walkingDistanceKm: 0,
              cyclingMinutes: 0,
              cardioCompleted: false,
              ...patch,
            };
        return {
          ...prev,
          activityLogs: exists
            ? prev.activityLogs.map((a) => (a.date === dateIso ? updated : a))
            : [...prev.activityLogs, updated],
        };
      }, true);
    },
    [mutateData],
  );

  const upsertWeightLog = useCallback(
    (dateIso: string, weightKg: number, note?: string) => {
      if (!Number.isFinite(weightKg) || weightKg < 25 || weightKg > 250) return;
      mutateData((prev) => {
        const existing = prev.weightLogs.find((w) => w.date === dateIso);
        const entry: WeightLogEntry = {
          id: existing?.id ?? makeId('wt'),
          date: dateIso,
          weightKg: Math.round(weightKg * 10) / 10,
          note: note ?? existing?.note,
        };
        const nextWeights = existing
          ? prev.weightLogs.map((w) => (w.date === dateIso ? entry : w))
          : [...prev.weightLogs, entry];
        const nextTrend = calculateEmaTrendWeight(
          nextWeights,
          prev.profile.startWeightKg,
          todayIso,
        ).trendWeightKg;
        return {
          ...prev,
          weightLogs: nextWeights,
          profile: {
            ...prev.profile,
            currentWeightKg: nextTrend,
          },
        };
      }, true);
    },
    [mutateData, todayIso],
  );

  const deleteWeightLog = useCallback(
    (id: string) => {
      mutateData((prev) => {
        const nextWeights = prev.weightLogs.filter((w) => w.id !== id);
        const nextTrend = calculateEmaTrendWeight(
          nextWeights,
          prev.profile.startWeightKg,
          todayIso,
        ).trendWeightKg;
        return {
          ...prev,
          weightLogs: nextWeights,
          profile: {
            ...prev.profile,
            currentWeightKg: nextTrend,
          },
        };
      }, true);
    },
    [mutateData, todayIso],
  );

  const addMeasurementLog = useCallback(
    (entry: Omit<MeasurementLogEntry, 'id'>) => {
      const full: MeasurementLogEntry = { ...entry, id: makeId('ms') };
      mutateData(
        (prev) => ({
          ...prev,
          measurementLogs: [
            full,
            ...prev.measurementLogs.filter((m) => m.date !== entry.date),
          ],
        }),
        true,
      );
    },
    [mutateData],
  );

  const deleteMeasurementLog = useCallback(
    (id: string) => {
      mutateData(
        (prev) => ({ ...prev, measurementLogs: prev.measurementLogs.filter((m) => m.id !== id) }),
        true,
      );
    },
    [mutateData],
  );

  const addProgressPhoto = useCallback(
    (entry: Omit<ProgressPhotoEntry, 'id'>) => {
      const full: ProgressPhotoEntry = { ...entry, id: makeId('ph') };
      mutateData((prev) => ({ ...prev, progressPhotos: [full, ...prev.progressPhotos] }), true);
    },
    [mutateData],
  );

  const deleteProgressPhoto = useCallback(
    (id: string) => {
      mutateData(
        (prev) => ({ ...prev, progressPhotos: prev.progressPhotos.filter((p) => p.id !== id) }),
        true,
      );
    },
    [mutateData],
  );

  const acceptWeeklyCheckIn = useCallback(() => {
    if (!data) return;
    const evaluation = evaluateWeeklyCheckIn({
      profile: data.profile,
      weightLogs: data.weightLogs,
      foodLogs: data.foodLogs,
      todayIso,
    });
    const nextMacros = calculateMacroTargets({
      calories: evaluation.recommendedCalories,
      trendWeightKg: evaluation.trendWeightKg,
      targetWeightKg: data.profile.targetWeightKg,
      proteinPerKgGoal: data.profile.proteinPerKgGoal,
    });
    const nextFibre = Math.max(
      data.profile.sex === 'female' ? 25 : 30,
      Math.round((evaluation.recommendedCalories / 1000) * 14),
    );
    const appliedRecord = {
      ...evaluation.checkInRecord,
      status: 'accepted' as const,
    };

    mutateData((prev) => {
      const nextProfile: UserProfile = {
        ...prev.profile,
        currentWeightKg: evaluation.trendWeightKg,
        calorieTarget: evaluation.recommendedCalories,
        proteinTargetG: nextMacros.proteinG,
        carbsTargetG: nextMacros.carbsG,
        fatTargetG: nextMacros.fatG,
        fibreTargetG: nextFibre,
        lastCheckInDate: todayIso,
        lastAdaptiveTdeeKcal: evaluation.checkInRecord.adaptiveTdeeKcal,
        lastAdaptiveTdeeUpdatedDate: todayIso,
        dietingWeeksCompleted: evaluation.isMaintenanceWeekActive
          ? prev.profile.dietingWeeksCompleted
          : (prev.profile.dietingWeeksCompleted || 0) + 1,
        dismissedCheckInWeekKey: evaluation.weekKey,
      };
      const snap = buildSnapshotFromProfile(nextProfile, todayIso);
      const filteredHist = prev.targetHistory.filter((h) => h.effectiveDate !== todayIso);
      const prevCheckIns = (prev.weeklyCheckIns ?? []).filter((c) => c.weekKey !== evaluation.weekKey);
      return {
        ...prev,
        profile: nextProfile,
        weeklyCheckIns: [appliedRecord, ...prevCheckIns],
        targetHistory: [...filteredHist, snap].sort((a, b) =>
          a.effectiveDate.localeCompare(b.effectiveDate),
        ),
      };
    }, true);
  }, [data, mutateData, todayIso]);

  const dismissWeeklyCheckIn = useCallback(() => {
    const weekKey = getMondayOfWeekISO(todayIso);
    mutateData(
      (prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          dismissedCheckInWeekKey: weekKey,
        },
      }),
      true,
    );
  }, [mutateData, todayIso]);

  const activateMaintenanceWeek = useCallback(() => {
    if (!data) return;
    const weekKey = getMondayOfWeekISO(todayIso);
    const planNow = calculateComprehensivePlan(
      { ...data.profile, plannedMaintenanceWeeksEnabled: true, activeMaintenanceWeekStart: todayIso },
      todayIso,
      { weightLogs: data.weightLogs, foodLogs: data.foodLogs },
    );
    const maintenanceCals = planNow.adaptiveTdee.blendedTdee;
    const nextMacros = calculateMacroTargets({
      calories: maintenanceCals,
      trendWeightKg: planNow.effectiveWeightKg,
      targetWeightKg: data.profile.targetWeightKg,
      proteinPerKgGoal: data.profile.proteinPerKgGoal,
    });
    mutateData((prev) => {
      const nextProfile: UserProfile = {
        ...prev.profile,
        plannedMaintenanceWeeksEnabled: true,
        activeMaintenanceWeekStart: todayIso,
        calorieTarget: maintenanceCals,
        proteinTargetG: nextMacros.proteinG,
        carbsTargetG: nextMacros.carbsG,
        fatTargetG: nextMacros.fatG,
        dismissedCheckInWeekKey: weekKey,
      };
      const snap = buildSnapshotFromProfile(nextProfile, todayIso);
      const filteredHist = prev.targetHistory.filter((h) => h.effectiveDate !== todayIso);
      return {
        ...prev,
        profile: nextProfile,
        targetHistory: [...filteredHist, snap].sort((a, b) =>
          a.effectiveDate.localeCompare(b.effectiveDate),
        ),
      };
    }, true);
  }, [data, mutateData, todayIso]);

  const endMaintenanceWeek = useCallback(() => {
    if (!data) return;
    const resumedPlan = calculateComprehensivePlan(
      { ...data.profile, activeMaintenanceWeekStart: null },
      todayIso,
      { weightLogs: data.weightLogs, foodLogs: data.foodLogs },
    );
    mutateData((prev) => {
      const nextProfile: UserProfile = {
        ...prev.profile,
        activeMaintenanceWeekStart: null,
        calorieTarget: resumedPlan.recommendedCalories,
        proteinTargetG: resumedPlan.macros.proteinG,
        carbsTargetG: resumedPlan.macros.carbsG,
        fatTargetG: resumedPlan.macros.fatG,
        fibreTargetG: resumedPlan.recommendedFibreG,
      };
      const snap = buildSnapshotFromProfile(nextProfile, todayIso);
      const filteredHist = prev.targetHistory.filter((h) => h.effectiveDate !== todayIso);
      return {
        ...prev,
        profile: nextProfile,
        targetHistory: [...filteredHist, snap].sort((a, b) =>
          a.effectiveDate.localeCompare(b.effectiveDate),
        ),
      };
    }, true);
  }, [data, mutateData, todayIso]);

  const setDayScheduleOverride = useCallback(
    (calendarDay: DayOfWeek, templateDay: DayOfWeek) => {
      mutateData((prev) => {
        const nextOverrides = { ...(prev.scheduleOverrides ?? {}) };
        if (calendarDay === templateDay) {
          delete nextOverrides[calendarDay];
        } else {
          nextOverrides[calendarDay] = templateDay;
        }
        return { ...prev, scheduleOverrides: nextOverrides };
      }, true);
    },
    [mutateData],
  );

  const resetScheduleOverrides = useCallback(() => {
    mutateData((prev) => ({ ...prev, scheduleOverrides: {} }), true);
  }, [mutateData]);

  const toggleManualDeload = useCallback(() => {
    const weekKey = getMondayOfWeekISO(selectedDate);
    mutateData(
      (prev) => ({
        ...prev,
        manualDeloadWeekKey: prev.manualDeloadWeekKey === weekKey ? null : weekKey,
      }),
      true,
    );
  }, [mutateData, selectedDate]);

  const logRecoveryCheckIn = useCallback(
    (entry: RecoveryCheckInLog) => {
      mutateData(
        (prev) => ({
          ...prev,
          recoveryLogs: [
            entry,
            ...(prev.recoveryLogs ?? []).filter((r) => r.date !== entry.date),
          ].sort((a, b) => b.date.localeCompare(a.date)),
        }),
        true,
      );
    },
    [mutateData],
  );

  const logCycleDay = useCallback(
    (entry: MenstrualCycleLog) => {
      mutateData(
        (prev) => ({
          ...prev,
          cycleLogs: [
            entry,
            ...(prev.cycleLogs ?? []).filter((c) => c.date !== entry.date),
          ].sort((a, b) => b.date.localeCompare(a.date)),
        }),
        true,
      );
    },
    [mutateData],
  );

  const confirmExerciseProgression = useCallback(
    (exerciseId: string, approvedWeightKg: number) => {
      mutateData(
        (prev) => ({
          ...prev,
          confirmedProgressions: {
            ...(prev.confirmedProgressions ?? {}),
            [exerciseId]: {
              exerciseId,
              date: todayIso,
              approvedWeightKg: Math.round(approvedWeightKg * 10) / 10,
            },
          },
        }),
        true,
      );
    },
    [mutateData, todayIso],
  );

  const importFullBackup = useCallback(
    (backup: FullAppData) => {
      latestDataRef.current = backup;
      setData(backup);
      setIsWorkoutActiveScreen(false);
      void saveAppDataToIDB(backup);
    },
    [setIsWorkoutActiveScreen],
  );

  const updateGeminiApiKey = useCallback(async (nextKey: string) => {
    const saved = await saveGeminiApiKey(nextKey);
    setGeminiApiKeyState(saved);
  }, []);

  const resetToFreshDayOne = useCallback(() => {
    setData((prev) => {
      const fresh = createFreshDayOneData(prev?.profile);
      latestDataRef.current = fresh;
      void saveAppDataToIDB(fresh);
      return fresh;
    });
    setGeminiApiKeyState('');
    void clearGeminiApiKey();
    setIsWorkoutActiveScreen(false);
  }, [setIsWorkoutActiveScreen]);

  // Auto-apply weekly check-in when mode is 'auto'
  const autoCheckInAppliedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isReady || !data) return;
    if (data.profile.weeklyCheckInMode !== 'auto') return;
    const evaluation = evaluateWeeklyCheckIn({
      profile: data.profile,
      weightLogs: data.weightLogs,
      foodLogs: data.foodLogs,
      todayIso,
    });
    if (evaluation.isDue && autoCheckInAppliedRef.current !== evaluation.weekKey) {
      autoCheckInAppliedRef.current = evaluation.weekKey;
      acceptWeeklyCheckIn();
    }
  }, [isReady, data, todayIso, acceptWeeklyCheckIn]);

  if (!isReady || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F7] dark:bg-[#0F1115] text-[#525866] dark:text-[#A1A7B3] text-sm">
        Loading your local training &amp; nutrition workspace…
      </div>
    );
  }

  const trendWeightInfo = calculateEmaTrendWeight(
    data.weightLogs,
    data.profile.currentWeightKg || data.profile.startWeightKg,
    todayIso,
  );
  const comprehensivePlan = calculateComprehensivePlan(data.profile, todayIso, {
    weightLogs: data.weightLogs,
    foodLogs: data.foodLogs,
  });
  const weeklyCheckIn = evaluateWeeklyCheckIn({
    profile: data.profile,
    weightLogs: data.weightLogs,
    foodLogs: data.foodLogs,
    todayIso,
  });
  const activeWeekKey = getMondayOfWeekISO(selectedDate);
  const phaseInfo = getProgrammePhaseInfo(
    data.profile.startDate,
    selectedDate,
    data.recoveryLogs ?? [],
    data.manualDeloadWeekKey === activeWeekKey,
  );
  const getResolvedWorkoutPlanForDay = (day: DayOfWeek): WorkoutDayPlan => {
    const base = resolveScheduledPlanForDay(day, data.scheduleOverrides);
    return applyPhaseToWorkoutPlan(base, phaseInfo);
  };

  return (
    <AppContext.Provider
      value={{
        isReady,
        data,
        selectedDate,
        setSelectedDate,
        activeSection,
        setActiveSection,
        isWorkoutActiveScreen,
        setIsWorkoutActiveScreen,
        todayIso,
        resolvedDarkMode,
        activeRecap,
        openDailyRecap,
        openWeeklyRecap,
        closeRecap,
        inspectedExerciseId,
        openExerciseDetail,
        closeExerciseDetail,
        trendWeightInfo,
        comprehensivePlan,
        weeklyCheckIn,
        phaseInfo,
        getResolvedWorkoutPlanForDay,
        updateProfile,
        acceptWeeklyCheckIn,
        dismissWeeklyCheckIn,
        activateMaintenanceWeek,
        endMaintenanceWeek,
        setDayScheduleOverride,
        resetScheduleOverrides,
        toggleManualDeload,
        logRecoveryCheckIn,
        logCycleDay,
        confirmExerciseProgression,
        addFoodEntry,
        updateFoodEntry,
        deleteFoodEntry,
        duplicateFoodEntry,
        saveMealTemplate,
        toggleFavouriteMeal,
        deleteSavedMeal,
        addWaterEntry,
        updateWaterEntry,
        deleteWaterEntry,
        startWorkout,
        startCustomWorkout,
        createCustomWorkout,
        updateCustomWorkout,
        deleteCustomWorkout,
        updateActiveDraft,
        finishActiveWorkout,
        cancelActiveWorkout,
        swapExerciseInProgram,
        getLastExercisePerformance,
        upsertActivityLog,
        upsertWeightLog,
        deleteWeightLog,
        addMeasurementLog,
        deleteMeasurementLog,
        addProgressPhoto,
        deleteProgressPhoto,
        importFullBackup,
        resetToFreshDayOne,
        geminiApiKey,
        updateGeminiApiKey,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export function getScheduledDayPlan(
  dateIso: string,
  scheduleOverrides?: Partial<Record<DayOfWeek, DayOfWeek>>,
) {
  return resolveScheduledPlanForDay(getDayOfWeekFromISO(dateIso), scheduleOverrides);
}
