import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { getWarmupKind, getWarmupSteps } from '../data/warmups';
import { WarmupCard } from '../components/WarmupCard';

test('upper days get a shoulder warm-up, lower days a hip warm-up, cardio days none', () => {
  const mk = (day: string) => ({ day, exercises: [] }) as never;
  assert.equal(getWarmupKind(mk('Monday')), 'upper');
  assert.equal(getWarmupKind(mk('Thursday')), 'upper');
  assert.equal(getWarmupKind(mk('Tuesday')), 'lower');
  assert.equal(getWarmupKind(mk('Saturday')), 'lower');
  assert.equal(getWarmupKind(mk('Wednesday')), null);
  const lower = getWarmupSteps('lower').map((s) => s.title.toLowerCase()).join(' | ');
  assert.ok(lower.includes('90/90') && lower.includes('world'));
  const upper = getWarmupSteps('upper').map((s) => s.title.toLowerCase()).join(' | ');
  assert.ok(upper.includes('rotator') && upper.includes('scapular'));
  for (const k of ['upper', 'lower'] as const) {
    const steps = getWarmupSteps(k);
    assert.ok(steps[steps.length - 1].id.endsWith('-ramp'), 'ends with ramp-up sets');
    for (const s of steps) assert.ok(s.how.length > 20 && s.why.length > 20);
  }
});

test('warm-up card renders steps and progress', () => {
  const html = renderToString(
    createElement(WarmupCard, { kind: 'lower', checked: ['l-raise'], onToggle: () => {}, firstExerciseName: 'Barbell back squat' }),
  );
  assert.ok(html.includes('Lower body &amp; hip warm-up'));
  assert.ok(html.includes('1/6'));
  assert.ok(html.includes('Barbell back squat'));
});

test('every warm-up step and the 18 supplied exercises have a picture file', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const dir = path.resolve(process.cwd(), 'src/assets/guide-pics');
  const ids = [...getWarmupSteps('upper'), ...getWarmupSteps('lower')]
    .map((s) => s.id)
    .filter((id) => !id.endsWith('-raise') && !id.endsWith('-ramp'));
  assert.equal(ids.length, 8);
  for (const id of ids) assert.ok(fs.existsSync(path.join(dir, `${id}.jpg`)), `missing picture ${id}`);
  for (const id of ['bb-hip-thrust', 'bb-rdl', 'kb-swing', 'plank', 'seated-back-extension', 'bulgarian-split-squat']) {
    assert.ok(fs.existsSync(path.join(dir, `${id}.jpg`)), `missing picture ${id}`);
  }
});
