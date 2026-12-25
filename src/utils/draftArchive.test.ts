import test from 'node:test';
import assert from 'node:assert/strict';
import { archiveDraftIntoHistory } from '../context/AppContext';

const mk = (done: boolean, id = 'ws1') =>
  ({
    workoutSessions: [{ id: 'old' }],
    activeWorkoutDraft: {
      session: {
        id,
        status: 'in_progress',
        exercises: [{ skipped: false, sets: [{ completed: done }, { completed: false }] }],
      },
    },
  }) as never;

test('keeps an unfinished draft with logged sets as a history entry', () => {
  const out = archiveDraftIntoHistory(mk(true));
  assert.equal(out.length, 2);
  assert.equal(out[0].id, 'ws1');
  assert.equal(out[0].status, 'completed');
});

test('drops a draft with nothing logged and never duplicates', () => {
  assert.equal(archiveDraftIntoHistory(mk(false)).length, 1);
  const twice = { ...(mk(true) as object), workoutSessions: [{ id: 'ws1' }] } as never;
  assert.equal(archiveDraftIntoHistory(twice).length, 1);
});
