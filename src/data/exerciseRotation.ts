/**
 * Week-to-week variety. Odd programme weeks use the base exercise, even weeks swap in a
 * proven equivalent that trains the SAME muscle with the same equipment. Main lifts that
 * drive strength (back squat, hip thrust, RDL, bent-over row's pull pattern, presses'
 * pattern) keep their pattern; only the variation changes, and every id keeps its own
 * progression history.
 */
export const EVEN_WEEK_VARIATION: Record<string, string> = {
  // Monday: Upper (strength & thickness)
  'bb-bent-over-row': 'x-chest-supported-row',
  'db-lateral-raise': 'alt-seated-lat-raise',
  'ez-skullcrusher': 'x-close-grip-bench',
  'ez-bicep-curl': 'x-bb-curl',
  // Tuesday: Lower (quad focus)
  'bulgarian-split-squat': 'x-db-step-up',
  'bb-rdl': 'x-good-morning',
  'x-single-leg-calf-raise': 'seated-calf-raise',
  // Wednesday: cardio & core
  'reverse-crunch': 'alt-ball-crunch-deadbug',
  plank: 'x-hollow-hold',
  // Thursday: Push
  'db-oh-tricep-ext': 'alt-ez-tricep-ext',
  // Friday: Pull
  'single-arm-db-row': 'alt-wallbar-inverted-row',
  'rear-delt-fly': 'alt-bent-rear-fly',
  'db-incline-curl': 'alt-db-supinated-curl',
  'ez-reverse-curl': 'alt-reverse-wrist-curl',
  // Saturday: Lower (glute & hamstring focus)
  'x-db-walking-lunge': 'x-db-split-squat',
  'db-stiff-leg-deadlift': 'x-single-leg-rdl',
  'weighted-crunch': 'x-hollow-hold',
};
