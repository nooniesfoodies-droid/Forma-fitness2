import React, { useEffect } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Dumbbell,
  ShieldCheck,
  Wind,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  findCatalogExerciseById,
  getSameMuscleAlternatives,
  MUSCLE_LABELS,
} from '../utils/exerciseLibrary';
import { ExerciseIllustration } from './ExerciseIllustration';

export const ExerciseDetailModal: React.FC = () => {
  const { inspectedExerciseId, closeExerciseDetail, openExerciseDetail } = useApp();

  useEffect(() => {
    if (!inspectedExerciseId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeExerciseDetail();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectedExerciseId, closeExerciseDetail]);

  if (!inspectedExerciseId) return null;

  const exercise = findCatalogExerciseById(inspectedExerciseId);
  if (!exercise) return null;

  const sameMuscleAlts = getSameMuscleAlternatives(exercise.id);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B0D10]/92 flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
      onClick={closeExerciseDetail}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${exercise.name} full anatomical guide`}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#171A21] border border-[#E6E3DD] dark:border-[#262A34] shadow-2xl text-[#18191B] dark:text-[#F3F4F6]"
      >
        {/* Sticky Top Header with clear X close in upper-right corner */}
        <div className="sticky top-0 z-20 flex items-start justify-between gap-3 bg-white/95 dark:bg-[#171A21]/95 border-b border-[#E6E3DD] dark:border-[#262A34] px-5 py-4">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2E6F5E] dark:text-[#4BA38B]">
              {exercise.category} · {exercise.day ? `${exercise.day} (${exercise.workoutTitle})` : 'Exercise library'}
              {exercise.isAlternative ? ' · Alternative Variation' : ''}
            </div>
            <h2 className="text-lg sm:text-xl font-bold leading-snug mt-0.5">
              {exercise.name}
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 flex items-center gap-1.5">
              <Dumbbell className="w-3.5 h-3.5 shrink-0" />
              <span>Equipment: {exercise.equipment}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={closeExerciseDetail}
            aria-label="Close exercise guide"
            className="min-h-[44px] min-w-[44px] shrink-0 rounded-full border border-[#E6E3DD] dark:border-[#2E3440] bg-[#FAF9F7] dark:bg-[#0F1115] flex items-center justify-center text-[#18191B] dark:text-white hover:bg-[#EFECE6] dark:hover:bg-[#262A34] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Enlarged Female Anatomical Diagram */}
          <ExerciseIllustration
            exerciseId={exercise.id}
            exerciseName={exercise.name}
            primaryMuscles={exercise.primaryMuscles}
            secondaryMuscles={exercise.secondaryMuscles}
            interactive={false}
          />

          {/* Prescription Summary Strip */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3">
              <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Sets &amp; Reps</div>
              <div className="text-sm font-bold font-mono mt-0.5">
                {exercise.sets} ×{' '}
                {exercise.repMin === exercise.repMax
                  ? exercise.repMin
                  : `${exercise.repMin}–${exercise.repMax}`}{' '}
                {exercise.repUnit}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3">
              <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Starting Load</div>
              <div className="text-sm font-bold font-mono mt-0.5">
                {exercise.recommendedWeightKg > 0
                  ? `${exercise.recommendedWeightKg} kg`
                  : exercise.category === 'cardio' ||
                    exercise.equipment.toLowerCase().includes('bodyweight')
                  ? 'Bodyweight'
                  : 'Choose ~3–4 RIR'}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3">
              <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Rest Timer</div>
              <div className="text-sm font-bold font-mono mt-0.5">
                {exercise.restSeconds} sec
              </div>
            </div>
          </div>

          {/* Primary & Secondary Muscles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3.5 space-y-1.5">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#C92A2A]" aria-hidden="true" />
                Primary Target Muscles
              </div>
              <p className="text-xs text-[#525866] dark:text-[#A1A7B3]">
                {exercise.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3.5 space-y-1.5">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#E87E6B]" aria-hidden="true" />
                Secondary Support Muscles
              </div>
              <p className="text-xs text-[#525866] dark:text-[#A1A7B3]">
                {exercise.secondaryMuscles.length > 0
                  ? exercise.secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')
                  : 'None major'}
              </p>
            </div>
          </div>

          {/* Step-by-Step Execution & Breathing */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] p-4 space-y-2">
              <h3 className="text-sm font-semibold">Step-by-Step Execution</h3>
              <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#525866] dark:text-[#A1A7B3] leading-relaxed">
                {exercise.instructions.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </section>

            <div className="space-y-4">
              <section className="rounded-2xl border border-[#2E6F5E]/30 bg-[#2E6F5E]/5 dark:bg-[#4BA38B]/10 p-4 space-y-1.5">
                <h3 className="text-sm font-semibold flex items-center gap-1.5 text-[#2E6F5E] dark:text-[#4BA38B]">
                  <Wind className="w-4 h-4 shrink-0" />
                  Breathing Technique
                </h3>
                <p className="text-xs text-[#525866] dark:text-[#D1D5DB] leading-relaxed">
                  {exercise.breathing}
                </p>
              </section>

              <section className="rounded-2xl border border-[#C98A55]/35 bg-[#C98A55]/8 p-4 space-y-1.5">
                <h3 className="text-sm font-semibold flex items-center gap-1.5 text-[#9A5B25] dark:text-[#F0B984]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Common Mistakes to Avoid
                </h3>
                <ul className="list-disc list-inside space-y-1 text-xs text-[#525866] dark:text-[#D1D5DB] leading-relaxed">
                  {exercise.commonMistakes.map((mistake, i) => (
                    <li key={i}>{mistake}</li>
                  ))}
                </ul>
              </section>
            </div>
          </div>

          {/* Safety & Technique Tips */}
          {exercise.safetyTips.length > 0 && (
            <section className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-4 space-y-1.5">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
                Useful Technique &amp; Safety Tips
              </h3>
              <ul className="list-disc list-inside space-y-1 text-xs text-[#525866] dark:text-[#A1A7B3] leading-relaxed">
                {exercise.safetyTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Alternative Exercises Targeting the Same Muscle Groups */}
          {sameMuscleAlts.length > 0 && (
            <section className="space-y-3 pt-1 border-t border-[#E6E3DD] dark:border-[#262A34]">
              <div className="flex items-center gap-1.5 text-sm font-semibold">
                <ArrowRightLeft className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
                Alternative Exercises (Same Muscle Group)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sameMuscleAlts.map((alt) => (
                  <button
                    key={alt.id}
                    type="button"
                    onClick={() => openExerciseDetail(alt.id)}
                    className="flex items-center gap-3 rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-2.5 text-left hover:border-[#2E6F5E] dark:hover:border-[#4BA38B] transition-colors"
                  >
                    <div className="w-24 shrink-0">
                      <ExerciseIllustration
                        exerciseId={alt.id}
                        exerciseName={alt.name}
                        primaryMuscles={alt.primaryMuscles}
                        secondaryMuscles={alt.secondaryMuscles}
                        thumbnail
                        interactive={false}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-snug">{alt.name}</div>
                      <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] truncate mt-0.5">
                        {alt.equipment}
                      </div>
                      <div className="text-[11px] font-semibold text-[#2E6F5E] dark:text-[#4BA38B] mt-1">
                        View Guide →
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
