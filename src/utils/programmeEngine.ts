import type {
  DayOfWeek,
  ExerciseDefinition,
  RecoveryCheckInLog,
  SessionExerciseLog,
  WorkoutDayPlan,
  WorkoutSession,
} from '../types/fitness';
import { EVEN_WEEK_VARIATION } from '../data/exerciseRotation';
import { daysBetweenISO, round1 } from './calculations';
import { findCatalogExerciseById } from './exerciseLibrary';

export interface ProgrammePhaseInfo {
  weekNumber: number; // 1..26+
  phaseName: string;
  targetRirRange: string;
  targetRirDefault: number;
  isIntroPhase: boolean; // Weeks 1-2: full volume, slightly higher RIR
  isScheduledDeload: boolean; // Weeks 6, 12, 18, 24
  isFatigueDeload: boolean;
  isDeloadWeek: boolean;
  setCap: number | null;
  guidanceNote: string;
}

export interface ProgressionCandidate {
  exerciseId: string;
  exerciseName: string;
  currentWeightKg: number;
  suggestedWeightKg: number;
  incrementKg: number;
  reason: string;
}

const DELOAD_WEEKS = new Set([6, 12, 18, 24]);

export function getProgrammeWeekNumber(startDateIso: string, targetDateIso: string): number {
  const diffDays = Math.max(0, daysBetweenISO(startDateIso, targetDateIso));
  return Math.floor(diffDays / 7) + 1;
}

export function isRecoveryFatigueTriggered(recoveryLogs: RecoveryCheckInLog[], todayIso: string): boolean {
  const recent = [...recoveryLogs]
    .filter((r) => r.date <= todayIso && daysBetweenISO(r.date, todayIso) <= 6)
    .sort((a, b) => b.date.localeCompare(a.date));
  if (recent.length < 2) return false;
  const lastTwo = recent.slice(0, 2);
  const lowEnergyBoth = lastTwo.every((r) => r.energy <= 2);
  const highSorenessBoth = lastTwo.every((r) => r.soreness >= 4);
  const poorSleepBoth = lastTwo.every((r) => r.sleepHours > 0 && r.sleepHours < 6);
  return (lowEnergyBoth && highSorenessBoth) || (lowEnergyBoth && poorSleepBoth);
}

export function getProgrammePhaseInfo(
  startDateIso: string,
  targetDateIso: string,
  recoveryLogs: RecoveryCheckInLog[] = [],
  manualDeloadOverride = false,
): ProgrammePhaseInfo {
  const weekNumber = getProgrammeWeekNumber(startDateIso, targetDateIso);
  const isScheduledDeload = DELOAD_WEEKS.has(weekNumber);
  const isFatigueDeload = isRecoveryFatigueTriggered(recoveryLogs, targetDateIso);
  const isDeloadWeek = isScheduledDeload || isFatigueDeload || manualDeloadOverride;
  const isIntroPhase = weekNumber <= 2;

  if (isDeloadWeek) {
    return {
      weekNumber,
      phaseName: isScheduledDeload ? `Week ${weekNumber} · Scheduled Deload` : `Week ${weekNumber} · Recovery Deload`,
      targetRirRange: '4–5 RIR (Light)',
      targetRirDefault: 4,
      isIntroPhase,
      isScheduledDeload,
      isFatigueDeload,
      isDeloadWeek: true,
      setCap: 2,
      guidanceNote:
        'Deload week: trim strength sets by ~35% (max 2 working sets per lift) and stay 4–5 reps shy of failure to clear fatigue. Deload sessions never trigger load bumps.',
    };
  }

  if (isIntroPhase) {
    return {
      weekNumber,
      phaseName: `Week ${weekNumber} · Build-In (full volume)`,
      targetRirRange: '2–3 RIR',
      targetRirDefault: 2,
      isIntroPhase: true,
      isScheduledDeload: false,
      isFatigueDeload: false,
      isDeloadWeek: false,
      setCap: null,
      guidanceNote:
        'Full prescribed working sets from day one (e.g. 3 × 6–8 on heavy lifts). Stop each set 2–3 reps before failure, log your weights, and add reps before adding load.',
    };
  }

  if (weekNumber <= 8) {
    return {
      weekNumber,
      phaseName: `Week ${weekNumber} · Base Hypertrophy (Weeks 3–8)`,
      targetRirRange: '2–3 RIR',
      targetRirDefault: 2,
      isIntroPhase: false,
      isScheduledDeload: false,
      isFatigueDeload: false,
      isDeloadWeek: false,
      setCap: null,
      guidanceNote:
        'Full prescribed working sets at 2–3 RIR. Add reps within the target range before confirming a weight bump.',
    };
  }

  if (weekNumber <= 17) {
    return {
      weekNumber,
      phaseName: `Week ${weekNumber} · Progressive Overload (Weeks 9–17)`,
      targetRirRange: '1–2 RIR',
      targetRirDefault: 2,
      isIntroPhase: false,
      isScheduledDeload: false,
      isFatigueDeload: false,
      isDeloadWeek: false,
      setCap: null,
      guidanceNote:
        'Push working sets closer to 1–2 RIR with crisp tempo and controlled eccentrics.',
    };
  }

  return {
    weekNumber,
    phaseName: `Week ${weekNumber} · Consolidation & Recomp (Weeks 18–26)`,
    targetRirRange: '1–2 RIR',
    targetRirDefault: 1,
    isIntroPhase: false,
    isScheduledDeload: false,
    isFatigueDeload: false,
    isDeloadWeek: false,
    setCap: null,
    guidanceNote:
      'Maintain high tension at 1–2 RIR across compound & isolation lifts to protect lean muscle while completing the 26-week recomposition.',
  };
}

