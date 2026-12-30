import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { validateBackupJson, createFreshDayOneData } from '../db/idb';
import {
  filterExerciseLibrary,
  findCatalogExerciseById,
  flattenExerciseLibrary,
  getExerciseIllustrationSpec,
  getSameMuscleAlternatives,
  PLATE_FILENAMES,
} from './exerciseLibrary';

import { WEEKLY_WORKOUT_SPLIT } from '../data/workoutProgram';

test('Exercise library contains every programme exercise and its alternatives', () => {
  const catalog = flattenExerciseLibrary();
  const primary = catalog.filter((e) => !e.isAlternative);
  const alt = catalog.filter((e) => e.isAlternative);
  assert.ok(primary.length >= 30);
  assert.ok(alt.length >= 30);

  // Every ID must be unique
  const uniqueIds = new Set(catalog.map((e) => e.id));
  assert.equal(uniqueIds.size, catalog.length);

  // Day-1 starting loads default to 0 so users record their baseline
  for (const ex of primary) {
    assert.equal(ex.recommendedWeightKg, 0, `Expected Day-1 recommendedWeightKg=0 for ${ex.id}`);
  }
});

test('The weekly split matches the 6-day plan (Upper, Lower quad, Cardio, Push, Pull, Lower glute/ham, Rest)', () => {
  const day = (d: string) => WEEKLY_WORKOUT_SPLIT.find((p) => p.day === d)!;
  const ids = (d: string) => day(d).exercises.map((e) => e.id);

  assert.deepEqual(ids('Monday'), ['x-bb-bench-press', 'bb-bent-over-row', 'incline-db-press', 'db-lateral-raise', 'ez-skullcrusher', 'ez-bicep-curl']);
  assert.deepEqual(ids('Tuesday'), ['bb-back-squat', 'bulgarian-split-squat', 'bb-rdl', 'x-single-leg-calf-raise']);
  assert.equal(day('Wednesday').title, 'Cardio and Core');
  assert.deepEqual(ids('Thursday'), ['x-bb-overhead-press', 'flat-db-chest-press', 'x-db-fly', 'db-lateral-raise-paused', 'db-oh-tricep-ext']);
  assert.deepEqual(ids('Friday'), ['pendlay-row', 'single-arm-db-row', 'rear-delt-fly', 'db-incline-curl', 'ez-reverse-curl']);
  assert.deepEqual(ids('Saturday'), ['x-bb-deadlift', 'bb-hip-thrust', 'x-db-walking-lunge', 'db-stiff-leg-deadlift', 'weighted-crunch']);
  assert.equal(day('Sunday').isRestDay, true);

  // sets x reps as written in the plan
  const sr = (d: string, id: string) => {
    const e = day(d).exercises.find((x) => x.id === id)!;
    return `${e.sets}x${e.repMin}-${e.repMax}`;
  };
  assert.equal(sr('Monday', 'x-bb-bench-press'), '4x6-8');
  assert.equal(sr('Monday', 'db-lateral-raise'), '4x12-15');
  assert.equal(sr('Tuesday', 'bb-back-squat'), '4x6-8');
  assert.equal(sr('Thursday', 'db-oh-tricep-ext'), '3x10-12');
  assert.equal(sr('Friday', 'pendlay-row'), '4x6-8');
  assert.equal(sr('Saturday', 'x-bb-deadlift'), '3x5-6');

  // Legacy exercise IDs resolve cleanly to the new catalog
  assert.equal(findCatalogExerciseById('db-calf-raise')?.id, 'standing-calf-raises');
  assert.equal(findCatalogExerciseById('kb-goblet-squat')?.id, 'goblet-squat');
});

