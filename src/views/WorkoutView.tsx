import React, { useEffect, useMemo, useState } from 'react';
import { WorkoutCalendarBoard } from '../components/WorkoutCalendarBoard';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Edit3,
  Flame,
  Layers,
  Maximize2,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Wind,
  X,
} from 'lucide-react';
import { ExerciseIllustration } from '../components/ExerciseIllustration';
import { useApp } from '../context/AppContext';
import { WEEKLY_WORKOUT_SPLIT } from '../data/workoutProgram';
import type {
  CustomWorkoutExerciseConfig,
  CustomWorkoutPlan,
  DayOfWeek,
  ExerciseCategory,
  MuscleGroup,
} from '../types/fitness';
import { getDayOfWeekFromISO, getProgressiveOverloadSuggestion } from '../utils/calculations';
import {
  evaluateProgressionCandidate,
  getAvailableSwapDays,
} from '../utils/programmeEngine';
import {
  filterExerciseLibrary,
  findCatalogExerciseById,
  MUSCLE_LABELS,
} from '../utils/exerciseLibrary';
import { ActiveWorkoutMode } from './ActiveWorkoutMode';

type WorkoutSubTab = 'split' | 'calendar' | 'library' | 'custom';

export const WorkoutView: React.FC = () => {
  const {
    data,
    selectedDate,
    isWorkoutActiveScreen,
    setIsWorkoutActiveScreen,
    startWorkout,
    startCustomWorkout,
    createCustomWorkout,
    updateCustomWorkout,
    deleteCustomWorkout,
    swapExerciseInProgram,
    getLastExercisePerformance,
    openExerciseDetail,
    phaseInfo,
    getResolvedWorkoutPlanForDay,
    setDayScheduleOverride,
    resetScheduleOverrides,
    toggleManualDeload,
    logRecoveryCheckIn,
    confirmExerciseProgression,
  } = useApp();

  const [activeTab, setActiveTab] = useState<WorkoutSubTab>('split');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() =>
    getDayOfWeekFromISO(selectedDate),
  );
  const [expandedExId, setExpandedExId] = useState<string | null>(null);

  // Exercise Library filters
  const [libQuery, setLibQuery] = useState('');
  const [libCategory, setLibCategory] = useState<ExerciseCategory | 'all'>('all');
  const [libMuscle, setLibMuscle] = useState<MuscleGroup | 'all'>('all');

  // Custom Workout builder state
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [customFocus, setCustomFocus] = useState('');
  const [customItems, setCustomItems] = useState<CustomWorkoutExerciseConfig[]>([]);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerMuscle, setPickerMuscle] = useState<MuscleGroup | 'all'>('all');
  const [builderError, setBuilderError] = useState<string | null>(null);

  const [showRecoveryForm, setShowRecoveryForm] = useState(false);
  const existingRecovery = useMemo(
    () => (data.recoveryLogs ?? []).find((r) => r.date === selectedDate),
    [data.recoveryLogs, selectedDate],
  );
  const [recEnergy, setRecEnergy] = useState<1 | 2 | 3 | 4 | 5>(existingRecovery?.energy ?? 4);
  const [recSoreness, setRecSoreness] = useState<1 | 2 | 3 | 4 | 5>(existingRecovery?.soreness ?? 2);
  const [recSleep, setRecSleep] = useState(String(existingRecovery?.sleepHours ?? 7.5));
  const [recoverySavedMsg, setRecoverySavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedDay(getDayOfWeekFromISO(selectedDate));
  }, [selectedDate]);

  useEffect(() => {
    if (existingRecovery) {
      setRecEnergy(existingRecovery.energy);
      setRecSoreness(existingRecovery.soreness);
      setRecSleep(String(existingRecovery.sleepHours));
    }
  }, [existingRecovery]);

  const allLibraryExercises = useMemo(() => filterExerciseLibrary({}), []);

  const filteredLibrary = useMemo(
    () =>
      filterExerciseLibrary({
        query: libQuery,
        category: libCategory,
        muscle: libMuscle,
      }),
    [libQuery, libCategory, libMuscle],
  );

  const filteredPickerExercises = useMemo(
    () =>
      filterExerciseLibrary({
        query: pickerQuery,
        muscle: pickerMuscle,
      }),
    [pickerQuery, pickerMuscle],
  );

  if (isWorkoutActiveScreen && data.activeWorkoutDraft) {
    return <ActiveWorkoutMode />;
  }

  const plan = getResolvedWorkoutPlanForDay(selectedDay);
  const hasScheduleOverrides = Object.keys(data.scheduleOverrides ?? {}).length > 0;
  const currentTemplateForSelectedDay = data.scheduleOverrides?.[selectedDay] ?? selectedDay;
  const hasDraft = Boolean(data.activeWorkoutDraft);
  const completedToday = data.workoutSessions.find(
    (s) => s.date === selectedDate && s.status === 'completed' && s.day === selectedDay,
  );
  const completedSessionsDesc = useMemo(
    () =>
      [...data.workoutSessions]
        .filter((s) => s.status === 'completed')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.workoutSessions],
  );

  const openCreateBuilder = () => {
    setEditingPlanId(null);
    setCustomTitle('');
    setCustomFocus('');
    setCustomItems([]);
    setPickerQuery('');
    setPickerMuscle('all');
    setBuilderError(null);
    setIsBuilderOpen(true);
  };

  const openEditBuilder = (existing: CustomWorkoutPlan) => {
    setEditingPlanId(existing.id);
    setCustomTitle(existing.title);
    setCustomFocus(existing.focus);
    setCustomItems(existing.exercises.map((item) => ({ ...item })));
    setPickerQuery('');
    setPickerMuscle('all');
    setBuilderError(null);
    setIsBuilderOpen(true);
  };

  const addExerciseToBuilder = (exerciseId: string) => {
    const ex = findCatalogExerciseById(exerciseId);
    if (!ex) return;
    setCustomItems((prev) => [
      ...prev,
      {
        exerciseId: ex.id,
        sets: ex.sets,
        repMin: ex.repMin,
        repMax: ex.repMax,
        restSeconds: ex.restSeconds,
      },
    ]);
    setBuilderError(null);
  };

  const updateBuilderItem = (
    idx: number,
    patch: Partial<CustomWorkoutExerciseConfig>,
  ) => {
    setCustomItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    );
  };

  const moveBuilderItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    setCustomItems((prev) => {
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const removeBuilderItem = (idx: number) => {
    setCustomItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveCustomWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = customTitle.trim();
    if (!cleanTitle) {
      setBuilderError('Enter a name for your custom workout.');
      return;
    }
    if (customItems.length === 0) {
      setBuilderError('Add at least one exercise from the library below.');
      return;
    }

    const sanitized = customItems.map((it) => ({
      exerciseId: it.exerciseId,
      sets: Math.max(1, Math.min(10, Math.round(it.sets || 3))),
      repMin: Math.max(1, Math.min(120, Math.round(it.repMin || 8))),
      repMax: Math.max(1, Math.min(120, Math.round(it.repMax || it.repMin || 12))),
      restSeconds: Math.max(15, Math.min(300, Math.round(it.restSeconds || 60))),
    }));

    if (editingPlanId) {
      updateCustomWorkout(editingPlanId, {
        title: cleanTitle,
        focus: customFocus.trim() || 'Custom training session',
        exercises: sanitized,
      });
    } else {
      createCustomWorkout({
        title: cleanTitle,
        focus: customFocus.trim() || 'Custom training session',
        exercises: sanitized,
      });
    }

    setIsBuilderOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Unfinished Workout Banner */}
      {hasDraft && data.activeWorkoutDraft && (
        <div className="rounded-2xl border border-[#C98A55]/40 bg-[#C98A55]/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">
              Unfinished Session Saved: {data.activeWorkoutDraft.session.workoutTitle}
            </div>
            <p className="text-xs text-[#525866] dark:text-[#A1A7B3] mt-0.5">
              Saved locally in IndexedDB — pick up right where you stopped.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsWorkoutActiveScreen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C98A55] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95 min-h-[44px]"
          >
            <Flame className="w-4 h-4" />
            Resume Workout
          </button>
        </div>
      )}

      {/* Top Segmented Tabs: Weekly Split | Exercise Library | Custom Workouts */}
      <div
        role="tablist"
        aria-label="Workout workspace sections"
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-2xl bg-[#EFECE6] dark:bg-[#171A21] p-1 border border-[#E6E3DD] dark:border-[#262A34]"
      >
        {(
          [
            { id: 'split', label: 'Weekly Split', Icon: Dumbbell },
            { id: 'calendar', label: 'Calendar', Icon: CalendarDays },
            {
              id: 'library',
              label: `Exercise Library (${allLibraryExercises.length})`,
              Icon: BookOpen,
            },
            {
              id: 'custom',
              label: `Custom Workouts (${data.customWorkouts.length})`,
              Icon: Layers,
            },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-semibold transition-colors min-h-[42px] ${
                active
                  ? 'bg-white dark:bg-[#262A34] text-[#18191B] dark:text-white shadow-xs'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#18191B] dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'calendar' && <WorkoutCalendarBoard />}

      {/* TAB 1: WEEKLY SPLIT */}
      {activeTab === 'split' && (
        <>
          {/* 26-Week Periodization Phase & Deload Strip */}
          <section className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#2E6F5E] dark:text-[#4BA38B]">
                  <span>{phaseInfo.phaseName}</span>
                  <span aria-hidden="true">·</span>
                  <span>Target Effort: {phaseInfo.targetRirRange}</span>
                </div>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  {phaseInfo.guidanceNote}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowRecoveryForm((v) => !v)}
                  className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[38px]"
                >
                  Recovery Check-In
                </button>
                <button
                  type="button"
                  onClick={toggleManualDeload}
                  className={`rounded-xl px-3 py-2 text-xs font-semibold min-h-[38px] border ${
                    phaseInfo.isDeloadWeek
                      ? 'bg-[#C98A55]/15 border-[#C98A55]/40 text-[#9A5B25] dark:text-[#F0B984]'
                      : 'border-[#E6E3DD] dark:border-[#262A34] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]'
                  }`}
                >
                  {phaseInfo.isDeloadWeek ? 'Deload Active (Toggle)' : 'Enable Deload Week'}
                </button>
              </div>
            </div>

            {showRecoveryForm && (
              <div className="pt-3 border-t border-[#E6E3DD] dark:border-[#262A34] grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label htmlFor="rec-energy" className="block text-[11px] font-medium mb-1">
                    Energy (1–5)
                  </label>
                  <select
                    id="rec-energy"
                    value={recEnergy}
                    onChange={(e) => setRecEnergy(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-xs"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? '(Drained)' : n === 5 ? '(Fresh)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rec-soreness" className="block text-[11px] font-medium mb-1">
                    Soreness (1–5)
                  </label>
                  <select
                    id="rec-soreness"
                    value={recSoreness}
                    onChange={(e) => setRecSoreness(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-xs"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? '(None)' : n === 5 ? '(Very Sore)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rec-sleep" className="block text-[11px] font-medium mb-1">
                    Sleep (hours)
                  </label>
                  <input
                    id="rec-sleep"
                    type="number"
                    step="0.5"
                    min="2"
                    max="14"
                    value={recSleep}
                    onChange={(e) => setRecSleep(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-xs font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logRecoveryCheckIn({
                      date: selectedDate,
                      energy: recEnergy,
                      soreness: recSoreness,
                      sleepHours: Math.max(2, Math.min(14, Number(recSleep) || 7)),
                    });
                    setRecoverySavedMsg('Recovery saved');
                    window.setTimeout(() => setRecoverySavedMsg(null), 2000);
                  }}
                  className="rounded-xl bg-[#2E6F5E] text-white px-3 py-2 text-xs font-semibold hover:bg-[#24594B] min-h-[38px]"
                >
                  {recoverySavedMsg ?? 'Save Recovery'}
                </button>
              </div>
            )}
          </section>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {WEEKLY_WORKOUT_SPLIT.map((baseDayPlan) => {
              const resolvedDay = getResolvedWorkoutPlanForDay(baseDayPlan.day);
              const active = baseDayPlan.day === selectedDay;
              return (
                <button
                  key={baseDayPlan.day}
                  type="button"
                  onClick={() => setSelectedDay(baseDayPlan.day)}
                  className={`px-3.5 py-2.5 rounded-xl border text-left transition-colors shrink-0 min-w-[112px] ${
                    active
                      ? 'bg-[#2E6F5E] border-[#2E6F5E] text-white'
                      : 'bg-white dark:bg-[#171A21] border-[#E6E3DD] dark:border-[#262A34] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]'
                  }`}
                >
                  <div
                    className={`text-[11px] font-medium ${
                      active ? 'text-white/80' : 'text-[#6B7280] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {baseDayPlan.day.slice(0, 3)}
                  </div>
                  <div className="text-xs font-semibold truncate mt-0.5">{resolvedDay.title}</div>
                </button>
              );
            })}
          </div>

          <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {selectedDay} ·{' '}
                {plan.isRestDay
                  ? 'Recovery'
                  : `${plan.exercises.length} exercises · ~${plan.estimatedMinutes} min`}
              </div>
              <h2 className="text-xl font-bold">{plan.title}</h2>
              <p className="text-sm text-[#525866] dark:text-[#A1A7B3]">{plan.focus}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <label htmlFor="swap-day-select" className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                  Assign workout to {selectedDay}:
                </label>
                <select
                  id="swap-day-select"
                  value={currentTemplateForSelectedDay}
                  onChange={(e) => setDayScheduleOverride(selectedDay, e.target.value as DayOfWeek)}
                  className="rounded-lg border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-1 text-xs"
                >
                  {getAvailableSwapDays().map((d) => {
                    const tpl = WEEKLY_WORKOUT_SPLIT.find((p) => p.day === d);
                    return (
                      <option key={d} value={d}>
                        {d} — {tpl?.title ?? d}
                      </option>
                    );
                  })}
                </select>
                {hasScheduleOverrides && (
                  <button
                    type="button"
                    onClick={resetScheduleOverrides}
                    className="text-[11px] font-semibold text-[#2E6F5E] dark:text-[#4BA38B] hover:underline"
                  >
                    Reset Schedule Order
                  </button>
                )}
              </div>
            </div>

            {!plan.isRestDay && (
              <div className="flex items-center gap-3 shrink-0">
                {completedToday && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E6F5E] dark:text-[#4BA38B]">
                    <CheckCircle2 className="w-4 h-4" />
                    Logged Today
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => startWorkout(selectedDay)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2E6F5E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#24594B] transition-colors min-h-[44px]"
                >
                  <Play className="w-4 h-4" />
                  {hasDraft ? 'Start New Session' : 'Start Workout'}
                </button>
              </div>
            )}
          </section>

          {plan.isRestDay ? (
            <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-6 space-y-2">
              <h3 className="text-base font-semibold">Sunday Rest &amp; Tissue Recovery</h3>
              <p className="text-sm text-[#525866] dark:text-[#A1A7B3] leading-relaxed">
                Muscle tissue repairs and strengthens on rest days. Hit your daily step goal with a relaxed outdoor walk, stay hydrated, and prepare for Monday&apos;s Upper Body A session.
              </p>
            </section>
          ) : (
            <div className="space-y-4">
              {plan.exercises.map((ex, idx) => {
                const swapId = data.exerciseSwaps[ex.id];
                const activeAlt = swapId ? ex.alternatives.find((a) => a.id === swapId) : undefined;
                const displayId = activeAlt?.id ?? ex.id;
                const displayName = activeAlt?.name ?? ex.name;
                const displayPrimary = activeAlt?.primaryMuscles ?? ex.primaryMuscles;
                const displaySecondary = activeAlt?.secondaryMuscles ?? ex.secondaryMuscles;
                const displayBreathing = activeAlt?.breathing ?? ex.breathing;
                const displaySafety = activeAlt?.safetyTips ?? ex.safetyTips;
                const prevPerf = getLastExercisePerformance(ex.id);
                const lastSessionForEx =
                  completedSessionsDesc.find((s) =>
                    s.exercises.some(
                      (item) => (item.exerciseId === ex.id || item.replacedWithId === ex.id) && !item.skipped,
                    ),
                  ) ?? null;
                const confirmedEntry = data.confirmedProgressions?.[ex.id];
                const progCandidate = evaluateProgressionCandidate(
                  ex,
                  lastSessionForEx,
                  prevPerf,
                  phaseInfo.isDeloadWeek,
                );
                const showProgressionConfirm =
                  progCandidate &&
                  (!confirmedEntry || confirmedEntry.approvedWeightKg < progCandidate.suggestedWeightKg);
                const overload = getProgressiveOverloadSuggestion(ex, prevPerf);
                const effectiveWeightDisplay =
                  confirmedEntry && confirmedEntry.approvedWeightKg > 0
                    ? `${confirmedEntry.approvedWeightKg} kg`
                    : overload.suggestedWeightKg > 0
                    ? `${overload.suggestedWeightKg} kg`
                    : ex.category === 'cardio' || ex.equipment.toLowerCase().includes('bodyweight')
                    ? 'Bodyweight'
                    : 'Choose ~3–4 RIR';
                const isOpen = expandedExId === ex.id;

                return (
                  <article
                    key={ex.id}
                    className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] flex flex-wrap items-center gap-2">
                          <span className="font-mono">0{idx + 1}</span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{ex.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{activeAlt ? activeAlt.equipment : ex.equipment}</span>
                        </div>
                        <h3 className="text-base font-bold">{displayName}</h3>
                      </div>

                      <div className="text-xs font-mono tabular-nums text-[#525866] dark:text-[#A1A7B3] shrink-0">
                        {ex.sets} × {ex.repMin === ex.repMax ? ex.repMin : `${ex.repMin}–${ex.repMax}`}{' '}
                        {ex.repUnit}
                        {ex.repNote ? ` ${ex.repNote}` : ''} · {effectiveWeightDisplay} · Rest {ex.restSeconds}s
                      </div>
                    </div>

                    <ExerciseIllustration
                      exerciseId={displayId}
                      exerciseName={displayName}
                      primaryMuscles={displayPrimary}
                      secondaryMuscles={displaySecondary}
                    />

                    {showProgressionConfirm && progCandidate && (
                      <div className="rounded-xl border border-[#2E6F5E]/40 bg-[#2E6F5E]/10 dark:bg-[#4BA38B]/15 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="text-xs">
                          <span className="font-semibold text-[#2E6F5E] dark:text-[#4BA38B]">
                            Progression Ready:
                          </span>{' '}
                          {progCandidate.reason} Confirm {progCandidate.suggestedWeightKg} kg (+{progCandidate.incrementKg} kg) for next session?
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            confirmExerciseProgression(ex.id, progCandidate.suggestedWeightKg)
                          }
                          className="rounded-lg bg-[#2E6F5E] text-white px-3 py-1.5 text-xs font-semibold hover:bg-[#24594B] shrink-0"
                        >
                          Confirm {progCandidate.suggestedWeightKg} kg
                        </button>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <div className="text-xs space-y-0.5">
                        <div className="font-mono text-[#6B7280] dark:text-[#9CA3AF]">
                          {overload.lastPerformanceText}
                        </div>
                        <div className="text-[#2E6F5E] dark:text-[#4BA38B] font-medium">
                          {overload.suggestionText}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {ex.alternatives.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextId = activeAlt ? ex.id : ex.alternatives[0].id;
                              swapExerciseInProgram(ex.id, nextId);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-medium hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[40px]"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            {activeAlt ? 'Use Primary' : 'Swap Alternative'}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openExerciseDetail(displayId)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-medium hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[40px]"
                        >
                          <Maximize2 className="w-3.5 h-3.5 text-[#2E6F5E] dark:text-[#4BA38B]" />
                          Full Guide
                        </button>

                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setExpandedExId(isOpen ? null : ex.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-medium hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[40px]"
                        >
                          <Dumbbell className="w-3.5 h-3.5" />
                          Instructions
                          {isOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="pt-3 border-t border-[#E6E3DD] dark:border-[#262A34] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                        <div className="space-y-3">
                          <div>
                            <h4 className="font-semibold mb-1.5">Step-by-Step Execution</h4>
                            <ol className="list-decimal list-inside space-y-1 text-[#525866] dark:text-[#A1A7B3]">
                              {(activeAlt?.instructions ?? ex.instructions).map((step, sIdx) => (
                                <li key={sIdx}>{step}</li>
                              ))}
                            </ol>
                          </div>
                          <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3">
                            <h4 className="font-semibold text-[#2E6F5E] dark:text-[#4BA38B] flex items-center gap-1.5 mb-1">
                              <Wind className="w-3.5 h-3.5" />
                              Breathing Technique
                            </h4>
                            <p className="text-[#525866] dark:text-[#A1A7B3]">{displayBreathing}</p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <h4 className="font-semibold text-[#9A5B25] dark:text-[#F0B984] flex items-center gap-1.5 mb-1.5">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Common Technique Mistakes
                            </h4>
                            <ul className="list-disc list-inside space-y-1 text-[#525866] dark:text-[#A1A7B3]">
                              {(activeAlt?.commonMistakes ?? ex.commonMistakes).map((m, mIdx) => (
                                <li key={mIdx}>{m}</li>
                              ))}
                            </ul>
                          </div>
                          {displaySafety.length > 0 && (
                            <div>
                              <h4 className="font-semibold flex items-center gap-1.5 mb-1.5">
                                <ShieldCheck className="w-3.5 h-3.5 text-[#2E6F5E] dark:text-[#4BA38B]" />
                                Technique &amp; Safety Tips
                              </h4>
                              <ul className="list-disc list-inside space-y-1 text-[#525866] dark:text-[#A1A7B3]">
                                {displaySafety.map((tip, tIdx) => (
                                  <li key={tIdx}>{tip}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: COMPLETE EXERCISE LIBRARY (60 EXERCISES) */}
      {activeTab === 'library' && (
        <section className="space-y-4">
          <div className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold">Complete Anatomical Exercise Library</h2>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Tap any exercise card or diagram to inspect full-screen muscles, movement arrows, breathing, and mistakes.
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-[#2E6F5E] dark:text-[#4BA38B] shrink-0">
                Showing {filteredLibrary.length} of {allLibraryExercises.length}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6 relative">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  aria-label="Search exercises by name, equipment, or muscle"
                  placeholder="Search exercise, dumbbell, glutes, curl…"
                  value={libQuery}
                  onChange={(e) => setLibQuery(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] pl-9 pr-3 py-2 text-xs min-h-[42px]"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  aria-label="Filter by category"
                  value={libCategory}
                  onChange={(e) => setLibCategory(e.target.value as ExerciseCategory | 'all')}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-xs min-h-[42px]"
                >
                  <option value="all">All Categories</option>
                  <option value="compound">Compound Lifts</option>
                  <option value="isolation">Isolation</option>
                  <option value="core">Core &amp; Stability</option>
                  <option value="cardio">Cardio Conditioning</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <select
                  aria-label="Filter by target muscle"
                  value={libMuscle}
                  onChange={(e) => setLibMuscle(e.target.value as MuscleGroup | 'all')}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-xs min-h-[42px]"
                >
                  <option value="all">All Muscle Groups</option>
                  {(Object.keys(MUSCLE_LABELS) as MuscleGroup[]).map((m) => (
                    <option key={m} value={m}>
                      {MUSCLE_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {filteredLibrary.length === 0 ? (
            <div className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-8 text-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              No exercises match your current search or muscle filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredLibrary.map((ex) => (
                <article
                  key={ex.id}
                  className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <ExerciseIllustration
                      exerciseId={ex.id}
                      exerciseName={ex.name}
                      primaryMuscles={ex.primaryMuscles}
                      secondaryMuscles={ex.secondaryMuscles}
                      thumbnail
                    />

                    <div>
                      <div className="text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF] flex items-center justify-between gap-2">
                        <span className="capitalize">
                          {ex.category} {ex.isAlternative ? '· Alternative' : ex.day ? `· ${ex.day}` : '· Library'}
                        </span>
                        <span className="font-mono">
                          {ex.sets}×{ex.repMin === ex.repMax ? ex.repMin : `${ex.repMin}–${ex.repMax}`} {ex.repUnit}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold leading-snug mt-0.5">{ex.name}</h3>
                      <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 truncate">
                        {ex.equipment}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E6E3DD] dark:border-[#262A34] flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#525866] dark:text-[#A1A7B3] truncate">
                      {ex.primaryMuscles.map((m) => MUSCLE_LABELS[m].split(' ')[0]).join(', ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => openExerciseDetail(ex.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#2E6F5E]/10 dark:bg-[#4BA38B]/15 text-[#2E6F5E] dark:text-[#4BA38B] px-3 py-1.5 text-xs font-semibold hover:bg-[#2E6F5E]/20 shrink-0 min-h-[36px]"
                    >
                      View Guide
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: CUSTOM WORKOUTS */}
      {activeTab === 'custom' && (
        <section className="space-y-5">
          <div className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Custom Workouts</h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                Build your own routines from any of the {allLibraryExercises.length} illustrated exercises and save them locally in IndexedDB.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateBuilder}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2E6F5E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#24594B] min-h-[44px] shrink-0"
            >
              <Plus className="w-4 h-4" />
              Create Custom Workout
            </button>
          </div>

          {isBuilderOpen && (
            <form
              onSubmit={handleSaveCustomWorkout}
              className="rounded-3xl border-2 border-[#2E6F5E]/40 bg-white dark:bg-[#171A21] p-5 sm:p-6 space-y-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold">
                  {editingPlanId ? 'Edit Custom Workout' : 'Build New Custom Workout'}
                </h3>
                <button
                  type="button"
                  aria-label="Close workout builder"
                  onClick={() => setIsBuilderOpen(false)}
                  className="p-2 rounded-lg text-[#6B7280] hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cw-title" className="block text-xs font-medium mb-1">
                    Workout Name
                  </label>
                  <input
                    id="cw-title"
                    type="text"
                    required
                    placeholder="e.g. Glute & Shoulder Pump"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm min-h-[42px]"
                  />
                </div>
                <div>
                  <label htmlFor="cw-focus" className="block text-xs font-medium mb-1">
                    Focus Note (optional)
                  </label>
                  <input
                    id="cw-focus"
                    type="text"
                    placeholder="e.g. Glutes, lateral delts & core"
                    value={customFocus}
                    onChange={(e) => setCustomFocus(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm min-h-[42px]"
                  />
                </div>
              </div>

              {/* Selected Exercises Sequence */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold">
                    Selected Exercises ({customItems.length})
                  </h4>
                  {builderError && (
                    <span role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                      {builderError}
                    </span>
                  )}
                </div>

                {customItems.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#E6E3DD] dark:border-[#262A34] p-4 text-xs text-[#6B7280] dark:text-[#9CA3AF] text-center">
                    Pick exercises from the library selector below to add them to this workout.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {customItems.map((item, idx) => {
                      const ex = findCatalogExerciseById(item.exerciseId);
                      if (!ex) return null;
                      return (
                        <div
                          key={`${item.exerciseId}-${idx}`}
                          className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-3 flex flex-col sm:flex-row sm:items-center gap-3"
                        >
                          <div className="w-20 shrink-0">
                            <ExerciseIllustration
                              exerciseId={ex.id}
                              exerciseName={ex.name}
                              primaryMuscles={ex.primaryMuscles}
                              secondaryMuscles={ex.secondaryMuscles}
                              thumbnail
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold truncate">
                              {idx + 1}. {ex.name}
                            </div>
                            <div className="grid grid-cols-4 gap-2 mt-2">
                              <div>
                                <label className="block text-[10px] text-[#6B7280]">Sets</label>
                                <input
                                  type="number"
                                  min="1"
                                  max="10"
                                  value={item.sets}
                                  onChange={(e) =>
                                    updateBuilderItem(idx, { sets: Number(e.target.value) })
                                  }
                                  className="w-full rounded-lg border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-2 py-1 text-xs font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-[#6B7280]">
                                  Min ({ex.repUnit})
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  max="120"
                                  value={item.repMin}
                                  onChange={(e) =>
                                    updateBuilderItem(idx, { repMin: Number(e.target.value) })
                                  }
                                  className="w-full rounded-lg border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-2 py-1 text-xs font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-[#6B7280]">
                                  Max ({ex.repUnit})
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  max="120"
                                  value={item.repMax}
                                  onChange={(e) =>
                                    updateBuilderItem(idx, { repMax: Number(e.target.value) })
                                  }
                                  className="w-full rounded-lg border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-2 py-1 text-xs font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-[#6B7280]">Rest (s)</label>
                                <input
                                  type="number"
                                  min="15"
                                  max="300"
                                  step="15"
                                  value={item.restSeconds}
                                  onChange={(e) =>
                                    updateBuilderItem(idx, { restSeconds: Number(e.target.value) })
                                  }
                                  className="w-full rounded-lg border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-2 py-1 text-xs font-mono"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                            <button
                              type="button"
                              aria-label={`Move ${ex.name} up`}
                              disabled={idx === 0}
                              onClick={() => moveBuilderItem(idx, -1)}
                              className="p-2 rounded-lg border border-[#E6E3DD] dark:border-[#262A34] disabled:opacity-40"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Move ${ex.name} down`}
                              disabled={idx === customItems.length - 1}
                              onClick={() => moveBuilderItem(idx, 1)}
                              className="p-2 rounded-lg border border-[#E6E3DD] dark:border-[#262A34] disabled:opacity-40"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${ex.name}`}
                              onClick={() => removeBuilderItem(idx)}
                              className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Exercise Picker */}
              <div className="space-y-3 pt-2 border-t border-[#E6E3DD] dark:border-[#262A34]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="search"
                    placeholder="Filter exercises to add…"
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-xs min-h-[38px]"
                  />
                  <select
                    aria-label="Filter custom builder picker by muscle"
                    value={pickerMuscle}
                    onChange={(e) => setPickerMuscle(e.target.value as MuscleGroup | 'all')}
                    className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-xs min-h-[38px]"
                  >
                    <option value="all">All Muscles</option>
                    {(Object.keys(MUSCLE_LABELS) as MuscleGroup[]).map((m) => (
                      <option key={m} value={m}>
                        {MUSCLE_LABELS[m]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="max-h-60 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
                  {filteredPickerExercises.map((ex) => (
                    <div
                      key={ex.id}
                      className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-2 flex items-center justify-between gap-2"
                    >
                      <div className="w-14 shrink-0">
                        <ExerciseIllustration
                          exerciseId={ex.id}
                          exerciseName={ex.name}
                          primaryMuscles={ex.primaryMuscles}
                          secondaryMuscles={ex.secondaryMuscles}
                          thumbnail
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold truncate">{ex.name}</div>
                        <div className="text-[10px] text-[#6B7280] dark:text-[#9CA3AF] truncate">
                          {ex.equipment}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => addExerciseToBuilder(ex.id)}
                        className="rounded-lg bg-[#2E6F5E] text-white px-2.5 py-1.5 text-[11px] font-semibold shrink-0 hover:bg-[#24594B]"
                      >
                        + Add
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBuilderOpen(false)}
                  className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-2.5 text-xs font-semibold min-h-[42px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#2E6F5E] text-white px-5 py-2.5 text-xs font-semibold hover:bg-[#24594B] min-h-[42px]"
                >
                  {editingPlanId ? 'Save Changes' : 'Save Custom Workout'}
                </button>
              </div>
            </form>
          )}

          {/* Saved Custom Workouts List */}
          {data.customWorkouts.length === 0 && !isBuilderOpen ? (
            <div className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-8 text-center space-y-2">
              <p className="text-sm font-medium">No custom workouts created yet.</p>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                Tap &ldquo;Create Custom Workout&rdquo; to assemble your own illustrated session from all {allLibraryExercises.length} exercises.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.customWorkouts.map((cw) => (
                <article
                  key={cw.id}
                  className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        Custom Routine · {cw.exercises.length} exercises
                      </div>
                      <h3 className="text-base font-bold">{cw.title}</h3>
                      <p className="text-xs text-[#525866] dark:text-[#A1A7B3]">{cw.focus}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditBuilder(cw)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-medium min-h-[40px]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${cw.title}`}
                        onClick={() => deleteCustomWorkout(cw.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 min-h-[40px]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => startCustomWorkout(cw.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2E6F5E] text-white px-4 py-2 text-xs font-semibold hover:bg-[#24594B] min-h-[40px]"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Start Workout
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {cw.exercises.map((item, idx) => {
                      const ex = findCatalogExerciseById(item.exerciseId);
                      if (!ex) return null;
                      return (
                        <div
                          key={`${item.exerciseId}-${idx}`}
                          className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-2.5 flex items-center gap-3"
                        >
                          <div className="w-20 shrink-0">
                            <ExerciseIllustration
                              exerciseId={ex.id}
                              exerciseName={ex.name}
                              primaryMuscles={ex.primaryMuscles}
                              secondaryMuscles={ex.secondaryMuscles}
                              thumbnail
                            />
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openExerciseDetail(ex.id)}
                              className="text-left text-xs font-bold hover:text-[#2E6F5E] dark:hover:text-[#4BA38B] leading-snug"
                            >
                              {ex.name}
                            </button>
                            <div className="text-[11px] font-mono text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                              {item.sets} ×{' '}
                              {item.repMin === item.repMax
                                ? item.repMin
                                : `${item.repMin}–${item.repMax}`}{' '}
                              {ex.repUnit} · Rest {item.restSeconds}s
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
