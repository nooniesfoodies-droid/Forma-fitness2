import type { DayOfWeek, WorkoutSession } from '../types/fitness';

/**
 * Warm-ups follow the "RAMP" structure used in sport science (Raise body temperature, Activate and
 * Mobilise the joints you are about to load, then Potentiate with ramp-up sets of the first lift).
 * Dynamic work plus specific ramp-up sets is what the evidence supports for strength sessions;
 * long static stretching right before lifting is deliberately NOT included (it can slightly reduce
 * force output).
 */
export interface WarmupStep {
  id: string;
  title: string;
  dose: string;
  how: string;
  why: string;
}

export type WarmupKind = 'upper' | 'lower';

export const UPPER_WARMUP: WarmupStep[] = [
  {
    id: 'u-raise',
    title: 'Raise: easy cardio',
    dose: '3 minutes',
    how: 'Bike, brisk incline walk or rower at a pace where you can still talk. Finish with a light sweat.',
    why: 'Raises muscle temperature and heart rate, which makes muscles contract faster and move through more range.',
  },
  {
    id: 'u-thoracic',
    title: 'Open-book thoracic rotation',
    dose: '6 each side',
    how: 'Lie on your side, knees bent and stacked, arms straight in front. Rotate your top arm back toward the floor behind you, following your hand with your eyes. Slow, 2 seconds each way.',
    why: 'A stiff upper back forces the shoulders and lower back to compensate during presses and rows.',
  },
  {
    id: 'u-pullapart',
    title: 'Band pull-aparts',
    dose: '2 × 15',
    how: 'Hold a light band at chest height, arms straight, and pull it apart by squeezing your shoulder blades together. No band: do 12 light dumbbell reverse flies, bent forward.',
    why: 'Switches on the rear delts and the muscles between the shoulder blades that stabilise the shoulder under load.',
  },
  {
    id: 'u-serratus',
    title: 'Scapular push-ups',
    dose: '10 slow reps',
    how: 'In a plank on your hands (or knees), arms straight. Let your chest sink between the shoulder blades, then push the floor away so your upper back rounds slightly. Elbows stay locked.',
    why: 'Trains the serratus anterior, the muscle that holds your shoulder blade steady during every press and overhead lift.',
  },
  {
    id: 'u-rotator',
    title: 'External rotations (rotator cuff)',
    dose: '12 each arm',
    how: 'Elbow tucked to your side at 90°, a light band or a 1–2 kg dumbbell. Rotate your forearm outward, pause 1 second, return slowly. Keep it light: this is activation, not training.',
    why: 'Wakes up the rotator cuff that centres the shoulder joint when you press and raise.',
  },
  {
    id: 'u-ramp',
    title: 'Potentiate: ramp-up sets of your first lift',
    dose: '6 reps, 4 reps, 2 reps',
    how: 'Use about 50%, then 70%, then 85% of today\'s working weight, resting 1 minute between. Stop well short of fatigue, then start your real set 1.',
    why: 'Practising the exact movement pattern with rising load is the most direct way to prepare for heavy sets.',
  },
];

export const LOWER_WARMUP: WarmupStep[] = [
  {
    id: 'l-raise',
    title: 'Raise: easy cardio',
    dose: '3–4 minutes',
    how: 'Stationary bike or brisk incline walk at a conversational pace until you feel warm.',
    why: 'Raises muscle temperature and blood flow to the legs before you load them.',
  },
  {
    id: 'l-9090',
    title: '90/90 hip switches',
    dose: '8 each side',
    how: 'Sit with both knees bent 90°, one shin in front of you and the other to the side. Rotate your knees over to the other side without using your hands. Sit tall and move slowly.',
    why: 'Trains both hip internal and external rotation, the range you need to squat deep and thrust without pinching at the hip.',
  },
  {
    id: 'l-wgs',
    title: "World's greatest stretch",
    dose: '5 each side',
    how: 'Step into a deep lunge, both hands inside the front foot, drop your back knee if needed. Rotate your chest toward the front leg and reach that arm to the ceiling, then switch sides after each rep.',
    why: 'One move that opens the hip flexors, inner thighs, hamstrings and upper back together.',
  },
  {
    id: 'l-bridge',
    title: 'Glute bridge with a 2-second squeeze',
    dose: '2 × 10',
    how: 'Lie on your back, feet flat, and drive your hips up by squeezing your glutes, not your lower back. Hold 2 seconds at the top, ribs down.',
    why: 'Activates the glutes so they do the work in squats and thrusts instead of the lower back.',
  },
  {
    id: 'l-squat',
    title: 'Pause bodyweight squat',
    dose: '8 reps',
    how: 'Feet shoulder-width, sit down between your hips, push your knees out and pause 2 seconds at the bottom with a tall chest. Stand up smoothly.',
    why: 'Rehearses the squat pattern and warms the hips, knees and ankles through their full range.',
  },
  {
    id: 'l-ramp',
    title: 'Potentiate: ramp-up sets of your first lift',
    dose: '6 reps, 4 reps, 2 reps',
    how: 'Use about 50%, then 70%, then 85% of today\'s working weight, resting 1 minute between. Stop well short of fatigue, then start your real set 1.',
    why: 'Practising the exact movement with rising load is the most direct way to prepare for heavy sets.',
  },
];

const UPPER_DAYS: DayOfWeek[] = ['Monday', 'Thursday', 'Friday'];
const LOWER_DAYS: DayOfWeek[] = ['Tuesday', 'Saturday'];

export function getWarmupKind(session: Pick<WorkoutSession, 'day' | 'exercises'>): WarmupKind | null {
  if (UPPER_DAYS.includes(session.day)) return 'upper';
  if (LOWER_DAYS.includes(session.day)) return 'lower';
  return null;
}

export function getWarmupSteps(kind: WarmupKind): WarmupStep[] {
  return kind === 'upper' ? UPPER_WARMUP : LOWER_WARMUP;
}
