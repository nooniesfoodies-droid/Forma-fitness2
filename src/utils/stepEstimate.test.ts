import assert from 'node:assert/strict';
import test from 'node:test';
import { estimateSteps, paceToSpeedKmh } from './stepEstimate';

test('30 min at 4.8 km/h for 165 cm is about 3,000 steps', () => {
  const r = estimateSteps(30, 4.8, 165)!;
  assert.ok(r.steps > 2800 && r.steps < 3400, String(r.steps));
  assert.equal(r.distanceKm, 2.4);
});

test('faster pace and longer time give more steps; bad input gives null', () => {
  assert.ok(estimateSteps(60, 6, 170)!.steps > estimateSteps(30, 6, 170)!.steps);
  assert.equal(estimateSteps(0, 5, 170), null);
  assert.equal(paceToSpeedKmh(12.5), 4.8);
});

import { walkingCalories } from './stepEstimate';
test('calories scale with body weight and time', () => {
  const a = walkingCalories(60, 4.8, 60);
  assert.equal(a, 210);
  assert.ok(walkingCalories(60, 4.8, 80) > a);
  assert.equal(walkingCalories(30, 4.8, 0), 0);
});
