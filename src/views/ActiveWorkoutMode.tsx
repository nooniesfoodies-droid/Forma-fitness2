import React, { useEffect, useRef, useState } from 'react';
import { WarmupCard } from '../components/WarmupCard';
import { getWarmupKind } from '../data/warmups';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FastForward,
  ListChecks,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  SkipForward,
  Timer,
  Wind,
  X,
} from 'lucide-react';
import { ExerciseIllustration } from '../components/ExerciseIllustration';
import { useApp } from '../context/AppContext';
import {
  findCatalogExerciseById,
  getSuggestedReplacements,
  MUSCLE_LABELS,
  searchExerciseLibrary,
} from '../utils/exerciseLibrary';
import { getProgressiveOverloadSuggestion } from '../utils/calculations';
import { EVEN_WEEK_VARIATION } from '../data/exerciseRotation';
import { getExerciseProgress, jumpToExercise } from '../utils/workoutNavigation';

const VARIATION_IDS = new Set(Object.values(EVEN_WEEK_VARIATION));

const MUSCLE_SHORT: Record<keyof typeof MUSCLE_LABELS, string> = {
  shoulders: 'Shoulders',
  upper_back: 'Upper back',
  lower_back: 'Lower back',
  lats: 'Lats',
  chest: 'Chest',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  core: 'Core',
  glutes: 'Glutes',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
  cardio: 'Cardio',
};

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playRestCompleteCue(soundEnabled: boolean, vibEnabled: boolean) {
  if (vibEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([180, 90, 180]);
    } catch {
      // Ignore unsupported vibration
    }
  }
  if (soundEnabled && typeof window !== 'undefined') {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [587.33, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.16);
        gain.gain.setValueAtTime(0.14, now + i * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.16);
        osc.stop(now + i * 0.16 + 0.26);
      });
    } catch {
      // Ignore audio autoplay block
    }
  }
}

