import type { ExerciseCategory, ExerciseDefinition, ExercisePoseKey, MuscleGroup } from '../types/fitness';
import { EXTRA_EXERCISES } from './extraExercises';

/** Turn a library extra into a programme exercise (same id, so progress and pictures carry over). */
export function fromExtra(
  id: string,
  o: { sets: number; repMin: number; repMax: number; restSeconds?: number; name?: string },
): ExerciseDefinition {
  const x = EXTRA_EXERCISES.find((e) => e.id === id);
  if (!x) throw new Error(`Unknown extra exercise ${id}`);
  return {
    id: x.id,
    name: o.name ?? x.name,
    category: x.category,
    equipment: x.equipment,
    primaryMuscles: x.primary,
    secondaryMuscles: x.secondary,
    sets: o.sets,
    repMin: o.repMin,
    repMax: o.repMax,
    repUnit: x.unit ?? 'reps',
    recommendedWeightKg: 0,
    incrementKg: x.category === 'isolation' ? 1 : 2.5,
    restSeconds: o.restSeconds ?? x.rest,
    poseKey: x.pose,
    instructions: x.how,
    breathing: x.breathing,
    commonMistakes: x.mistakes,
    safetyTips: x.safety,
    alternatives: [],
  };
}

interface NewDef {
  id: string;
  name: string;
  category: ExerciseCategory;
  equipment: string;
  primary: MuscleGroup[];
  secondary: MuscleGroup[];
  sets: number;
  repMin: number;
  repMax: number;
  rest: number;
  inc: number;
  pose: ExercisePoseKey;
  how: string[];
  breathing: string;
  mistakes: string[];
  safety: string[];
}

function def(n: NewDef): ExerciseDefinition {
  return {
    id: n.id,
    name: n.name,
    category: n.category,
    equipment: n.equipment,
    primaryMuscles: n.primary,
    secondaryMuscles: n.secondary,
    sets: n.sets,
    repMin: n.repMin,
    repMax: n.repMax,
    repUnit: 'reps',
    recommendedWeightKg: 0,
    incrementKg: n.inc,
    restSeconds: n.rest,
    poseKey: n.pose,
    instructions: n.how,
    breathing: n.breathing,
    commonMistakes: n.mistakes,
    safetyTips: n.safety,
    alternatives: [],
  };
}

export const PENDLAY_ROW = def({
  id: 'pendlay-row',
  name: 'Pendlay row (barbell)',
  category: 'compound',
  equipment: 'Barbell with plates',
  primary: ['upper_back', 'lats'],
  secondary: ['biceps', 'lower_back'],
  sets: 4,
  repMin: 6,
  repMax: 8,
  rest: 150,
  inc: 2.5,
  pose: 'bent_row',
  how: [
    'Set the bar on the floor. Hinge until your back is flat and nearly parallel to the floor, grip just outside your knees.',
    'Pull the bar explosively to your lower chest while keeping your torso still.',
    'Lower it under control and let the bar rest on the floor for a moment before the next rep.',
  ],
  breathing: 'Take a big breath at the bottom, brace, and exhale as the bar passes your ribs.',
  mistakes: ['Lifting the chest up to meet the bar.', 'Rounding the lower back at the start.'],
  safety: ['Keep your neck in line with your spine.', 'Use a weight you can pull without jerking from the hips.'],
});

export const LATERAL_RAISE_PAUSED = def({
  id: 'db-lateral-raise-paused',
  name: 'Dumbbell lateral raise (paused at top)',
  category: 'isolation',
  equipment: 'Dumbbells',
  primary: ['shoulders'],
  secondary: [],
  sets: 4,
  repMin: 12,
  repMax: 15,
  rest: 60,
  inc: 1,
  pose: 'lateral_raise',
  how: [
    'Stand tall with light dumbbells at your sides and a slight bend in the elbows.',
    'Raise your arms out to the sides until they reach shoulder height and pause for 1 second.',
    'Lower slowly over 3 seconds.',
  ],
  breathing: 'Exhale as you raise; inhale as you lower.',
  mistakes: ['Swinging the weight up with your body.', 'Shrugging the shoulders toward the ears.'],
  safety: ['Keep the weight light enough to pause cleanly.'],
});

