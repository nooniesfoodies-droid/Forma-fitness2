import assert from 'node:assert/strict';
import test from 'node:test';
import type { ActiveWorkoutDraft, LoggedSet, SessionExerciseLog } from '../types/fitness';
import { getExerciseProgress, jumpToExercise } from './workoutNavigation';

const set = (n: number, completed: boolean): LoggedSet => ({
  setNumber: n,
  targetReps: 10,
  reps: 10,
  weightKg: 20,
  completed,
});

const ex = (id: string, sets: boolean[], skipped = false): SessionExerciseLog => ({
  exerciseId: id,
  exerciseName: id,
  category: 'compound',
  restSeconds: 90,
  repUnit: 'reps',
  sets: sets.map((done, i) => set(i + 1, done)),
  skipped,
});

const draft = (exercises: SessionExerciseLog[], over: Partial<ActiveWorkoutDraft> = {}): ActiveWorkoutDraft => ({
  session: {
    id: 's1',
    date: '2026-12-15',
    day: 'Monday',
    workoutTitle: 'Test',
    startedAt: '2026-12-15T10:00:00Z',
    elapsedSeconds: 120,
    status: 'in_progress',
    exercises,
  },
  currentExerciseIdx: 0,
  currentSetIdx: 0,
  isPaused: false,
  restRemainingSec: 0,
  restTotalSec: 0,
  isResting: false,
  lastTickAt: 0,
  ...over,
});

test('getExerciseProgress reports skipped, done, in progress and not started', () => {
  assert.deepEqual(getExerciseProgress(ex('a', [true, true])), { status: 'done', doneSets: 2, totalSets: 2 });
  assert.equal(getExerciseProgress(ex('a', [true, false])).status, 'in_progress');
  assert.equal(getExerciseProgress(ex('a', [false, false])).status, 'not_started');
  assert.equal(getExerciseProgress(ex('a', [true, true], true)).status, 'skipped');
});

test('can start with any exercise, not just the first', () => {
  const d = draft([ex('a', [false, false]), ex('b', [false, false]), ex('c', [false, false])]);
  const next = jumpToExercise(d, 2);
  assert.equal(next.currentExerciseIdx, 2);
  assert.equal(next.currentSetIdx, 0);
});

test('lands on the first set that is not done yet', () => {
  const d = draft([ex('a', [false]), ex('b', [true, true, false, false])]);
  assert.equal(jumpToExercise(d, 1).currentSetIdx, 2);
});

test('lands on the first set when the exercise is already done', () => {
  const d = draft([ex('a', [false]), ex('b', [true, true])]);
  assert.equal(jumpToExercise(d, 1).currentSetIdx, 0);
});

test('jumping to a skipped exercise restores it', () => {
  const d = draft([ex('a', [false]), ex('b', [false, false], true)]);
  const next = jumpToExercise(d, 1);
  assert.equal(next.session.exercises[1].skipped, false);
  assert.equal(next.currentExerciseIdx, 1);
});

test('switching away ends a running rest and keeps every logged set', () => {
  const d = draft([ex('a', [true, false]), ex('b', [false])], {
    isResting: true,
    restRemainingSec: 45,
    restTotalSec: 90,
  });
  const next = jumpToExercise(d, 1);
  assert.equal(next.isResting, false);
  assert.equal(next.restRemainingSec, 0);
  assert.deepEqual(next.session.exercises[0].sets, d.session.exercises[0].sets);
  assert.equal(next.session.elapsedSeconds, 120); // workout clock untouched
});

test('going back to an unfinished exercise works', () => {
  const d = draft([ex('a', [true, false]), ex('b', [false])], { currentExerciseIdx: 1 });
  const next = jumpToExercise(d, 0);
  assert.equal(next.currentExerciseIdx, 0);
  assert.equal(next.currentSetIdx, 1);
});

test('an out-of-range target changes nothing', () => {
  const d = draft([ex('a', [false])]);
  assert.equal(jumpToExercise(d, 5), d);
  assert.equal(jumpToExercise(d, -1), d);
});