export function getEffectiveSetsForExercise(
  exercise: ExerciseDefinition,
  phase: ProgrammePhaseInfo,
): number {
  if (exercise.category === 'cardio') return exercise.sets;
  if (phase.isDeloadWeek) {
    return Math.max(1, Math.min(2, Math.ceil(exercise.sets * 0.67)));
  }
  if (phase.setCap !== null) {
    return Math.min(exercise.sets, phase.setCap);
  }
  return exercise.sets;
}

export function getEffectiveWeightForExercise(
  exercise: ExerciseDefinition,
  lastSessionLog: SessionExerciseLog | null,
  confirmedWeightOverride?: number,
  isDeload = false,
): number {
  if (exercise.category === 'cardio') return 0;
  let base = 0;
  if (typeof confirmedWeightOverride === 'number' && confirmedWeightOverride >= 0) {
    base = confirmedWeightOverride;
  } else if (lastSessionLog && !lastSessionLog.skipped) {
    const completed = lastSessionLog.sets.filter((s) => s.completed);
    if (completed.length > 0) {
      base = Math.max(...completed.map((s) => s.weightKg));
    }
  } else {
    base = exercise.recommendedWeightKg; // 0 on Day 1
  }
  if (isDeload && base > 0) {
    return round1(Math.max(0, base * 0.85));
  }
  return round1(base);
}

/**
 * Confirmation-gated progression check:
 * Never silently bumps weight; returns a prompt if the user hit the top of the rep range
 * across all prescribed sets in a non-deload session at manageable RIR.
 */
export function evaluateProgressionCandidate(
  exercise: ExerciseDefinition,
  lastSession: WorkoutSession | null,
  lastExerciseLog: SessionExerciseLog | null,
  isDeloadWeekNow: boolean,
): ProgressionCandidate | null {
  if (
    isDeloadWeekNow ||
    !lastSession ||
    lastSession.isDeload ||
    !lastExerciseLog ||
    lastExerciseLog.skipped ||
    exercise.repUnit !== 'reps' ||
    exercise.incrementKg <= 0
  ) {
    return null;
  }

  const completed = lastExerciseLog.sets.filter((s) => s.completed);
  if (completed.length === 0) return null;

  const maxWeight = Math.max(...completed.map((s) => s.weightKg));
  if (maxWeight <= 0) return null; // User hasn't recorded a working load yet

  const requiredSets = Math.min(exercise.sets, completed.length);
  if (completed.length < requiredSets) return null;

  const allAtTop = completed.every((s) => s.reps >= exercise.repMax && s.weightKg >= maxWeight);
  if (!allAtTop) return null;

  // Check if RIR was logged: require RIR >= 1 (comfortable reps left) or unlogged
  const loggedRirs = completed.map((s) => s.rir).filter((r): r is number => typeof r === 'number');
  if (loggedRirs.length > 0 && Math.min(...loggedRirs) === 0) {
    return null; // 0 RIR grind: repeat same weight once more before bumping
  }

  const suggestedWeightKg = round1(maxWeight + exercise.incrementKg);
  return {
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    currentWeightKg: maxWeight,
    suggestedWeightKg,
    incrementKg: exercise.incrementKg,
    reason: `You completed ${exercise.repMax} reps across all ${completed.length} sets at ${maxWeight} kg.`,
  };
}

/** Swap in this week's variation (even weeks) keeping the slot's sets, reps and rest. */
export function applyWeeklyVariation(exercise: ExerciseDefinition, weekNumber: number): ExerciseDefinition {
  if (weekNumber % 2 !== 0) return exercise;
  const variantId = EVEN_WEEK_VARIATION[exercise.id];
  const v = variantId ? findCatalogExerciseById(variantId) : undefined;
  if (!v || v.category === 'cardio') return exercise;
  return {
    ...exercise,
    id: v.id,
    name: v.name,
    equipment: v.equipment,
    primaryMuscles: v.primaryMuscles,
    secondaryMuscles: v.secondaryMuscles,
    poseKey: v.poseKey,
    repUnit: v.repUnit,
    recommendedWeightKg: v.recommendedWeightKg,
    incrementKg: v.incrementKg,
    instructions: v.instructions,
    breathing: v.breathing,
    commonMistakes: v.commonMistakes,
    safetyTips: v.safetyTips,
    alternatives: [],
    ...(v.repUnit !== exercise.repUnit ? { repMin: v.repMin, repMax: v.repMax } : {}),
  };
}

export function applyPhaseToWorkoutPlan(
  plan: WorkoutDayPlan,
  phase: ProgrammePhaseInfo,
): WorkoutDayPlan {
  if (plan.isRestDay) return plan;
  return {
    ...plan,
    exercises: plan.exercises.map((base) => {
      const ex = applyWeeklyVariation(base, phase.weekNumber);
      return { ...ex, sets: getEffectiveSetsForExercise(ex, phase) };
    }),
  };
}

export function getAvailableSwapDays(): DayOfWeek[] {
  return ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
}