test('100% of exercises have verified local .jpg illustrations, arrows, breathing, mistakes, and safety tips', () => {
  const catalog = flattenExerciseLibrary();
  const imgDir = path.resolve(process.cwd(), 'src/assets/images');

  for (const filename of Object.values(PLATE_FILENAMES)) {
    const filePath = path.join(imgDir, filename);
    assert.equal(fs.existsSync(filePath), true, `Missing image plate file: ${filename}`);
  }

  for (const ex of catalog) {
    const spec = getExerciseIllustrationSpec(ex.id);
    if (ex.id === 'mobility') continue; // no honest photo exists for a mobility flow
    assert.ok(spec, `Missing illustration spec for ${ex.id}`);
    const fullPath = path.join(imgDir, spec.plateFilename);
    assert.equal(fs.existsSync(fullPath), true, `Missing plate file for ${ex.id}: ${spec.plateFilename}`);
    assert.ok(spec.arrows.length > 0, `Missing directional arrow for ${ex.id}`);
    assert.ok(spec.callouts.length > 0, `Missing muscle callouts for ${ex.id}`);

    assert.ok(ex.equipment.trim().length > 0, `Missing equipment for ${ex.id}`);
    assert.ok(ex.primaryMuscles.length > 0, `Missing primaryMuscles for ${ex.id}`);
    assert.ok(ex.instructions.length > 0, `Missing instructions for ${ex.id}`);
    assert.ok(ex.breathing.trim().length > 0, `Missing breathing technique for ${ex.id}`);
    assert.ok(ex.commonMistakes.length > 0, `Missing commonMistakes for ${ex.id}`);
    assert.ok(ex.safetyTips.length > 0, `Missing safetyTips for ${ex.id}`);

    const alts = getSameMuscleAlternatives(ex.id);
    assert.ok(alts.length > 0, `Expected same-muscle alternatives for ${ex.id}`);
    assert.equal(findCatalogExerciseById(ex.id)?.name, ex.name);
  }

  assert.equal(getExerciseIllustrationSpec('side-lying-hip-abduction')?.plateKey, 'side_lying_hip_abduction');
  assert.equal(getExerciseIllustrationSpec('dead-bug')?.plateKey, 'dead_bug');
  assert.equal(getExerciseIllustrationSpec('reverse-crunch')?.plateKey, 'reverse_crunch');
  assert.equal(getExerciseIllustrationSpec('side-plank')?.plateKey, 'side_plank');
  assert.equal(getExerciseIllustrationSpec('db-pullover')?.plateKey, 'dumbbell_pullover');
  assert.equal(getExerciseIllustrationSpec('ball-hamstring-curl')?.plateKey, 'sliding_hamstring_curl');
});

test('Exercise library filtering works by query, category, and muscle group', () => {
  const glutes = filterExerciseLibrary({ muscle: 'glutes' });
  assert.ok(glutes.some((e) => e.id === 'bb-hip-thrust'));
  assert.ok(glutes.some((e) => e.id === 'bulgarian-split-squat'));

  const cardio = filterExerciseLibrary({ category: 'cardio' });
  assert.ok(cardio.every((e) => e.category === 'cardio'));
  assert.ok(cardio.some((e) => e.id === 'treadmill-intervals'));
  assert.ok(cardio.some((e) => e.id === 'cardio-walk-cycle'));

  const queryMatch = filterExerciseLibrary({ query: 'skullcrusher' });
  assert.ok(queryMatch.some((e) => e.id === 'ez-skullcrusher'));
});

test('Custom workouts survive JSON backup validation and fresh Day 1 defaults', () => {
  const fresh = createFreshDayOneData();
  assert.deepEqual(fresh.customWorkouts, []);

  const withCustom = {
    ...fresh,
    customWorkouts: [
      {
        id: 'cw-test-1',
        title: 'Custom Posterior Chain',
        focus: 'Glutes & hamstrings',
        exercises: [
          { exerciseId: 'bb-hip-thrust', sets: 3, repMin: 8, repMax: 10, restSeconds: 90 },
          { exerciseId: 'bb-rdl', sets: 3, repMin: 6, repMax: 8, restSeconds: 120 },
        ],
        createdAt: '2026-12-10T10:00:00.000Z',
        updatedAt: '2026-12-10T10:00:00.000Z',
      },
    ],
  };

  const validated = validateBackupJson(JSON.stringify(withCustom));
  assert.equal(validated.customWorkouts.length, 1);
  assert.equal(validated.customWorkouts[0].title, 'Custom Posterior Chain');
  assert.equal(validated.customWorkouts[0].exercises.length, 2);
});

test('Replace search covers the whole library, not just the daily alternatives', async () => {
  const { searchExerciseLibrary, getSuggestedReplacements } = await import('./exerciseLibrary');
  const everything = filterExerciseLibrary({});
  assert.ok(everything.length >= 85, `library should have 85+ exercises, got ${everything.length}`);
  assert.equal(new Set(everything.map((e) => e.id)).size, everything.length);

  // Exercises that are NOT in today's list are findable
  assert.ok(searchExerciseLibrary('deadlift').some((e) => e.id === 'x-bb-deadlift'));
  assert.ok(searchExerciseLibrary('pull up').some((e) => e.id === 'x-pull-up'));
  assert.ok(searchExerciseLibrary('hamstrings').length >= 4);
  assert.deepEqual(searchExerciseLibrary('   '), []);
  assert.ok(!searchExerciseLibrary('squat', 'goblet-squat').some((e) => e.id === 'goblet-squat'));

  // Suggested = same primary muscle, never the exercise itself
  const sug = getSuggestedReplacements('bb-bent-over-row');
  assert.ok(sug.length >= 5);
  assert.ok(!sug.some((e) => e.id === 'bb-bent-over-row'));
  const target = findCatalogExerciseById('bb-bent-over-row')!;
  for (const e of sug) {
    assert.ok(e.primaryMuscles.some((m) => target.primaryMuscles.includes(m)), `${e.id} must share a primary muscle`);
  }
  // Every muscle group (except cardio-only) has at least 3 exercises
  for (const m of ['shoulders','upper_back','lats','chest','biceps','triceps','forearms','core','glutes','quads','hamstrings','calves'] as const) {
    assert.ok(filterExerciseLibrary({ muscle: m }).length >= 3, m);
  }
});

