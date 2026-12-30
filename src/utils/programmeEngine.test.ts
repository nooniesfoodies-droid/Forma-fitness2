import test from 'node:test';
import assert from 'node:assert/strict';
import { WEEKLY_WORKOUT_SPLIT, resolveScheduledPlanForDay } from '../data/workoutProgram';
import type { RecoveryCheckInLog, SessionExerciseLog, WorkoutSession } from '../types/fitness';
import {
  applyPhaseToWorkoutPlan,
  evaluateProgressionCandidate,
  getEffectiveSetsForExercise,
  getEffectiveWeightForExercise,
  getProgrammePhaseInfo,
  getProgrammeWeekNumber,
  isRecoveryFatigueTriggered,
} from './programmeEngine';

test('getProgrammeWeekNumber and phase ranges cover all 26 weeks accurately', () => {
  assert.equal(getProgrammeWeekNumber('2026-11-01', '2026-11-01'), 1);
  assert.equal(getProgrammeWeekNumber('2026-11-01', '2026-11-10'), 2);
  assert.equal(getProgrammeWeekNumber('2026-11-01', '2026-11-15'), 3);

  // Weeks 1-2: full volume, 2-3 RIR
  const w1 = getProgrammePhaseInfo('2026-11-01', '2026-11-02');
  assert.equal(w1.isIntroPhase, true);
  assert.equal(w1.setCap, null);
  assert.equal(w1.targetRirRange, '2–3 RIR');
  assert.equal(w1.isDeloadWeek, false);

  // Weeks 3-8 Base Hypertrophy
  const w4 = getProgrammePhaseInfo('2026-11-01', '2026-11-24');
  assert.equal(w4.weekNumber, 4);
  assert.equal(w4.isIntroPhase, false);
  assert.equal(w4.setCap, null);
  assert.equal(w4.targetRirRange, '2–3 RIR');

  // Scheduled deload weeks: 6, 12, 18, 24
  const w6 = getProgrammePhaseInfo('2026-11-01', '2026-12-08');
  assert.equal(w6.weekNumber, 6);
  assert.equal(w6.isScheduledDeload, true);
  assert.equal(w6.isDeloadWeek, true);
  assert.equal(w6.targetRirRange, '4–5 RIR (Light)');

  // Weeks 9-17 Progressive Overload
  const w10 = getProgrammePhaseInfo('2026-11-01', '2027-01-05');
  assert.equal(w10.weekNumber, 10);
  assert.equal(w10.targetRirRange, '1–2 RIR');

  // Weeks 18-26 Consolidation (Week 18 is scheduled deload; Week 19 is Consolidation)
  const w19 = getProgrammePhaseInfo('2026-11-01', '2027-03-08');
  assert.equal(w19.weekNumber, 19);
  assert.equal(w19.isDeloadWeek, false);
  assert.match(w19.phaseName, /Consolidation/);
});

test('recovery fatigue check triggers deload only after 2 consecutive poor recovery logs', () => {
  const singleFatigue: RecoveryCheckInLog[] = [
    { date: '2026-11-18', soreness: 5, sleepHours: 5.5, energy: 2 },
  ];
  assert.equal(isRecoveryFatigueTriggered(singleFatigue, '2026-11-18'), false);

  const twoDayFatigue: RecoveryCheckInLog[] = [
    { date: '2026-11-17', soreness: 4, sleepHours: 5.5, energy: 2 },
    { date: '2026-11-18', soreness: 5, sleepHours: 6.5, energy: 1 },
  ];
  assert.equal(isRecoveryFatigueTriggered(twoDayFatigue, '2026-11-18'), true);

  const phase = getProgrammePhaseInfo('2026-11-01', '2026-11-18', twoDayFatigue);
  assert.equal(phase.isFatigueDeload, true);
  assert.equal(phase.isDeloadWeek, true);
});

test('applyPhaseToWorkoutPlan keeps full sets from week 1 but trims deloads and reduces deload load to 85%', () => {
  const monday = WEEKLY_WORKOUT_SPLIT.find((p) => p.day === 'Monday')!;
  const introPhase = getProgrammePhaseInfo('2026-11-01', '2026-11-02');
  const introMonday = applyPhaseToWorkoutPlan(monday, introPhase);
  assert.equal(introMonday.exercises[0].sets, 4); // full volume from day one

  const basePhase = getProgrammePhaseInfo('2026-11-01', '2026-11-24');
  const baseMonday = applyPhaseToWorkoutPlan(monday, basePhase);
  assert.equal(baseMonday.exercises[0].sets, 4); // full sets from Week 3+

  const prevLog: SessionExerciseLog = {
    exerciseId: monday.exercises[0].id,
    exerciseName: monday.exercises[0].name,
    category: 'compound',
    restSeconds: 120,
    repUnit: 'reps',
    skipped: false,
    sets: [{ setNumber: 1, targetReps: 10, weightKg: 40, reps: 10, completed: true }],
  };
  assert.equal(getEffectiveWeightForExercise(monday.exercises[0], prevLog, undefined, false), 40);
  assert.equal(getEffectiveWeightForExercise(monday.exercises[0], prevLog, undefined, true), 34); // 85%
  assert.equal(getEffectiveSetsForExercise(monday.exercises[0], getProgrammePhaseInfo('2026-11-01', '2026-12-08')), 2);
});

