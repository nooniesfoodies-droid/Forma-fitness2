/**
 * Week-to-week variety. Odd programme weeks use the base exercise, even weeks swap in a
 * proven equivalent that trains the SAME muscle with the same equipment. Main lifts that
 * drive strength (back squat, hip thrust, RDL, bent-over row's pull pattern, presses'
 * pattern) keep their pattern; only the variation changes, and every id keeps its own
 * progression history.
 */
export const EVEN_WEEK_VARIATION: Record<string, string> = {
  // Upper A (chest, shoulders, biceps, forearms)
  'bb-bent-over-row': 'x-chest-supported-row',
  'incline-db-press': 'x-bb-bench-press',
  'seated-db-shoulder-press': 'x-arnold-press',
  'ez-bicep-curl': 'alt-incline-db-curl',
  'db-wrist-curl': 'alt-reverse-wrist-curl',
  'db-oh-tricep-ext': 'alt-ez-tricep-ext',
  // Lower A
  'goblet-squat': 'x-db-step-up',
  'bulgarian-split-squat': 'x-db-walking-lunge',
  'standing-calf-raises': 'x-single-leg-calf-raise',
  'bb-back-squat': 'x-front-squat',
  'dead-bug': 'x-bird-dog',
  // Cardio & core
  'reverse-crunch': 'alt-ball-crunch-deadbug',
  plank: 'x-hollow-hold',
  // Upper B (back, triceps, lower back, abs)
  'single-arm-db-row': 'alt-wallbar-inverted-row',
  'rear-delt-fly': 'alt-bent-rear-fly',
  'db-hammer-curl': 'alt-db-supinated-curl',
  'ez-skullcrusher': 'x-close-grip-bench',
  'seated-back-extension': 'alt-ball-back-extension',
  'ball-crunch': 'alt-mat-crunch',
  // Lower B
  'kb-swing': 'x-single-leg-rdl',
  'single-leg-hip-thrust': 'alt-b-stance-thrust',
  'ball-hamstring-curl': 'x-good-morning',
};