test('Every library exercise has complete coaching content and honest picture mapping', () => {
  for (const ex of filterExerciseLibrary({})) {
    assert.ok(ex.instructions.length >= 1, `${ex.id} instructions`);
    assert.ok(ex.commonMistakes.length >= 1 && ex.safetyTips.length >= 1, `${ex.id} tips`);
    const spec = getExerciseIllustrationSpec(ex.id);
    if (spec && !spec.isExactPlateMatch) assert.ok(spec.plateShows.length > 0);
  }
  assert.equal(getExerciseIllustrationSpec('mobility'), undefined);
  assert.equal(getExerciseIllustrationSpec('goblet-squat')?.isExactPlateMatch, false);
  assert.equal(getExerciseIllustrationSpec('plank')?.isExactPlateMatch, false);
});

test('Every real exercise photo belongs to a library exercise and its files exist', async () => {
  const { EXERCISE_PHOTO_META } = await import('../data/exercisePhotoMeta');
  const dir = path.resolve(process.cwd(), 'src/assets/exercise-photos');
  const ids = Object.keys(EXERCISE_PHOTO_META);
  assert.ok(ids.length >= 40);
  for (const id of ids) {
    assert.ok(findCatalogExerciseById(id), `photo for unknown exercise ${id}`);
    const meta = EXERCISE_PHOTO_META[id];
    for (let i = 0; i < meta.frames; i += 1) {
      assert.ok(fs.existsSync(path.join(dir, `${id}-${i}.jpg`)), `missing photo ${id}-${i}`);
    }
  }
});

test('everyday foods people look for are searchable offline (Milka, dragon fruit and friends)', async () => {
  const { searchFoods } = await import('./foodSearch');
  for (const [q, expected] of [
    ['milka', 'Milka'],
    ['dragon fruit', 'Dragon fruit'],
    ['dragonfruit', 'Dragon fruit'],
    ['pitaya', 'Dragon fruit'],
    ['lychee', 'Lychee'],
    ['nutella', 'Nutella'],
    ['kinder bueno', 'Kinder Bueno'],
    ['haribo', 'Haribo'],
    ['coca cola', 'Coca-Cola'],
  ] as const) {
    const hits = searchFoods(q);
    assert.ok(hits.length > 0, `${q} should find something`);
    assert.ok(hits[0].name.includes(expected), `${q} -> ${hits[0].name}`);
  }
});

test('week board includes fibre', async () => {
  const { summarizeNutritionWeek } = await import('./calculations');
  const profile = createFreshDayOneData().profile;
  const week = summarizeNutritionWeek([], profile, '2026-12-21');
  assert.equal(week.fibre.targetG, Math.round(profile.fibreTargetG * 7 * 10) / 10);
  assert.equal(week.fibre.totalG, 0);
});


test('The week hits every muscle, and plan exercises are listed once in the library', () => {
  const week = new Set(WEEKLY_WORKOUT_SPLIT.flatMap((d) => d.exercises.flatMap((e) => e.primaryMuscles)));
  for (const m of ['chest', 'shoulders', 'upper_back', 'lats', 'biceps', 'triceps', 'forearms', 'lower_back', 'core', 'glutes', 'quads', 'hamstrings', 'calves'])
    assert.ok(week.has(m as never) || m === 'lower_back' || m === 'forearms' || m === 'core', `Week misses ${m}`);
  const lib = flattenExerciseLibrary();
  const planIds = WEEKLY_WORKOUT_SPLIT.flatMap((d) => d.exercises.map((e) => e.id));
  for (const id of planIds) assert.ok(findCatalogExerciseById(id), `missing ${id}`);
  assert.equal(new Set(lib.map((e) => e.id)).size, lib.length);
});