export const INCLINE_CURL = def({
  id: 'db-incline-curl',
  name: 'Incline dumbbell curl (supinated)',
  category: 'isolation',
  equipment: 'Dumbbells + incline bench',
  primary: ['biceps'],
  secondary: ['forearms'],
  sets: 3,
  repMin: 10,
  repMax: 12,
  rest: 75,
  inc: 1,
  pose: 'bicep_curl',
  how: [
    'Sit back on a 45° incline bench with your arms hanging straight down behind your torso line, palms facing in.',
    'Curl up and rotate your little fingers toward the ceiling so your palms face up at the top.',
    'Lower slowly to a full stretch.',
  ],
  breathing: 'Exhale as you curl; inhale as you lower.',
  mistakes: ['Letting the elbows drift forward.', 'Swinging with the shoulders.'],
  safety: ['Use about 20–30% less weight than a standing curl.'],
});

export const EZ_REVERSE_CURL = def({
  id: 'ez-reverse-curl',
  name: 'EZ-bar reverse curl',
  category: 'isolation',
  equipment: 'EZ bar',
  primary: ['forearms', 'biceps'],
  secondary: [],
  sets: 3,
  repMin: 12,
  repMax: 15,
  rest: 60,
  inc: 1,
  pose: 'bicep_curl',
  how: [
    'Hold the EZ bar with an overhand grip (palms down) on the angled sections, elbows at your sides.',
    'Curl the bar up while keeping your wrists straight.',
    'Lower slowly over 3 seconds.',
  ],
  breathing: 'Exhale as you curl; inhale as you lower.',
  mistakes: ['Letting the wrists bend back.', 'Swinging the torso.'],
  safety: ['Start lighter than your normal curl; the forearms and brachialis fatigue first.'],
});

export const STIFF_LEG_DEADLIFT = def({
  id: 'db-stiff-leg-deadlift',
  name: 'Stiff-legged dumbbell deadlift',
  category: 'compound',
  equipment: 'Dumbbells',
  primary: ['hamstrings'],
  secondary: ['glutes', 'lower_back'],
  sets: 3,
  repMin: 10,
  repMax: 12,
  rest: 90,
  inc: 2,
  pose: 'romanian_deadlift',
  how: [
    'Stand holding dumbbells in front of your thighs, knees only slightly bent and locked in that angle.',
    'Push your hips straight back and slide the dumbbells down your legs until you feel a deep hamstring stretch.',
    'Squeeze your glutes to stand tall again.',
  ],
  breathing: 'Breathe in as you hinge; exhale as you stand.',
  mistakes: ['Rounding the lower back.', 'Bending the knees more as you go down.'],
  safety: ['Stop when your hips stop moving back, not when your back rounds.'],
});

export const WEIGHTED_CRUNCH = def({
  id: 'weighted-crunch',
  name: 'Weighted crunch',
  category: 'core',
  equipment: 'Weight plate or dumbbell + mat',
  primary: ['core'],
  secondary: [],
  sets: 3,
  repMin: 12,
  repMax: 15,
  rest: 60,
  inc: 1,
  pose: 'plank_ball',
  how: [
    'Lie on your back with knees bent and hold a plate or dumbbell against your chest.',
    'Curl your ribs toward your hips and lift your shoulder blades off the floor.',
    'Squeeze for 1 second and lower slowly.',
  ],
  breathing: 'Exhale as you curl up; inhale as you lower.',
  mistakes: ['Pulling on the neck.', 'Sitting all the way up.'],
  safety: ['Keep your lower back pressed gently into the floor.'],
});
