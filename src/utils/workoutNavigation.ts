import type { ActiveWorkoutDraft, SessionExerciseLog } from '../types/fitness';

export type ExerciseProgressStatus = 'skipped' | 'done' | 'in_progress' | 'not_started';

export interface ExerciseProgress {
  status: ExerciseProgressStatus;
  doneSets: number;
  totalSets: number;
}

export function getExerciseProgress(ex: SessionExerciseLog): ExerciseProgress {
  const totalSets = ex.sets.length;
  const doneSets = ex.sets.filter((s) => s.completed).length;
  let status: ExerciseProgressStatus;
  if (ex.skipped) status = 'skipped';
  else if (totalSets > 0 && doneSets === totalSets) status = 'done';
  else if (doneSets > 0) status = 'in_progress';
  else status = 'not_started';
  return { status, doneSets, totalSets };
}

/**
 * Move the workout to any exercise, in any order.
 * - A skipped exercise is restored (so a skip is never permanent).
 * - Lands on the first set that is not done yet (or the first set when everything is done).
 * - Ends any running rest, because the rest belonged to the previous exercise.
 * - Logged sets are never changed.
 */
export function jumpToExercise(draft: ActiveWorkoutDraft, targetIdx: number): ActiveWorkoutDraft {
  const exercises = draft.session.exercises;
  if (targetIdx < 0 || targetIdx >= exercises.length) return draft;

  const nextExercises = exercises.map((ex, i) =>
    i === targetIdx && ex.skipped ? { ...ex, skipped: false } : ex,
  );
  const target = nextExercises[targetIdx];
  const firstUndone = target.sets.findIndex((s) => !s.completed);

  return {
    ...draft,
    session: { ...draft.session, exercises: nextExercises },
    currentExerciseIdx: targetIdx,
    currentSetIdx: firstUndone === -1 ? 0 : firstUndone,
    isResting: false,
    restRemainingSec: 0,
    lastTickAt: Date.now(),
  };
}
