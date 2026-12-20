import test from 'node:test';
import assert from 'node:assert/strict';
import type { WaterLogEntry, WorkoutSession } from '../types/fitness';
import {
  summarizeWaterWeek,
  summarizeWorkoutDay,
  summarizeWorkoutWeek,
  waterDayStatus,
  waterPercent,
} from './trainingCalendar';

const w = (date: string, amountMl: number, id = `${date}-${amountMl}`): WaterLogEntry => ({
  id,
  date,
  time: '10:00',
  amountMl,
});

test('water status: none / low / good, percent not capped', () => {
  assert.equal(waterDayStatus(0, 2000), 'none');
  assert.equal(waterDayStatus(1000, 2000), 'low');
  assert.equal(waterDayStatus(1400, 2000), 'good'); // exactly 70%
  assert.equal(waterDayStatus(1399, 2000), 'low');
  assert.equal(waterPercent(2600, 2000), 130);
  assert.equal(waterDayStatus(2600, 2000), 'good');
  assert.equal(waterPercent(500, 0), 0);
});

test('water week summary is Monday-first with totals', () => {
  // 2026-12-17 is a Thursday; week = Mon 14 .. Sun 20
  const logs = [w('2026-12-13', 9999), w('2026-12-14', 2000), w('2026-12-15', 1000, 'a'), w('2026-12-15', 1600, 'b'), w('2026-12-21', 500)];
  const s = summarizeWaterWeek(logs, { waterTargetMl: 2000 }, '2026-12-17');
  assert.equal(s.weekStart, '2026-12-14');
  assert.equal(s.weekEnd, '2026-12-20');
  assert.equal(s.days.length, 7);
  assert.equal(s.totalMl, 4600);
  assert.equal(s.loggedDays, 2);
  assert.equal(s.averageMlPerLoggedDay, 2300);
  assert.equal(s.daysReachedTarget, 2);
  assert.equal(s.weeklyTargetMl, 14000);
  assert.equal(s.percentOfWeeklyTarget, 33);
  assert.equal(s.days[1].percent, 130);
  assert.equal(s.days[6].status, 'none');
});

const session = (over: Partial<WorkoutSession>): WorkoutSession => ({
  id: 's',
  date: '2026-12-15',
  day: 'Tuesday',
  workoutTitle: 'Push',
  startedAt: '2026-12-15T10:00:00',
  elapsedSeconds: 3600,
  status: 'completed',
  exercises: [
    {
      exerciseId: 'bench',
      exerciseName: 'Bench',
      category: 'Chest',
      restSeconds: 90,
      repUnit: 'reps',
      skipped: false,
      sets: [
        { setNumber: 1, targetReps: 10, reps: 10, weightKg: 50, completed: true },
        { setNumber: 1, targetReps: 10, reps: 8, weightKg: 50, completed: true },
        { setNumber: 1, targetReps: 10, reps: 0, weightKg: 50, completed: false },
      ],
    },
    {
      exerciseId: 'plank',
      exerciseName: 'Plank',
      category: 'Core',
      restSeconds: 60,
      repUnit: 'sec',
      skipped: false,
      sets: [{ setNumber: 1, targetReps: 60, reps: 60, weightKg: 0, completed: true }],
    },
    {
      exerciseId: 'fly',
      exerciseName: 'Fly',
      category: 'Chest',
      restSeconds: 60,
      repUnit: 'reps',
      skipped: true,
      sets: [{ setNumber: 1, targetReps: 12, reps: 12, weightKg: 10, completed: true }],
    },
  ],
  ...over,
} as WorkoutSession);

test('workout day summary: sets, exercises, volume (reps only), duration', () => {
  const d = summarizeWorkoutDay([session({})], '2026-12-15');
  assert.equal(d.status, 'done');
  assert.equal(d.setsDone, 3);
  assert.equal(d.setsTotal, 4);
  assert.equal(d.exercisesDone, 1);
  assert.equal(d.volumeKg, 900);
  assert.equal(d.durationMinutes, 60);
  assert.equal(d.exercises[2].skipped, true);
  assert.equal(d.title, 'Push');
});

test('workout day status: none / partial / cancelled ignored', () => {
  assert.equal(summarizeWorkoutDay([], '2026-12-15').status, 'none');
  assert.equal(summarizeWorkoutDay([session({ status: 'in_progress' })], '2026-12-15').status, 'partial');
  assert.equal(summarizeWorkoutDay([session({ status: 'cancelled' })], '2026-12-15').status, 'none');
  assert.equal(summarizeWorkoutDay([session({})], '2026-12-16').status, 'none');
});

test('workout week summary', () => {
  const sessions = [
    session({ id: 'a', date: '2026-12-14' }),
    session({ id: 'b', date: '2026-12-16' }),
    session({ id: 'c', date: '2026-12-18', status: 'in_progress' }),
    session({ id: 'd', date: '2026-12-13' }),
  ];
  const s = summarizeWorkoutWeek(sessions, { weeklyTrainingDays: 4 }, '2026-12-17');
  assert.equal(s.weekStart, '2026-12-14');
  assert.equal(s.sessionsCompleted, 2);
  assert.equal(s.daysTrained, 3);
  assert.equal(s.setsDone, 9);
  assert.equal(s.volumeKg, 2700);
  assert.equal(s.totalMinutes, 180);
  assert.equal(s.plannedSessions, 4);
});