test('evaluateProgressionCandidate requires confirmation readiness and ignores deload or 0-RIR grind sessions', () => {
  const monday = WEEKLY_WORKOUT_SPLIT.find((p) => p.day === 'Monday')!;
  const ex = monday.exercises.find((e) => e.id === 'bb-bent-over-row')!; // +2.5 kg

  const normalLog: SessionExerciseLog = {
    exerciseId: ex.id,
    exerciseName: ex.name,
    category: ex.category,
    restSeconds: ex.restSeconds,
    repUnit: 'reps',
    skipped: false,
    sets: [
      { setNumber: 1, targetReps: 12, weightKg: 30, reps: 12, rir: 2, completed: true },
      { setNumber: 2, targetReps: 12, weightKg: 30, reps: 12, rir: 2, completed: true },
      { setNumber: 3, targetReps: 12, weightKg: 30, reps: 12, rir: 1, completed: true },
    ],
  };

  const session: WorkoutSession = {
    id: 'ws-norm',
    date: '2026-11-23',
    day: 'Monday',
    workoutTitle: 'Upper Body A',
    status: 'completed',
    startedAt: '2026-11-23T08:00:00Z',
    elapsedSeconds: 2400,
    isDeload: false,
    exercises: [normalLog],
  };

  const ready = evaluateProgressionCandidate(ex, session, normalLog, false);
  assert.ok(ready !== null);
  assert.equal(ready.suggestedWeightKg, 32.5);

  // Suppressed during a deload week or if previous session was a deload
  assert.equal(evaluateProgressionCandidate(ex, session, normalLog, true), null);
  assert.equal(
    evaluateProgressionCandidate(ex, { ...session, isDeload: true }, normalLog, false),
    null,
  );

  // Suppressed if any set was 0 RIR grind
  const zeroRirLog: SessionExerciseLog = {
    ...normalLog,
    sets: normalLog.sets.map((s, idx) => (idx === 2 ? { ...s, rir: 0 } : s)),
  };
  assert.equal(evaluateProgressionCandidate(ex, session, zeroRirLog, false), null);
});

test('resolveScheduledPlanForDay supports swappable workout day order without breaking calendar day label', () => {
  const resolved = resolveScheduledPlanForDay('Monday', { Monday: 'Tuesday' });
  assert.equal(resolved.day, 'Monday');
  assert.equal(resolved.title, 'Lower Body (Quad Focus)');
  assert.equal(resolved.exercises[0].id, 'bb-back-squat');
});

test('even programme weeks rotate in same-muscle variations; odd weeks use the base exercises', async () => {
  const { EVEN_WEEK_VARIATION } = await import('../data/exerciseRotation');
  const { findCatalogExerciseById } = await import('./exerciseLibrary');
  for (const day of WEEKLY_WORKOUT_SPLIT) {
    const w1 = applyPhaseToWorkoutPlan(day, getProgrammePhaseInfo('2026-11-01', '2026-11-02'));
    const w2 = applyPhaseToWorkoutPlan(day, getProgrammePhaseInfo('2026-11-01', '2026-11-09'));
    assert.equal(w1.exercises.length, w2.exercises.length);
    day.exercises.forEach((base, i) => {
      assert.equal(w1.exercises[i].id, base.id, 'odd week keeps the base exercise');
      const variantId = EVEN_WEEK_VARIATION[base.id];
      if (!variantId) {
        assert.equal(w2.exercises[i].id, base.id);
        return;
      }
      const v = findCatalogExerciseById(variantId);
      assert.ok(v, `variation ${variantId} must exist`);
      assert.equal(w2.exercises[i].id, variantId);
      assert.ok(
        v.primaryMuscles.some((m) => base.primaryMuscles.includes(m)),
        `${variantId} must train the same primary muscle as ${base.id}`,
      );
      assert.equal(w2.exercises[i].sets, w1.exercises[i].sets, 'same set count');
    });
  }
});
