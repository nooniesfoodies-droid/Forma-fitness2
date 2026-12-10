import React, { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Dumbbell, Flame, Play, RefreshCw } from 'lucide-react';
import { ExerciseIllustration } from '../components/ExerciseIllustration';
import { useApp } from '../context/AppContext';
import { WEEKLY_WORKOUT_SPLIT } from '../data/workoutProgram';
import type { DayOfWeek } from '../types/fitness';
import { getDayOfWeekFromISO, getProgressiveOverloadSuggestion } from '../utils/calculations';
import { ActiveWorkoutMode } from './ActiveWorkoutMode';

export const WorkoutView: React.FC = () => {
  const {
    data,
    selectedDate,
    isWorkoutActiveScreen,
    setIsWorkoutActiveScreen,
    startWorkout,
    swapExerciseInProgram,
    getLastExercisePerformance,
  } = useApp();

  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() =>
    getDayOfWeekFromISO(selectedDate),
  );
  const [expandedExId, setExpandedExId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedDay(getDayOfWeekFromISO(selectedDate));
  }, [selectedDate]);

  if (isWorkoutActiveScreen && data.activeWorkoutDraft) {
    return <ActiveWorkoutMode />;
  }

  const plan = WEEKLY_WORKOUT_SPLIT.find((p) => p.day === selectedDay) ?? WEEKLY_WORKOUT_SPLIT[0];
  const hasDraft = Boolean(data.activeWorkoutDraft);
  const completedToday = data.workoutSessions.find(
    (s) => s.date === selectedDate && s.status === 'completed' && s.day === selectedDay,
  );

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

      {/* 7-Day Split Selector */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {WEEKLY_WORKOUT_SPLIT.map((dayPlan) => {
          const active = dayPlan.day === selectedDay;
          return (
            <button
              key={dayPlan.day}
              type="button"
              onClick={() => setSelectedDay(dayPlan.day)}
              className={`px-3.5 py-2.5 rounded-xl border text-left transition-colors shrink-0 min-w-[112px] ${
                active
                  ? 'bg-[#2E6F5E] border-[#2E6F5E] text-white'
                  : 'bg-white dark:bg-[#171A21] border-[#E6E3DD] dark:border-[#262A34] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]'
              }`}
            >
              <div className={`text-[11px] font-medium ${active ? 'text-white/80' : 'text-[#6B7280] dark:text-[#9CA3AF]'}`}>
                {dayPlan.day.slice(0, 3)}
              </div>
              <div className="text-xs font-semibold truncate mt-0.5">{dayPlan.title}</div>
            </button>
          );
        })}
      </div>

      {/* Selected Day Header & Start CTA */}
      <section className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            {plan.day} · {plan.isRestDay ? 'Recovery' : `${plan.exercises.length} exercises · ~${plan.estimatedMinutes} min`}
          </div>
          <h2 className="text-xl font-bold">{plan.title}</h2>
          <p className="text-sm text-[#525866] dark:text-[#A1A7B3]">{plan.focus}</p>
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
              onClick={() => startWorkout(plan.day)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2E6F5E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#24594B] transition-colors min-h-[44px]"
            >
              <Play className="w-4 h-4" />
              {hasDraft ? 'Start New Session' : 'Start Workout'}
            </button>
          </div>
        )}
      </section>

      {/* Rest Day Card OR Exercise List */}
      {plan.isRestDay ? (
        <section className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-6 space-y-2">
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
            const prevPerf = getLastExercisePerformance(ex.id);
            const overload = getProgressiveOverloadSuggestion(ex, prevPerf);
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
                    <h3 className="text-base font-bold">
                      {activeAlt ? activeAlt.name : ex.name}
                    </h3>
                  </div>

                  <div className="text-xs font-mono tabular-nums text-[#525866] dark:text-[#A1A7B3] shrink-0">
                    {ex.sets} × {ex.repMin === ex.repMax ? ex.repMin : `${ex.repMin}–${ex.repMax}`}{' '}
                    {ex.repUnit} · {ex.recommendedWeightKg > 0 ? `${overload.suggestedWeightKg} kg` : 'Bodyweight'} · Rest {ex.restSeconds}s
                  </div>
                </div>

                <ExerciseIllustration
                  exerciseId={activeAlt?.id ?? ex.id}
                  exerciseName={activeAlt?.name ?? ex.name}
                  primaryMuscles={ex.primaryMuscles}
                  secondaryMuscles={ex.secondaryMuscles}
                />

                {/* Overload Summary + Expand / Swap Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="text-xs space-y-0.5">
                    <div className="font-mono text-[#6B7280] dark:text-[#9CA3AF]">
                      {overload.lastPerformanceText}
                    </div>
                    <div className="text-[#2E6F5E] dark:text-[#4BA38B] font-medium">
                      {overload.suggestionText}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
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
                      aria-expanded={isOpen}
                      onClick={() => setExpandedExId(isOpen ? null : ex.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-medium hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[40px]"
                    >
                      <Dumbbell className="w-3.5 h-3.5" />
                      Instructions
                      {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="pt-3 border-t border-[#E6E3DD] dark:border-[#262A34] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                    <div>
                      <h4 className="font-semibold mb-1.5">Form &amp; Execution</h4>
                      <ol className="list-decimal list-inside space-y-1 text-[#525866] dark:text-[#A1A7B3]">
                        {(activeAlt?.instructions ?? ex.instructions).map((step, sIdx) => (
                          <li key={sIdx}>{step}</li>
                        ))}
                      </ol>
                    </div>
                    <div>
                      <h4 className="font-semibold text-[#9A5B25] dark:text-[#F0B984] mb-1.5">
                        Common Technique Mistakes
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-[#525866] dark:text-[#A1A7B3]">
                        {(activeAlt?.commonMistakes ?? ex.commonMistakes).map((m, mIdx) => (
                          <li key={mIdx}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
