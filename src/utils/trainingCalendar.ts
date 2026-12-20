import type { UserProfile, WaterLogEntry, WorkoutSession } from '../types/fitness';
import { addDaysISO, getMondayOfWeekISO } from './calculations';

/* ---------------------------------- Water ---------------------------------- */

export type WaterDayStatus = 'none' | 'low' | 'good';

/** Real percentage of the daily target (not capped, so 1950/1500 ml = 130). */
export function waterPercent(consumedMl: number, targetMl: number): number {
  return targetMl > 0 ? Math.round((consumedMl / targetMl) * 100) : 0;
}

export function waterDayStatus(consumedMl: number, targetMl: number): WaterDayStatus {
  if (consumedMl <= 0) return 'none';
  return targetMl > 0 && consumedMl / targetMl >= 0.7 ? 'good' : 'low';
}

export interface WaterWeekDay {
  date: string;
  consumedMl: number;
  percent: number;
  status: WaterDayStatus;
}

export interface WaterWeekSummary {
  weekStart: string;
  weekEnd: string; // Sunday
  days: WaterWeekDay[];
  totalMl: number;
  loggedDays: number;
  averageMlPerLoggedDay: number;
  daysReachedTarget: number;
  weeklyTargetMl: number;
  percentOfWeeklyTarget: number;
}

export function summarizeWaterWeek(
  waterLogs: WaterLogEntry[],
  profile: Pick<UserProfile, 'waterTargetMl'>,
  anyDateInWeekIso: string,
): WaterWeekSummary {
  const weekStart = getMondayOfWeekISO(anyDateInWeekIso);
  const target = profile.waterTargetMl;
  const days: WaterWeekDay[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDaysISO(weekStart, i);
    const consumedMl = waterLogs.filter((w) => w.date === date).reduce((s, w) => s + w.amountMl, 0);
    days.push({
      date,
      consumedMl,
      percent: waterPercent(consumedMl, target),
      status: waterDayStatus(consumedMl, target),
    });
  }
  const logged = days.filter((d) => d.consumedMl > 0);
  const totalMl = days.reduce((s, d) => s + d.consumedMl, 0);
  const weeklyTargetMl = target * 7;
  return {
    weekStart,
    weekEnd: days[6].date,
    days,
    totalMl,
    loggedDays: logged.length,
    averageMlPerLoggedDay: logged.length > 0 ? Math.round(totalMl / logged.length) : 0,
    daysReachedTarget: days.filter((d) => target > 0 && d.consumedMl >= target).length,
    weeklyTargetMl,
    percentOfWeeklyTarget: waterPercent(totalMl, weeklyTargetMl),
  };
}

/* -------------------------------- Workouts --------------------------------- */

export type WorkoutDayStatus = 'none' | 'partial' | 'done';

export interface WorkoutExerciseSummary {
  exerciseId: string;
  name: string;
  setsDone: number;
  setsTotal: number;
  skipped: boolean;
}

export interface WorkoutDaySummary {
  date: string;
  status: WorkoutDayStatus;
  sessions: WorkoutSession[];
  title: string;
  setsDone: number;
  setsTotal: number;
  exercisesDone: number;
  exercisesTotal: number;
  volumeKg: number;
  durationMinutes: number;
  exercises: WorkoutExerciseSummary[];
}

export function summarizeWorkoutDay(sessions: WorkoutSession[], date: string): WorkoutDaySummary {
  // Cancelled sessions do not count as training.
  const list = sessions.filter((s) => s.date === date && s.status !== 'cancelled');
  let setsDone = 0;
  let setsTotal = 0;
  let exercisesDone = 0;
  let volumeKg = 0;
  let seconds = 0;
  const exercises: WorkoutExerciseSummary[] = [];
  for (const s of list) {
    seconds += s.elapsedSeconds || 0;
    for (const ex of s.exercises) {
      const done = ex.sets.filter((x) => x.completed);
      const setsDoneHere = ex.skipped ? 0 : done.length;
      setsDone += setsDoneHere;
      setsTotal += ex.skipped ? 0 : ex.sets.length;
      if (!ex.skipped && ex.sets.length > 0 && done.length === ex.sets.length) exercisesDone++;
      if (ex.repUnit === 'reps' && !ex.skipped) {
        volumeKg += done.reduce((v, x) => v + x.weightKg * x.reps, 0);
      }
      exercises.push({
        exerciseId: ex.exerciseId,
        name: ex.exerciseName,
        setsDone: setsDoneHere,
        setsTotal: ex.sets.length,
        skipped: ex.skipped,
      });
    }
  }
  let status: WorkoutDayStatus = 'none';
  if (list.length > 0) {
    const allCompleted = list.every((s) => s.status === 'completed');
    const allSetsDone = setsTotal === 0 || setsDone >= setsTotal;
    status = allCompleted && allSetsDone ? 'done' : 'partial';
    // A completed session counts as done even when some sets were skipped.
    if (allCompleted) status = 'done';
  }
  return {
    date,
    status,
    sessions: list,
    title: list.map((s) => s.workoutTitle).join(' + '),
    setsDone,
    setsTotal,
    exercisesDone,
    exercisesTotal: exercises.length,
    volumeKg: Math.round(volumeKg),
    durationMinutes: Math.round(seconds / 60),
    exercises,
  };
}

export interface WorkoutWeekSummary {
  weekStart: string;
  weekEnd: string;
  days: WorkoutDaySummary[];
  sessionsCompleted: number;
  daysTrained: number;
  setsDone: number;
  volumeKg: number;
  totalMinutes: number;
  plannedSessions: number;
}

export function summarizeWorkoutWeek(
  sessions: WorkoutSession[],
  profile: Pick<UserProfile, 'weeklyTrainingDays'>,
  anyDateInWeekIso: string,
): WorkoutWeekSummary {
  const weekStart = getMondayOfWeekISO(anyDateInWeekIso);
  const days: WorkoutDaySummary[] = [];
  for (let i = 0; i < 7; i++) days.push(summarizeWorkoutDay(sessions, addDaysISO(weekStart, i)));
  return {
    weekStart,
    weekEnd: days[6].date,
    days,
    sessionsCompleted: days.reduce((n, d) => n + d.sessions.filter((s) => s.status === 'completed').length, 0),
    daysTrained: days.filter((d) => d.status !== 'none').length,
    setsDone: days.reduce((n, d) => n + d.setsDone, 0),
    volumeKg: days.reduce((n, d) => n + d.volumeKg, 0),
    totalMinutes: days.reduce((n, d) => n + d.durationMinutes, 0),
    plannedSessions: Math.max(0, Math.round(profile.weeklyTrainingDays || 0)),
  };
}
