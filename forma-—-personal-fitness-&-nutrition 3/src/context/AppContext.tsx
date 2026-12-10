import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createFreshDayOneData,
  loadAppDataFromIDB,
  saveAppDataToIDB,
  type FullAppData,
} from '../db/idb';
import type {
  ActiveWorkoutDraft,
  ActivityLogEntry,
  DayOfWeek,
  FoodLogEntry,
  MealType,
  MeasurementLogEntry,
  NavSection,
  ProgressPhotoEntry,
  SavedMealTemplate,
  SessionExerciseLog,
  UserProfile,
  WaterLogEntry,
  WeightLogEntry,
  WorkoutSession,
} from '../types/fitness';
import { formatDateISO, getDayOfWeekFromISO } from '../utils/calculations';
import { getWorkoutPlanForDay } from '../data/workoutProgram';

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

  // Actions
  updateProfile: (patch: Partial<UserProfile>) => void;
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

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [todayIso] = useState(() => formatDateISO());
  const [selectedDate, setSelectedDate] = useState<string>(() => formatDateISO());
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [isWorkoutActiveScreen, setIsWorkoutActiveScreenState] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [data, setData] = useState<FullAppData | null>(null);

  const persistTimerRef = useRef<number | null>(null);
  const latestDataRef = useRef<FullAppData | null>(null);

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
    let active = true;
    loadAppDataFromIDB().then((loaded) => {
      if (!active) return;
      const hydrated: FullAppData = loaded.activeWorkoutDraft
        ? { ...loaded, activeWorkoutDraft: reconcileActiveDraftElapsed(loaded.activeWorkoutDraft) }
        : loaded;
      latestDataRef.current = hydrated;
      setData(hydrated);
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

  useEffect(() => {
    if (!data) return;
    document.documentElement.classList.toggle('dark', Boolean(data.profile.darkMode));
  }, [data?.profile.darkMode]);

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

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      mutateData((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }), true);
    },
    [mutateData],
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
        const match = session.exercises.find((e) => e.exerciseId === exerciseId && !e.skipped);
        if (match) return match;
      }
      return null;
    },
    [data],
  );

  const startWorkout = useCallback(
    (day: DayOfWeek) => {
      if (!data) return;
      const plan = getWorkoutPlanForDay(day);
      if (plan.isRestDay || plan.exercises.length === 0) return;

      const sessionExercises: SessionExerciseLog[] = plan.exercises.map((ex) => {
        const swapId = data.exerciseSwaps[ex.id];
        const alt = swapId ? ex.alternatives.find((a) => a.id === swapId) : undefined;
        const prevPerf = getLastExercisePerformance(ex.id);
        const lastCompleted = prevPerf?.sets.filter((s) => s.completed) ?? [];
        const allAtMax =
          lastCompleted.length >= ex.sets &&
          ex.repUnit === 'reps' &&
          lastCompleted.every((s) => s.reps >= ex.repMax);
        const baseWeight =
          lastCompleted.length > 0
            ? Math.max(...lastCompleted.map((s) => s.weightKg)) + (allAtMax ? ex.incrementKg : 0)
            : ex.recommendedWeightKg;
        const targetRep = allAtMax ? ex.repMin : ex.repMax;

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
            targetReps: targetRep,
            reps: allAtMax ? ex.repMin : lastCompleted[i]?.reps ?? ex.repMin,
            weightKg: Math.round(baseWeight * 10) / 10,
            completed: false,
          })),
        };
      });

      const session: WorkoutSession = {
        id: makeId('ws'),
        date: selectedDate,
        day,
        workoutTitle: plan.title,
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

      mutateData((prev) => ({ ...prev, activeWorkoutDraft: draft }), true);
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

  const finishActiveWorkout = useCallback(() => {
    mutateData((prev) => {
      if (!prev.activeWorkoutDraft) return prev;
      const finished: WorkoutSession = {
        ...prev.activeWorkoutDraft.session,
        status: 'completed',
        finishedAt: new Date().toISOString(),
      };
      // If cardio day, also mark activity log cardioCompleted
      const existingAct = prev.activityLogs.find((a) => a.date === finished.date);
      const isCardio = finished.day === 'Wednesday' || finished.day === 'Friday';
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
        return {
          ...prev,
          weightLogs: existing
            ? prev.weightLogs.map((w) => (w.date === dateIso ? entry : w))
            : [...prev.weightLogs, entry],
        };
      }, true);
    },
    [mutateData],
  );

  const deleteWeightLog = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, weightLogs: prev.weightLogs.filter((w) => w.id !== id) }), true);
    },
    [mutateData],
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

  const importFullBackup = useCallback(
    (backup: FullAppData) => {
      latestDataRef.current = backup;
      setData(backup);
      setIsWorkoutActiveScreen(false);
      void saveAppDataToIDB(backup);
    },
    [setIsWorkoutActiveScreen],
  );

  const resetToFreshDayOne = useCallback(() => {
    setData((prev) => {
      const fresh = createFreshDayOneData(prev?.profile);
      latestDataRef.current = fresh;
      void saveAppDataToIDB(fresh);
      return fresh;
    });
    setIsWorkoutActiveScreen(false);
  }, [setIsWorkoutActiveScreen]);

  if (!isReady || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F7] dark:bg-[#0F1115] text-[#525866] dark:text-[#A1A7B3] text-sm">
        Loading your local training &amp; nutrition workspace…
      </div>
    );
  }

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
        updateProfile,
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

export function getScheduledDayPlan(dateIso: string) {
  return getWorkoutPlanForDay(getDayOfWeekFromISO(dateIso));
}