export const ActiveWorkoutMode: React.FC = () => {
  const {
    data,
    phaseInfo,
    updateActiveDraft,
    finishActiveWorkout,
    cancelActiveWorkout,
    setIsWorkoutActiveScreen,
    getLastExercisePerformance,
    openExerciseDetail,
  } = useApp();

  const draft = data.activeWorkoutDraft;
  const [showInstructions, setShowInstructions] = useState(false);
  const [showReplaceModal, setShowReplaceModal] = useState(false);
  const [replaceQuery, setReplaceQuery] = useState('');
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showExerciseList, setShowExerciseList] = useState(false);
  const [weightStr, setWeightStr] = useState('');
  const [repsStr, setRepsStr] = useState('');

  const prevRestRef = useRef<number>(0);

  const curWeightVal = draft?.session.exercises[draft.currentExerciseIdx]?.sets[draft.currentSetIdx]?.weightKg;
  const curRepsVal = draft?.session.exercises[draft.currentExerciseIdx]?.sets[draft.currentSetIdx]?.reps;

  useEffect(() => {
    if (curWeightVal !== undefined) setWeightStr(String(curWeightVal));
  }, [draft?.currentExerciseIdx, draft?.currentSetIdx, curWeightVal]);

  useEffect(() => {
    if (curRepsVal !== undefined) setRepsStr(String(curRepsVal));
  }, [draft?.currentExerciseIdx, draft?.currentSetIdx, curRepsVal]);

  // A session saved before the programme update keeps its old (2-set) layout.
  // Top it up to the current prescription without touching anything already logged.
  const upgradedRef = useRef(false);
  useEffect(() => {
    if (upgradedRef.current || !draft) return;
    upgradedRef.current = true;
    const isDeload = !!draft.session.isDeload;
    const needsUpgrade = draft.session.exercises.some((ex) => {
      const cat = findCatalogExerciseById(ex.exerciseId);
      if (!cat || ex.replacedWithId || ex.category === 'cardio' || VARIATION_IDS.has(ex.exerciseId)) return false;
      const want = isDeload ? Math.max(1, Math.min(2, Math.ceil(cat.sets * 0.67))) : cat.sets;
      return ex.sets.length < want || (!ex.sets.some((st) => st.completed) && ex.sets[0]?.targetReps !== cat.repMax);
    });
    if (!needsUpgrade) return;
    updateActiveDraft(
      (prev) => ({
        ...prev,
        session: {
          ...prev.session,
          exercises: prev.session.exercises.map((ex) => {
            const cat = findCatalogExerciseById(ex.exerciseId);
            if (!cat || ex.replacedWithId || ex.category === 'cardio' || VARIATION_IDS.has(ex.exerciseId)) return ex;
            const want = isDeload ? Math.max(1, Math.min(2, Math.ceil(cat.sets * 0.67))) : cat.sets;
            const untouched = !ex.sets.some((st) => st.completed);
            const base = ex.sets.map((st) =>
              untouched ? { ...st, targetReps: cat.repMax, reps: cat.repMin } : st,
            );
            const last = base[base.length - 1];
            while (last && base.length < want) {
              base.push({ ...last, setNumber: base.length + 1, completed: false, completedAt: undefined });
            }
            return { ...ex, sets: base };
          }),
        },
      }),
      true,
    );
  }, [draft, updateActiveDraft]);

  useEffect(() => {
    if (!showExerciseList) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowExerciseList(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showExerciseList]);

  const findNextPendingPosition = (
    exercises: NonNullable<typeof draft>['session']['exercises'],
    fromExIdx: number,
    fromSetIdx: number,
  ) => {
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
  };

  // Wall-clock tick for workout duration + rest timer (both pause when isPaused is true).
  // Phones freeze timers while the app is in the background, so we never assume "1 tick = 1 second":
  // each tick advances by the real time elapsed since the last one, and we also catch up the moment
  // the app becomes visible again.
  useEffect(() => {
    if (!draft || draft.isPaused) return;

    const tick = () => {
      updateActiveDraft((prev) => {
        if (prev.isPaused) return prev;
        const now = Date.now();
        const last = prev.lastTickAt || now - 1000;
        const delta = Math.max(0, Math.min(6 * 3600, Math.floor((now - last) / 1000)));
        if (delta <= 0) return prev;
        let nextRestRemaining = prev.restRemainingSec;
        let nextIsResting = prev.isResting;
        let nextExIdx = prev.currentExerciseIdx;
        let nextSetIdx = prev.currentSetIdx;

        if (prev.isResting) {
          if (prev.restRemainingSec > delta) {
            nextRestRemaining = prev.restRemainingSec - delta;
          } else {
            // Rest finished — advance automatically to next remaining set or exercise!
            nextRestRemaining = 0;
            nextIsResting = false;
            const nextPos = findNextPendingPosition(
              prev.session.exercises,
              prev.currentExerciseIdx,
              prev.currentSetIdx,
            );
            nextExIdx = nextPos.nextExIdx;
            nextSetIdx = nextPos.nextSetIdx;
          }
        }

        return {
          ...prev,
          session: {
            ...prev.session,
            elapsedSeconds: prev.session.elapsedSeconds + delta,
          },
          restRemainingSec: nextRestRemaining,
          isResting: nextIsResting,
          currentExerciseIdx: nextExIdx,
          currentSetIdx: nextSetIdx,
          // keep the sub-second remainder so the clock never drifts
          lastTickAt: last + delta * 1000,
        };
      });
    };

    const interval = window.setInterval(tick, 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', tick);
    window.addEventListener('pageshow', tick);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', tick);
      window.removeEventListener('pageshow', tick);
    };
  }, [draft?.isPaused, Boolean(draft), updateActiveDraft]);

  // Trigger sound/vibration cue when rest countdown finishes naturally
  useEffect(() => {
    if (!draft) return;
    if (prevRestRef.current > 0 && draft.restRemainingSec === 0 && !draft.isResting) {
      playRestCompleteCue(data.profile.timerSoundEnabled, data.profile.timerVibrationEnabled);
    }
    prevRestRef.current = draft.restRemainingSec;
  }, [
    draft?.restRemainingSec,
    draft?.isResting,
    data.profile.timerSoundEnabled,
    data.profile.timerVibrationEnabled,
  ]);

  if (!draft) return null;

  const { session, currentExerciseIdx, currentSetIdx, isPaused, isResting, restRemainingSec } = draft;
  const currentExLog = session.exercises[currentExerciseIdx];
  if (!currentExLog) return null;
  const baseCatalog = findCatalogExerciseById(currentExLog.exerciseId);
  const replacedCatalog = currentExLog.replacedWithId
    ? findCatalogExerciseById(currentExLog.replacedWithId)
    : undefined;
  const activeCatalog = replacedCatalog ?? baseCatalog;
  const currentSet = currentExLog.sets[currentSetIdx];

  const totalSets = session.exercises.reduce((sum, e) => sum + (e.skipped ? 0 : e.sets.length), 0);
  const completedSets = session.exercises.reduce(
    (sum, e) => sum + (e.skipped ? 0 : e.sets.filter((s) => s.completed).length),
    0,
  );
  const completedExercisesCount = session.exercises.filter(
    (e) => !e.skipped && e.sets.every((s) => s.completed),
  ).length;
  const allFinished = session.exercises.every(
    (e) => e.skipped || e.sets.every((s) => s.completed),
  );

  const nextExerciseLog =
    session.exercises
      .slice(currentExerciseIdx + 1)
      .find((e) => !e.skipped && e.sets.some((s) => !s.completed)) ?? null;

  const refCatalog = baseCatalog ?? activeCatalog;
  const suggestedChoices = refCatalog ? getSuggestedReplacements(refCatalog.id, 12) : [];
  const searchResults = replaceQuery.trim()
    ? searchExerciseLibrary(replaceQuery, activeCatalog?.id)
    : [];

  const displayInstructions = activeCatalog?.instructions ?? [];
  const displayBreathing = activeCatalog?.breathing ?? '';
  const displayMistakes = activeCatalog?.commonMistakes ?? [];
  const displaySafety = activeCatalog?.safetyTips ?? [];

  const prevPerformance = getLastExercisePerformance(currentExLog.replacedWithId ?? currentExLog.exerciseId);
  const overload = activeCatalog
    ? getProgressiveOverloadSuggestion(
        {
          id: activeCatalog.id,
          name: activeCatalog.name,
          category: activeCatalog.category,
          equipment: activeCatalog.equipment,
          primaryMuscles: activeCatalog.primaryMuscles,
          secondaryMuscles: activeCatalog.secondaryMuscles,
          sets: activeCatalog.sets,
          repMin: activeCatalog.repMin,
          repMax: activeCatalog.repMax,
          repUnit: activeCatalog.repUnit,
          recommendedWeightKg: activeCatalog.recommendedWeightKg,
          incrementKg: activeCatalog.incrementKg,
          restSeconds: currentExLog.restSeconds,
          poseKey: activeCatalog.poseKey,
          instructions: activeCatalog.instructions,
          breathing: activeCatalog.breathing,
          commonMistakes: activeCatalog.commonMistakes,
          safetyTips: activeCatalog.safetyTips,
          alternatives: [],
        },
        prevPerformance,
      )
    : null;

  const updateCurrentSetValues = (weightKg: number, reps: number, rir?: number) => {
    updateActiveDraft((prev) => {
      const nextExercises = prev.session.exercises.map((ex, eIdx) => {
        if (eIdx !== prev.currentExerciseIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, sIdx) => {
            const nextWeight = Math.max(0, Math.round(weightKg * 10) / 10);
            if (sIdx === prev.currentSetIdx) {
              return {
                ...s,
                weightKg: nextWeight,
                reps: Math.max(0, Math.round(reps)),
                rir: rir !== undefined ? Math.max(0, Math.min(5, Math.round(rir))) : s.rir,
              };
            }
            // When the weight is changed, suggest the same weight for the remaining sets of this exercise
            const weightChanged = ex.sets[prev.currentSetIdx]?.weightKg !== nextWeight;
            if (weightChanged && sIdx > prev.currentSetIdx && !s.completed) {
              return { ...s, weightKg: nextWeight };
            }
            return s;
          }),
        };
      });
      return {
        ...prev,
        session: { ...prev.session, exercises: nextExercises },
        lastTickAt: Date.now(),
      };
    }, true);
  };

  const handleCompleteSet = () => {
    updateActiveDraft((prev) => {
      const nextExercises = prev.session.exercises.map((item, eIdx) => {
        if (eIdx !== prev.currentExerciseIdx) return item;
        return {
          ...item,
          sets: item.sets.map((s, sIdx) =>
            sIdx === prev.currentSetIdx
              ? { ...s, completed: true, completedAt: new Date().toISOString() }
              : s,
          ),
        };
      });

      const allSetsDoneNow = nextExercises.every(
        (item) => item.skipped || item.sets.every((s) => s.completed),
      );

      if (allSetsDoneNow) {
        return {
          ...prev,
          session: { ...prev.session, exercises: nextExercises },
          isResting: false,
          restRemainingSec: 0,
          lastTickAt: Date.now(),
        };
      }

      const ex = nextExercises[prev.currentExerciseIdx];
      return {
        ...prev,
        session: { ...prev.session, exercises: nextExercises },
        isResting: true,
        restTotalSec: ex.restSeconds,
        restRemainingSec: ex.restSeconds,
        lastTickAt: Date.now(),
      };
    }, true);
  };

  const handleSkipRest = () => {
    updateActiveDraft((prev) => {
      const nextPos = findNextPendingPosition(
        prev.session.exercises,
        prev.currentExerciseIdx,
        prev.currentSetIdx,
      );
      return {
        ...prev,
        isResting: false,
        restRemainingSec: 0,
        currentExerciseIdx: nextPos.nextExIdx,
        currentSetIdx: nextPos.nextSetIdx,
        lastTickAt: Date.now(),
      };
    }, true);
  };

  const handleAdjustRest = (deltaSec: number) => {
    updateActiveDraft(
      (prev) => ({
        ...prev,
        restRemainingSec: Math.max(5, prev.restRemainingSec + deltaSec),
        lastTickAt: Date.now(),
      }),
      true,
    );
  };

  const handleJumpToExercise = (idx: number) => {
    updateActiveDraft((prev) => jumpToExercise(prev, idx), true);
    setShowExerciseList(false);
  };

  const handleSkipExercise = () => {
    updateActiveDraft((prev) => {
      const nextExercises = prev.session.exercises.map((ex, idx) =>
        idx === prev.currentExerciseIdx ? { ...ex, skipped: true } : ex,
      );
      const nextPos = findNextPendingPosition(
        nextExercises,
        prev.currentExerciseIdx,
        nextExercises[prev.currentExerciseIdx].sets.length - 1,
      );
      return {
        ...prev,
        session: { ...prev.session, exercises: nextExercises },
        currentExerciseIdx: nextPos.nextExIdx,
        currentSetIdx: nextPos.nextSetIdx,
        isResting: false,
        restRemainingSec: 0,
        lastTickAt: Date.now(),
      };
    }, true);
  };

  const handleReplaceWithAlternative = (altId: string | null) => {
    if (!baseCatalog) return;
    const alt = altId ? findCatalogExerciseById(altId) : null;
    const target = alt ?? baseCatalog;
    const lastWeights = alt
      ? (getLastExercisePerformance(alt.id)?.sets ?? [])
          .filter((s) => s.completed)
          .map((s) => s.weightKg)
      : [];
    const startWeight = lastWeights.length > 0 ? Math.max(...lastWeights) : null;
    updateActiveDraft(
      (prev) => ({
        ...prev,
        session: {
          ...prev.session,
          exercises: prev.session.exercises.map((ex, idx) =>
            idx === prev.currentExerciseIdx
              ? {
                  ...ex,
                  exerciseName: target.name,
                  replacedWithId: alt ? alt.id : undefined,
                  category: target.category,
                  restSeconds: target.restSeconds,
                  repUnit: target.repUnit,
                  sets: ex.sets.map((st) =>
                    st.completed
                      ? st
                      : {
                          ...st,
                          targetReps: target.repMax,
                          reps: target.repMin,
                          weightKg: alt ? (startWeight ?? 0) : st.weightKg,
                        },
                  ),
                }
              : ex,
          ),
        },
        lastTickAt: Date.now(),
      }),
      true,
    );
    setShowReplaceModal(false);
    setReplaceQuery('');
  };

  const renderReplaceRow = (ex: NonNullable<typeof baseCatalog>, label?: string) => (
    <div
      key={`${label ?? 'row'}-${ex.id}`}
      className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] p-2.5 flex items-center gap-3 hover:bg-[#FAF9F7] dark:hover:bg-[#1F242E]"
    >
      <div className="w-20 shrink-0">
        <ExerciseIllustration
          exerciseId={ex.id}
          exerciseName={ex.name}
          primaryMuscles={ex.primaryMuscles}
          secondaryMuscles={ex.secondaryMuscles}
          thumbnail
          onOpenDetail={(id) => {
            setShowReplaceModal(false);
            openExerciseDetail(id);
          }}
        />
      </div>
      <button
        type="button"
        onClick={() => handleReplaceWithAlternative(ex.id === baseCatalog?.id ? null : ex.id)}
        className="flex-1 text-left min-w-0"
      >
        <div className="text-sm font-semibold">
          {ex.name}
          {label ? ` (${label})` : ''}
        </div>
        <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] truncate">
          {ex.primaryMuscles.map((m) => MUSCLE_SHORT[m]).join(', ')} · {ex.equipment}
        </div>
        <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
          {ex.sets} × {ex.repMin}–{ex.repMax} {ex.repUnit}
        </div>
      </button>
    </div>
  );

  const warmupKind = getWarmupKind(session);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] dark:bg-[#0F1115] text-[#18191B] dark:text-[#F3F4F6]">
      {/* Top Active Training Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#13161C]/95 backdrop-blur-md border-b border-[#E6E3DD] dark:border-[#262A34] px-4 py-2.5">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIsWorkoutActiveScreen(false)}
            aria-label="Back to workout overview (progress auto-saved)"
            className="min-h-[40px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium text-[#525866] dark:text-[#A1A7B3] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
          >
            <ArrowLeft className="w-4 h-4" />
            Save &amp; Exit View
          </button>

          <div className="text-center">
            <div className="text-xs font-semibold truncate">{session.workoutTitle}</div>
            <div className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
              {formatClock(session.elapsedSeconds)} · {completedSets}/{totalSets} sets ·{' '}
              {completedExercisesCount}/{session.exercises.length} ex
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              updateActiveDraft(
                (prev) => ({ ...prev, isPaused: !prev.isPaused, lastTickAt: Date.now() }),
                true,
              )
            }
            aria-label={isPaused ? 'Resume workout' : 'Pause workout'}
            className={`min-h-[40px] px-3 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold ${
              isPaused
                ? 'bg-[#2E6F5E] text-white'
                : 'border border-[#E6E3DD] dark:border-[#262A34]'
            }`}
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {isPaused ? 'Resume' : 'Pause'}
          </button>
        </div>
      </header>

      {/* Paused Banner */}
      {isPaused && (
        <div className="bg-[#C98A55]/15 border-b border-[#C98A55]/30 px-4 py-2 text-center text-xs font-medium text-[#9A5B25] dark:text-[#F0B984]">
          Workout &amp; rest timer paused. Tap Resume whenever you are ready.
        </div>
      )}

      {/* Main Single-Exercise Training Workspace */}
      <div className="flex-1 max-w-2xl w-full mx-auto px-4 py-4 pb-36 space-y-4">
        {warmupKind && completedSets === 0 && (
          <WarmupCard
            kind={warmupKind}
            checked={draft?.warmupChecked ?? []}
            firstExerciseName={session.exercises[0]?.exerciseName}
            onToggle={(stepId) =>
              updateActiveDraft((prev) => {
                const cur = prev.warmupChecked ?? [];
                return {
                  ...prev,
                  warmupChecked: cur.includes(stepId)
                    ? cur.filter((x) => x !== stepId)
                    : [...cur, stepId],
                };
              }, true)
            }
          />
        )}
        {/* Exercise Progress & Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous exercise"
              disabled={currentExerciseIdx === 0}
              onClick={() => handleJumpToExercise(currentExerciseIdx - 1)}
              className="min-h-[40px] min-w-[40px] rounded-lg border border-[#E6E3DD] dark:border-[#262A34] inline-flex items-center justify-center text-[#18191B] dark:text-[#F3F4F6] hover:bg-white dark:hover:bg-[#171A21] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowExerciseList(true)}
              aria-haspopup="dialog"
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[#2E6F5E]/50 bg-[#2E6F5E]/10 dark:bg-[#4BA38B]/15 px-3 text-xs font-semibold text-[#2E6F5E] dark:text-[#4BA38B] hover:bg-[#2E6F5E]/20"
            >
              <ListChecks className="w-4 h-4" />
              <span className="font-mono tabular-nums">
                Exercise {currentExerciseIdx + 1}/{session.exercises.length}
              </span>
              <span className="hidden sm:inline">· Choose</span>
            </button>
            <button
              type="button"
              aria-label="Next exercise"
              disabled={currentExerciseIdx >= session.exercises.length - 1}
              onClick={() => handleJumpToExercise(currentExerciseIdx + 1)}
              className="min-h-[40px] min-w-[40px] rounded-lg border border-[#E6E3DD] dark:border-[#262A34] inline-flex items-center justify-center text-[#18191B] dark:text-[#F3F4F6] hover:bg-white dark:hover:bg-[#171A21] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            {baseCatalog && (
              <button
                type="button"
                onClick={() => setShowReplaceModal(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E6E3DD] dark:border-[#262A34] px-2.5 py-1.5 text-xs font-medium text-[#18191B] dark:text-[#F3F4F6] hover:bg-white dark:hover:bg-[#171A21]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Replace
              </button>
            )}
            <button
              type="button"
              onClick={handleSkipExercise}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E6E3DD] dark:border-[#262A34] px-2.5 py-1.5 text-xs font-medium text-[#18191B] dark:text-[#F3F4F6] hover:bg-white dark:hover:bg-[#171A21]"
            >
              <SkipForward className="w-3.5 h-3.5" />
              Skip
            </button>
          </div>
        </div>

        {/* Exercise Title & Overload Cue */}
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#2E6F5E] dark:text-[#4BA38B] mb-1">
            <span>{session.phaseLabel ?? phaseInfo.phaseName}</span>
            <span>·</span>
            <span>{phaseInfo.targetRirRange}</span>
            {(session.isDeload || phaseInfo.isDeloadWeek) && (
              <span className="rounded-md bg-[#C98A55]/15 text-[#9A5B25] dark:text-[#F0B984] px-2 py-0.5">
                Deload Week (85% load · no auto-bump)
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-balance">
            {currentExLog.exerciseName}
          </h2>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
            {activeCatalog?.equipment} · Rest {currentExLog.restSeconds}s
          </p>
        </div>

        {/* Female Anatomical Illustration */}
        {activeCatalog && (
          <ExerciseIllustration
            exerciseId={activeCatalog.id}
            exerciseName={currentExLog.exerciseName}
            primaryMuscles={activeCatalog.primaryMuscles}
            secondaryMuscles={activeCatalog.secondaryMuscles}
            compact
          />
        )}

        {/* Progressive Overload Guidance */}
        {overload && (
          <div className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-3.5 space-y-1">
            <div className="text-xs font-mono text-[#6B7280] dark:text-[#9CA3AF]">
              {overload.lastPerformanceText}
            </div>
            <p className="text-xs font-medium text-[#2E6F5E] dark:text-[#4BA38B]">
              {overload.suggestionText}
            </p>
          </div>
        )}

        {/* Rest Timer Panel (Prominent when resting) */}
        {isResting && (
          <section
            aria-label="Rest Timer"
            className="rounded-2xl border-2 border-[#2E6F5E] bg-white dark:bg-[#171A21] p-5 text-center space-y-4 shadow-sm"
          >
            <div
              className={`flex items-center justify-center gap-2 text-xs font-semibold ${
                isPaused
                  ? 'text-[#9A5B25] dark:text-[#F0B984]'
                  : 'text-[#2E6F5E] dark:text-[#4BA38B]'
              }`}
            >
              <Timer className="w-4 h-4" />
              {isPaused ? 'Rest Timer Paused' : 'Rest Timer Running'}
            </div>
            <div
              data-testid="rest-timer-countdown"
              className="text-5xl font-bold font-mono tabular-nums tracking-tight"
            >
              {formatClock(restRemainingSec)}
            </div>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              {currentSetIdx + 1 < currentExLog.sets.length
                ? `Up next: Set ${currentSetIdx + 2} of ${currentExLog.sets.length}`
                : nextExerciseLog
                ? `Up next: ${nextExerciseLog.exerciseName}`
                : 'Final set complete'}
            </p>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => handleAdjustRest(-15)}
                className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] py-2.5 text-xs font-semibold min-h-[44px]"
              >
                -15s
              </button>
              <button
                type="button"
                onClick={() =>
                  updateActiveDraft(
                    (prev) => ({ ...prev, isPaused: !prev.isPaused, lastTickAt: Date.now() }),
                    true,
                  )
                }
                aria-label={isPaused ? 'Resume rest timer' : 'Pause rest timer'}
                className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] py-2.5 text-xs font-semibold min-h-[44px]"
              >
                {isPaused ? 'Resume Rest' : 'Pause Rest'}
              </button>
              <button
                type="button"
                onClick={() => handleAdjustRest(15)}
                className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] py-2.5 text-xs font-semibold min-h-[44px]"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={handleSkipRest}
                className="rounded-xl bg-[#2E6F5E] text-white py-2.5 text-xs font-semibold min-h-[44px] inline-flex items-center justify-center gap-1"
              >
                <FastForward className="w-3.5 h-3.5" />
                Skip
              </button>
            </div>
          </section>
        )}

        {/* Current Set Weight & Reps Recorder (One-Handed Large Controls) */}
        {!isResting && currentSet && !allFinished && (
          <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">
                  Set {currentSet.setNumber} of {currentExLog.sets.length}
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Target: {activeCatalog?.repMin}–{activeCatalog?.repMax} {currentExLog.repUnit}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {currentExLog.sets.map((s, idx) => (
                  <button
                    key={s.setNumber}
                    type="button"
                    aria-label={`Select set ${s.setNumber}`}
                    onClick={() =>
                      updateActiveDraft((prev) => ({ ...prev, currentSetIdx: idx, lastTickAt: Date.now() }), true)
                    }
                    className={`w-8 h-8 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                      s.completed
                        ? 'bg-[#2E6F5E] border-[#2E6F5E] text-white'
                        : idx === currentSetIdx
                        ? 'border-[#2E6F5E] text-[#2E6F5E] dark:text-[#4BA38B]'
                        : 'border-[#E6E3DD] dark:border-[#262A34] text-[#6B7280]'
                    }`}
                  >
                    {s.completed ? <Check className="w-3.5 h-3.5 mx-auto" /> : s.setNumber}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Weight Stepper */}
              <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3">
                <label
                  htmlFor="active-set-weight"
                  className="block text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-2"
                >
                  Weight (kg)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease weight"
                    onClick={() =>
                      updateCurrentSetValues(
                        currentSet.weightKg - (activeCatalog?.incrementKg || 1),
                        currentSet.reps,
                      )
                    }
                    className="min-h-[48px] min-w-[48px] rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] flex items-center justify-center active:scale-95"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <input
                    id="active-set-weight"
                    type="number"
                    step="0.5"
                    min="0"
                    value={weightStr}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setWeightStr(raw);
                      if (raw.trim() !== '') {
                        const parsed = Number(raw);
                        if (Number.isFinite(parsed) && parsed >= 0) {
                          updateCurrentSetValues(parsed, currentSet.reps);
                        }
                      }
                    }}
                    onBlur={() => {
                      const parsed = Number(weightStr);
                      if (weightStr.trim() === '' || !Number.isFinite(parsed) || parsed < 0) {
                        setWeightStr(String(currentSet.weightKg));
                      } else {
                        updateCurrentSetValues(parsed, currentSet.reps);
                      }
                    }}
                    className="flex-1 min-w-0 text-center text-2xl font-bold font-mono tabular-nums bg-transparent py-1"
                  />
                  <button
                    type="button"
                    aria-label="Increase weight"
                    onClick={() =>
                      updateCurrentSetValues(
                        currentSet.weightKg + (activeCatalog?.incrementKg || 1),
                        currentSet.reps,
                      )
                    }
                    className="min-h-[48px] min-w-[48px] rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] flex items-center justify-center active:scale-95"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Reps / Duration Stepper */}
              <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3">
                <label
                  htmlFor="active-set-reps"
                  className="block text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-2"
                >
                  {currentExLog.repUnit === 'reps'
                    ? 'Repetitions Completed'
                    : currentExLog.repUnit === 'sec'
                    ? 'Duration (seconds)'
                    : 'Duration (minutes)'}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease reps"
                    onClick={() =>
                      updateCurrentSetValues(currentSet.weightKg, currentSet.reps - 1)
                    }
                    className="min-h-[48px] min-w-[48px] rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] flex items-center justify-center active:scale-95"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <input
                    id="active-set-reps"
                    type="number"
                    min="0"
                    value={repsStr}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setRepsStr(raw);
                      if (raw.trim() !== '') {
                        const parsed = Number(raw);
                        if (Number.isFinite(parsed) && parsed >= 0) {
                          updateCurrentSetValues(currentSet.weightKg, parsed);
                        }
                      }
                    }}
                    onBlur={() => {
                      const parsed = Number(repsStr);
                      if (repsStr.trim() === '' || !Number.isFinite(parsed) || parsed < 0) {
                        setRepsStr(String(currentSet.reps));
                      } else {
                        updateCurrentSetValues(currentSet.weightKg, parsed);
                      }
                    }}
                    className="flex-1 min-w-0 text-center text-2xl font-bold font-mono tabular-nums bg-transparent py-1"
                  />
                  <button
                    type="button"
                    aria-label="Increase reps"
                    onClick={() =>
                      updateCurrentSetValues(currentSet.weightKg, currentSet.reps + 1)
                    }
                    className="min-h-[48px] min-w-[48px] rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] flex items-center justify-center active:scale-95"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* RIR (Reps in Reserve) Selector */}
            {currentExLog.repUnit === 'reps' && (
              <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-medium text-[#18191B] dark:text-[#F3F4F6]">
                    Effort · Reps in Reserve (RIR)
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                    Target for this block: {phaseInfo.targetRirRange}
                  </div>
                </div>
                <div className="flex items-center gap-1.5" role="group" aria-label="Reps in reserve">
                  {[0, 1, 2, 3, 4, 5].map((rirVal) => {
                    const selectedRir = currentSet.rir ?? phaseInfo.targetRirDefault;
                    const active = selectedRir === rirVal;
                    return (
                      <button
                        key={rirVal}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          updateCurrentSetValues(currentSet.weightKg, currentSet.reps, rirVal)
                        }
                        className={`w-9 h-9 rounded-lg text-xs font-mono font-bold border transition-colors ${
                          active
                            ? 'bg-[#2E6F5E] border-[#2E6F5E] text-white'
                            : 'bg-white dark:bg-[#171A21] border-[#E6E3DD] dark:border-[#262A34] text-[#6B7280]'
                        }`}
                      >
                        {rirVal}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Collapsible Form Instructions & Common Mistakes */}
        <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] overflow-hidden">
          <button
            type="button"
            aria-expanded={showInstructions}
            onClick={() => setShowInstructions((v) => !v)}
            className="w-full px-4 py-3.5 flex items-center justify-between text-sm font-semibold min-h-[48px]"
          >
            <span>Technique Guide &amp; Common Mistakes</span>
            {showInstructions ? (
              <ChevronUp className="w-4 h-4 text-[#6B7280]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#6B7280]" />
            )}
          </button>
          {showInstructions && (
            <div className="px-4 pb-4 space-y-3 border-t border-[#E6E3DD] dark:border-[#262A34] pt-3 text-xs leading-relaxed">
              <div>
                <h4 className="font-semibold text-[#18191B] dark:text-[#F3F4F6] mb-1">
                  Execution Cues
                </h4>
                <ol className="list-decimal list-inside space-y-1 text-[#525866] dark:text-[#A1A7B3]">
                  {displayInstructions.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>
              {displayBreathing && (
                <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-2.5">
                  <h4 className="font-semibold text-[#2E6F5E] dark:text-[#4BA38B] flex items-center gap-1.5 mb-0.5">
                    <Wind className="w-3.5 h-3.5" />
                    Breathing Technique
                  </h4>
                  <p className="text-[#525866] dark:text-[#A1A7B3]">{displayBreathing}</p>
                </div>
              )}
              {displayMistakes.length > 0 && (
                <div>
                  <h4 className="font-semibold text-[#9A5B25] dark:text-[#F0B984] mb-1">
                    Common Mistakes to Avoid
                  </h4>
                  <ul className="list-disc list-inside space-y-1 text-[#525866] dark:text-[#A1A7B3]">
                    {displayMistakes.map((m, idx) => (
                      <li key={idx}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}
              {displaySafety.length > 0 && (
                <div>
                  <h4 className="font-semibold flex items-center gap-1.5 mb-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#2E6F5E] dark:text-[#4BA38B]" />
                    Safety &amp; Form Tips
                  </h4>
                  <ul className="list-disc list-inside space-y-1 text-[#525866] dark:text-[#A1A7B3]">
                    {displaySafety.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Next Exercise Preview + Cancel/Finish Row */}
        <div className="flex items-center justify-between gap-3 pt-1 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          <span>
            {nextExerciseLog
              ? `Next: ${nextExerciseLog.exerciseName}`
              : 'Final exercise of this session'}
          </span>
          <button
            type="button"
            onClick={() => setShowCancelConfirm(true)}
            className="text-red-600 dark:text-red-400 font-medium hover:underline py-2"
          >
            Cancel Workout
          </button>
        </div>
      </div>

      {/* Thumb-Zone Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#13161C]/95 backdrop-blur-md border-t border-[#E6E3DD] dark:border-[#262A34] p-4 pb-safe">
        <div className="max-w-2xl mx-auto flex gap-3">
          {allFinished ? (
            <button
              type="button"
              onClick={finishActiveWorkout}
              className="flex-1 h-13 rounded-xl bg-[#2E6F5E] text-white font-semibold text-base flex items-center justify-center gap-2 hover:bg-[#24594B] active:scale-[0.99] transition-transform"
            >
              <Check className="w-5 h-5" />
              Finish &amp; Save Workout
            </button>
          ) : isResting ? (
            <button
              type="button"
              onClick={handleSkipRest}
              className="flex-1 h-13 rounded-xl bg-[#2E6F5E] text-white font-semibold text-base flex items-center justify-center gap-2 hover:bg-[#24594B] active:scale-[0.99] transition-transform"
            >
              <FastForward className="w-5 h-5" />
              Skip Rest &amp; Start Next Set
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCompleteSet}
                className="flex-1 h-13 rounded-xl bg-[#2E6F5E] text-white font-semibold text-base flex items-center justify-center gap-2 hover:bg-[#24594B] active:scale-[0.99] transition-transform"
              >
                <Check className="w-5 h-5" />
                Complete Set {currentSet?.setNumber ?? 1}
              </button>
              {completedSets > 0 && (
                <button
                  type="button"
                  onClick={finishActiveWorkout}
                  className="px-4 h-13 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] font-semibold text-xs whitespace-nowrap"
                >
                  Finish Early
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Exercise list: start with, or switch to, any exercise */}
      {showExerciseList && (
        <div
          className="fixed inset-0 z-50 bg-[#0B0D10]/85 flex items-end sm:items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowExerciseList(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Choose exercise"
            className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#171A21] border border-[#E6E3DD] dark:border-[#262A34] p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold">Choose exercise</h3>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Pick any exercise to start with or switch to. Your logged sets are kept.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close exercise list"
                onClick={() => setShowExerciseList(false)}
                className="p-2 text-[#6B7280] min-h-[40px] min-w-[40px]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2">
              {session.exercises.map((exLog, idx) => {
                const prog = getExerciseProgress(exLog);
                const isCurrent = idx === currentExerciseIdx;
                const statusText =
                  prog.status === 'skipped'
                    ? 'Skipped · tap to restore'
                    : prog.status === 'done'
                    ? `Done · ${prog.doneSets}/${prog.totalSets} sets`
                    : prog.status === 'in_progress'
                    ? `In progress · ${prog.doneSets}/${prog.totalSets} sets`
                    : `Not started · ${prog.totalSets} sets`;
                return (
                  <li key={`${exLog.exerciseId}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => handleJumpToExercise(idx)}
                      aria-current={isCurrent ? 'true' : undefined}
                      className={`w-full text-left rounded-xl border p-3 flex items-center gap-3 min-h-[56px] transition-colors ${
                        isCurrent
                          ? 'border-[#2E6F5E] bg-[#2E6F5E]/10 dark:bg-[#4BA38B]/15'
                          : 'border-[#E6E3DD] dark:border-[#262A34] hover:bg-[#FAF9F7] dark:hover:bg-[#1F242E]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-xs font-mono font-semibold ${
                          prog.status === 'done'
                            ? 'bg-[#2E6F5E] text-white'
                            : 'border border-[#E6E3DD] dark:border-[#262A34] text-[#6B7280]'
                        }`}
                      >
                        {prog.status === 'done' ? <Check className="w-4 h-4" /> : idx + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-sm font-semibold truncate ${
                            prog.status === 'skipped' ? 'line-through text-[#6B7280]' : ''
                          }`}
                        >
                          {exLog.exerciseName}
                        </span>
                        <span
                          className={`block text-xs ${
                            prog.status === 'skipped'
                              ? 'text-[#9A5B25] dark:text-[#F0B984]'
                              : 'text-[#6B7280] dark:text-[#9CA3AF]'
                          }`}
                        >
                          {statusText}
                        </span>
                      </span>
                      {isCurrent && (
                        <span className="text-[11px] font-semibold text-[#2E6F5E] dark:text-[#4BA38B] shrink-0">
                          Current
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      {/* Replace Exercise Modal with Thumbnail Previews */}
      {showReplaceModal && baseCatalog && (
        <div className="fixed inset-0 z-50 bg-[#0B0D10]/85 flex items-end sm:items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Replace exercise"
            className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#171A21] border border-[#E6E3DD] dark:border-[#262A34] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Replace Exercise</h3>
              <button
                type="button"
                aria-label="Close replace dialog"
                onClick={() => {
                  setShowReplaceModal(false);
                  setReplaceQuery('');
                }}
                className="p-2 text-[#6B7280]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <input
                type="search"
                value={replaceQuery}
                onChange={(e) => setReplaceQuery(e.target.value)}
                placeholder="Search any exercise, muscle or equipment…"
                aria-label="Search exercises"
                className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#0F1115] px-3 py-2.5 text-sm"
              />
            </div>
            {replaceQuery.trim() && (
              <div className="space-y-2.5" data-testid="replace-search-results">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[#6B7280] dark:text-[#9CA3AF]">
                  Search results
                </h4>
                {searchResults.length === 0 ? (
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    No exercise matches “{replaceQuery.trim()}”. Try a muscle (e.g. “hamstrings”) or equipment (e.g. “dumbbell”).
                  </p>
                ) : (
                  searchResults.map((ex) => renderReplaceRow(ex, undefined))
                )}
              </div>
            )}
            <div className="space-y-2.5" data-testid="replace-suggested">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[#6B7280] dark:text-[#9CA3AF]">
                Suggested
                {refCatalog ? ` · ${refCatalog.primaryMuscles.map((m) => MUSCLE_SHORT[m]).join(' + ')}` : ''}
              </h4>
              {currentExLog.replacedWithId && baseCatalog && renderReplaceRow(baseCatalog, 'Original')}
              {suggestedChoices.map((ex) => renderReplaceRow(ex))}
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {showCancelConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Cancel workout confirmation"
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#171A21] border border-[#E6E3DD] dark:border-[#262A34] p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold">Cancel Active Workout?</h3>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                  Discards this unfinished session draft. Any previously completed workouts remain saved.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCancelConfirm(false)}
                className="flex-1 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] py-2.5 text-xs font-semibold"
              >
                Keep Training
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCancelConfirm(false);
                  cancelActiveWorkout();
                }}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                Discard Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
