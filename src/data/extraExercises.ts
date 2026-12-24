import type { ExerciseCategory, ExercisePoseKey, MuscleGroup } from '../types/fitness';
import type { ExerciseIllustrationPlateKey } from '../utils/exerciseLibrary';

/**
 * Extra library exercises (beyond the weekly programme) so any muscle can be
 * trained with the equipment available: dumbbells, barbell, EZ bar, bench,
 * kettlebell, stability ball, mat, optional pull-up bar.
 * `plate` is the closest real photo we have; `picture` says honestly what that photo shows.
 */
export interface ExtraExerciseSeed {
  id: string;
  name: string;
  equipment: string;
  category: ExerciseCategory;
  pose: ExercisePoseKey;
  primary: MuscleGroup[];
  secondary: MuscleGroup[];
  sets: number;
  reps: [number, number];
  unit?: 'reps' | 'sec' | 'min';
  rest: number;
  how: string[];
  breathing: string;
  mistakes: string[];
  safety: string[];
  plate?: ExerciseIllustrationPlateKey;
  exact?: boolean;
  picture?: string;
}

const B = 'Exhale through the hardest part of the rep, inhale on the way back.';

export const EXTRA_EXERCISES: ExtraExerciseSeed[] = [
  {
    id: 'x-pull-up', name: 'Pull-up (or slow negative)', equipment: 'Pull-up bar / wall bars', category: 'compound', pose: 'pullup_bar',
    primary: ['lats'], secondary: ['biceps', 'upper_back', 'forearms'], sets: 3, reps: [4, 8], rest: 150,
    how: ['Hang with hands just outside shoulder width, shoulders pulled down away from your ears.', 'Drive elbows down toward your ribs until your chin clears the bar.', 'Lower for 3 seconds to a full hang. If you cannot do a full rep, jump up and lower slowly.'],
    breathing: B, mistakes: ['Swinging or kipping', 'Half reps that stop short of a full hang'], safety: ['Stop if your shoulders pinch; use a negative or the pullover instead'],
    plate: 'pullup', exact: true,
  },
  {
    id: 'x-chin-up', name: 'Chin-up (underhand)', equipment: 'Pull-up bar / wall bars', category: 'compound', pose: 'pullup_bar',
    primary: ['lats', 'biceps'], secondary: ['upper_back', 'forearms'], sets: 3, reps: [4, 8], rest: 150,
    how: ['Grip the bar underhand, shoulder width.', 'Pull your chest toward the bar, elbows driving down and back.', 'Lower under control to a full hang.'],
    breathing: B, mistakes: ['Craning the neck over the bar', 'Dropping fast on the way down'], safety: ['Warm up elbows first; underhand grip loads the biceps tendon more'],
    plate: 'pullup', picture: 'Pull-up (overhand grip); chin-up uses an underhand grip',
  },
  {
    id: 'x-chest-supported-row', name: 'Chest-supported dumbbell row (incline bench)', equipment: 'Dumbbells + incline bench', category: 'compound', pose: 'bent_row',
    primary: ['upper_back', 'lats'], secondary: ['biceps', 'shoulders'], sets: 3, reps: [8, 12], rest: 90,
    how: ['Lie chest-down on a bench set to about 30–45°, a dumbbell in each hand hanging straight down.', 'Pull both elbows up and back, squeezing your shoulder blades together.', 'Lower slowly until arms are straight.'],
    breathing: B, mistakes: ['Shrugging towards your ears', 'Lifting your chest off the bench'], safety: ['Keep your neck neutral, looking at the floor'],
    plate: 'bent_row', picture: 'Barbell bent-over row (same pulling pattern, no bench support)',
  },
  {
    id: 'x-seal-row', name: 'Seal row', equipment: 'Barbell or dumbbells + raised flat bench', category: 'compound', pose: 'bent_row',
    primary: ['upper_back', 'lats'], secondary: ['biceps', 'shoulders'], sets: 3, reps: [6, 10], rest: 120,
    how: ['Raise a flat bench on sturdy blocks or plates so your arms can hang straight without the weight touching the floor.', 'Lie face down, chest and hips on the bench, and pull the bar or dumbbells up toward the bench, elbows driving back.', 'Squeeze your shoulder blades for 1 second, then lower until your arms are straight.'],
    breathing: B, mistakes: ['Lifting your chest or legs to heave the weight', 'Cutting the range short at the bottom'], safety: ['Check the raised bench is completely stable before you lie on it', 'Keep your neck neutral, looking at the floor'],
    plate: 'bent_row', picture: 'Barbell bent-over row (same pulling pattern; seal row is done lying on a raised bench)',
  },
  {
    id: 'x-db-shrug', name: 'Dumbbell shrug', equipment: 'Dumbbells', category: 'isolation', pose: 'bent_row',
    primary: ['upper_back'], secondary: ['forearms', 'shoulders'], sets: 3, reps: [10, 15], rest: 60,
    how: ['Stand tall holding heavy dumbbells at your sides.', 'Lift your shoulders straight up toward your ears and pause for 1 second.', 'Lower slowly. Do not roll the shoulders.'],
    breathing: B, mistakes: ['Rolling shoulders', 'Bending the elbows to cheat'], safety: ['Keep ribs down and avoid leaning back'],
  },
  {
    id: 'x-bb-bench-press', name: 'Barbell bench press', equipment: 'Barbell + flat bench', category: 'compound', pose: 'floor_press',
    primary: ['chest'], secondary: ['triceps', 'shoulders'], sets: 3, reps: [5, 8], rest: 150,
    how: ['Lie on the bench, eyes under the bar, feet planted, shoulder blades pinched down and back.', 'Unrack and lower the bar to your mid-chest with elbows around 45–60° from your body.', 'Press up and slightly back to lockout.'],
    breathing: 'Inhale at the top, brace, lower; exhale as you press.', mistakes: ['Bouncing the bar off your chest', 'Flaring elbows to 90°'], safety: ['Use a spotter or set the safety pins in a rack'],
    plate: 'incline_press', picture: 'Incline dumbbell press (same pressing pattern, bench angled up)',
  },
  {
    id: 'x-db-fly', name: 'Dumbbell chest fly', equipment: 'Dumbbells + bench', category: 'isolation', pose: 'incline_press',
    primary: ['chest'], secondary: ['shoulders'], sets: 3, reps: [10, 15], rest: 75,
    how: ['Lie on a bench with dumbbells above your chest, soft bend in the elbows.', 'Open your arms in a wide arc until you feel a deep chest stretch.', 'Squeeze the dumbbells back together as if hugging a tree.'],
    breathing: 'Inhale as you open, exhale as you close.', mistakes: ['Going too heavy and turning it into a press', 'Dropping elbows far below the bench'], safety: ['Stop the stretch where the shoulder feels comfortable'],
    plate: 'incline_press', picture: 'Incline dumbbell press (chest working through a similar bench setup)',
  },
  {
    id: 'x-push-up', name: 'Push-up', equipment: 'Bodyweight / mat', category: 'compound', pose: 'floor_press',
    primary: ['chest'], secondary: ['triceps', 'shoulders', 'core'], sets: 3, reps: [8, 20], rest: 75,
    how: ['Hands just wider than shoulders, body in a straight line from head to heels.', 'Lower your chest to a fist above the floor, elbows about 45° from your body.', 'Press back up without letting your hips sag.'],
    breathing: B, mistakes: ['Sagging hips', 'Head dropping forward'], safety: ['Hands on the bench (incline push-up) if you cannot hold a straight line'],
  },
  {
    id: 'x-bb-overhead-press', name: 'Standing barbell overhead press', equipment: 'Barbell', category: 'compound', pose: 'overhead_press',
    primary: ['shoulders'], secondary: ['triceps', 'core', 'upper_back'], sets: 3, reps: [5, 8], rest: 150,
    how: ['Bar at collarbone height, hands just outside shoulders, glutes and abs braced.', 'Press the bar straight up, moving your head back then through once the bar passes your forehead.', 'Lower to your collarbone under control.'],
    breathing: 'Big breath and brace before each rep; exhale at lockout.', mistakes: ['Leaning back and turning it into an incline press', 'Flared ribs'], safety: ['Keep glutes squeezed to protect your lower back'],
    plate: 'shoulder_press', picture: 'Seated dumbbell shoulder press (same overhead pressing pattern)',
  },
  {
    id: 'x-arnold-press', name: 'Arnold press', equipment: 'Dumbbells', category: 'compound', pose: 'overhead_press',
    primary: ['shoulders'], secondary: ['triceps'], sets: 3, reps: [8, 12], rest: 90,
    how: ['Start with dumbbells in front of your chest, palms facing you.', 'Rotate your palms outward as you press up overhead.', 'Reverse the rotation as you lower back to the start.'],
    breathing: B, mistakes: ['Arching the lower back', 'Rushing the rotation'], safety: ['Use lighter weight than a normal press'],
    plate: 'shoulder_press', picture: 'Seated dumbbell shoulder press (Arnold press adds a wrist rotation)',
  },
  {
    id: 'x-front-raise', name: 'Dumbbell front raise', equipment: 'Dumbbells', category: 'isolation', pose: 'lateral_raise',
    primary: ['shoulders'], secondary: ['chest'], sets: 3, reps: [10, 15], rest: 60,
    how: ['Hold dumbbells in front of your thighs.', 'Raise one or both arms straight ahead to shoulder height.', 'Lower slowly without swinging.'],
    breathing: B, mistakes: ['Swinging the torso', 'Going above shoulder height'], safety: ['Choose a light weight; front delts already work in every press'],
    plate: 'lateral_raise', picture: 'Dumbbell lateral raise (the front raise lifts forward instead of out to the side)',
  },
  {
    id: 'x-bb-curl', name: 'Barbell biceps curl', equipment: 'Barbell', category: 'isolation', pose: 'bicep_curl',
    primary: ['biceps'], secondary: ['forearms'], sets: 3, reps: [8, 12], rest: 75,
    how: ['Stand tall, hands shoulder width apart, elbows pinned to your sides.', 'Curl the bar up to your shoulders.', 'Lower for 2–3 seconds to full extension.'],
    breathing: B, mistakes: ['Swinging with the hips', 'Elbows drifting forward'], safety: ['Use an EZ bar if straight-bar curls bother your wrists'],
    plate: 'bicep_curl', picture: 'EZ-bar biceps curl (a straight bar curls the same way)',
  },
  {
    id: 'x-concentration-curl', name: 'Concentration curl', equipment: 'Dumbbell + bench', category: 'isolation', pose: 'bicep_curl',
    primary: ['biceps'], secondary: ['forearms'], sets: 3, reps: [10, 15], rest: 60,
    how: ['Sit on a bench with your elbow braced against the inner thigh.', 'Curl the dumbbell toward your shoulder, squeezing at the top.', 'Lower slowly to a full stretch.'],
    breathing: B, mistakes: ['Using the shoulder to swing the weight', 'Cutting the range short'], safety: ['Keep the working shoulder relaxed'],
    plate: 'bicep_curl', picture: 'EZ-bar biceps curl (single-arm seated version of the same curl)',
  },
  {
    id: 'x-close-grip-bench', name: 'Close-grip bench press', equipment: 'Barbell or EZ bar + bench', category: 'compound', pose: 'floor_press',
    primary: ['triceps'], secondary: ['chest', 'shoulders'], sets: 3, reps: [6, 10], rest: 120,
    how: ['Grip the bar about shoulder width (not narrower, to spare your wrists).', 'Lower to your lower chest, elbows tucked close to your ribs.', 'Press up until your elbows lock out.'],
    breathing: B, mistakes: ['Hands too close together', 'Elbows flaring out'], safety: ['Use a spotter or safety pins'],
    plate: 'incline_press', picture: 'Incline dumbbell press (same pressing pattern; triceps do more work here)',
  },
  {
    id: 'x-bench-dip', name: 'Bench dip', equipment: 'Bench', category: 'isolation', pose: 'tricep_extension',
    primary: ['triceps'], secondary: ['shoulders', 'chest'], sets: 3, reps: [8, 15], rest: 60,
    how: ['Hands on the edge of a bench, legs out in front, hips close to the bench.', 'Lower until elbows reach about 90°.', 'Press back up, squeezing the triceps.'],
    breathing: B, mistakes: ['Hips drifting away from the bench', 'Shoulders rolling forward'], safety: ['Stay shallow if your shoulders feel pinched'],
  },
  {
    id: 'x-wrist-curl', name: 'Dumbbell wrist curl', equipment: 'Dumbbells + bench', category: 'isolation', pose: 'bicep_curl',
    primary: ['forearms'], secondary: [], sets: 2, reps: [12, 20], rest: 45,
    how: ['Rest your forearms on your thighs, palms up, wrists hanging off the knees.', 'Curl the weight up using only your wrists.', 'Lower slowly to a full stretch.'],
    breathing: 'Breathe steadily.', mistakes: ['Lifting your forearms off your legs'], safety: ['Keep the weight light and the tempo slow'],
  },
  {
    id: 'x-front-squat', name: 'Barbell front squat', equipment: 'Barbell + rack', category: 'compound', pose: 'squat',
    primary: ['quads'], secondary: ['glutes', 'core', 'upper_back'], sets: 3, reps: [5, 8], rest: 150,
    how: ['Rest the bar on your front shoulders, elbows high.', 'Sit straight down, knees tracking over your toes.', 'Drive up through mid-foot, keeping elbows high.'],
    breathing: 'Inhale and brace at the top; exhale as you stand.', mistakes: ['Elbows dropping', 'Heels lifting'], safety: ['Set safety bars in the rack and bail forward if you fail'],
    plate: 'squat', picture: 'Barbell back squat (front squat holds the bar in front, more upright)',
  },
  {
    id: 'x-db-walking-lunge', name: 'Dumbbell walking lunge', equipment: 'Dumbbells', category: 'compound', pose: 'lunge_split',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'core'], sets: 3, reps: [10, 16], rest: 90,
    how: ['Hold a dumbbell in each hand and step forward into a long stride.', 'Lower your back knee toward the floor, front shin near vertical.', 'Drive through the front heel and step into the next lunge.'],
    breathing: B, mistakes: ['Short steps that load the knee', 'Torso collapsing forward'], safety: ['Hold on to a support if balance limits you'],
    plate: 'bulgarian_split_squat', picture: 'Bulgarian split squat (similar split stance, back foot raised)',
  },
  {
    id: 'x-db-step-up', name: 'Dumbbell step-up', equipment: 'Dumbbells + bench', category: 'compound', pose: 'lunge_split',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves'], sets: 3, reps: [8, 12], rest: 90,
    how: ['Place your whole foot on a knee-height bench, dumbbells at your sides.', 'Drive through the front heel to stand tall on the bench.', 'Lower slowly, using the working leg only.'],
    breathing: B, mistakes: ['Pushing off the back foot', 'Letting the knee cave in'], safety: ['Use a stable bench'],
    plate: 'bulgarian_split_squat', picture: 'Bulgarian split squat (single-leg pattern with the other foot on a bench)',
  },
  {
    id: 'x-db-split-squat', name: 'Dumbbell split squat', equipment: 'Dumbbells', category: 'compound', pose: 'lunge_split',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'core'], sets: 3, reps: [8, 12], rest: 90,
    how: ['Take a long staggered stance with dumbbells at your sides.', 'Lower straight down until the back knee almost touches the floor.', 'Push through the front foot to rise.'],
    breathing: B, mistakes: ['Leaning forward', 'Stance too short'], safety: ['Hold a wall for balance if needed'],
    plate: 'bulgarian_split_squat', picture: 'Bulgarian split squat (rear foot elevated; here both feet stay on the floor)',
  },
  {
    id: 'x-bb-deadlift', name: 'Conventional deadlift', equipment: 'Barbell', category: 'compound', pose: 'romanian_deadlift',
    primary: ['hamstrings', 'glutes'], secondary: ['upper_back', 'lats', 'forearms', 'core'], sets: 3, reps: [4, 6], rest: 180,
    how: ['Bar over mid-foot, hips back, grip just outside your knees, chest up and lats tight.', 'Push the floor away, keeping the bar against your legs.', 'Stand tall, then lower by hinging the hips back first.'],
    breathing: 'Big breath and brace before every rep.', mistakes: ['Rounded lower back', 'Bar drifting away from your legs'], safety: ['Stop the set when your form breaks. Use lifting straps only if your grip fails first.'],
    plate: 'rdl', picture: 'Barbell Romanian deadlift (same hinge, but a conventional deadlift starts from the floor)',
  },
  {
    id: 'x-good-morning', name: 'Barbell good morning', equipment: 'Barbell', category: 'compound', pose: 'romanian_deadlift',
    primary: ['hamstrings', 'glutes'], secondary: ['core', 'upper_back'], sets: 3, reps: [8, 12], rest: 120,
    how: ['Bar across your upper back, knees soft.', 'Push your hips back with a flat spine until you feel a hamstring stretch.', 'Squeeze your glutes to stand tall.'],
    breathing: B, mistakes: ['Squatting instead of hinging', 'Rounding the back'], safety: ['Start with just the bar'],
    plate: 'rdl', picture: 'Barbell Romanian deadlift (same hip hinge, bar held in the hands)',
  },
  {
    id: 'x-single-leg-rdl', name: 'Single-leg dumbbell Romanian deadlift', equipment: 'Dumbbell', category: 'compound', pose: 'romanian_deadlift',
    primary: ['hamstrings', 'glutes'], secondary: ['core', 'forearms'], sets: 3, reps: [8, 12], rest: 90,
    how: ['Stand on one leg holding a dumbbell in the opposite hand.', 'Hinge forward, extending the free leg behind you, back flat.', 'Squeeze the glute of the standing leg to return upright.'],
    breathing: B, mistakes: ['Opening the hips toward the ceiling', 'Locking the standing knee'], safety: ['Touch a wall with your free hand for balance'],
    plate: 'rdl', picture: 'Barbell Romanian deadlift (two-leg version of the same hinge)',
  },
  {
    id: 'x-seated-calf-raise', name: 'Seated dumbbell calf raise', equipment: 'Dumbbells + bench', category: 'isolation', pose: 'calf_raise',
    primary: ['calves'], secondary: [], sets: 3, reps: [12, 20], rest: 60,
    how: ['Sit on a bench with a dumbbell resting on your knees, balls of feet on a plate or step.', 'Lower your heels to a deep stretch.', 'Rise as high as possible and pause for 1 second.'],
    breathing: 'Breathe steadily.', mistakes: ['Bouncing', 'Short range of motion'], safety: ['Pad the dumbbell on your knee'],
    plate: 'calf_raise', picture: 'Standing dumbbell calf raise (seated version bends the knee to hit the soleus)',
  },
  {
    id: 'x-single-leg-calf-raise', name: 'Single-leg calf raise', equipment: 'Step or plate + dumbbell', category: 'isolation', pose: 'calf_raise',
    primary: ['calves'], secondary: [], sets: 3, reps: [10, 15], rest: 60,
    how: ['Stand on one foot on a step edge holding a dumbbell and a wall for balance.', 'Lower your heel below the step.', 'Rise to full height and pause.'],
    breathing: 'Breathe steadily.', mistakes: ['Bouncing', 'Bending the knee'], safety: ['Hold a wall'],
    plate: 'calf_raise', picture: 'Standing dumbbell calf raise (same movement on one leg)',
  },
  {
    id: 'x-glute-bridge', name: 'Glute bridge', equipment: 'Mat (add dumbbell)', category: 'compound', pose: 'hip_thrust',
    primary: ['glutes'], secondary: ['hamstrings', 'core'], sets: 3, reps: [12, 20], rest: 75,
    how: ['Lie on your back, knees bent, feet flat.', 'Drive through your heels to lift hips until your body forms a straight line.', 'Squeeze the glutes for a second and lower.'],
    breathing: B, mistakes: ['Arching the lower back at the top', 'Pushing through toes'], safety: ['Stop your ribs flaring by tucking your pelvis slightly'],
    plate: 'hip_thrust', picture: 'Barbell hip thrust (back on a bench; the bridge keeps your back on the floor)',
  },
  {
    id: 'x-russian-twist', name: 'Russian twist', equipment: 'Mat (dumbbell optional)', category: 'core', pose: 'plank_ball',
    primary: ['core'], secondary: [], sets: 3, reps: [16, 30], rest: 45,
    how: ['Sit leaning back about 45° with a long spine, feet down or lifted.', 'Rotate your ribcage from side to side, tapping the floor beside you.', 'Keep your hips still.'],
    breathing: 'Breathe steadily, exhale on each twist.', mistakes: ['Only moving the arms', 'Rounding the back'], safety: ['Keep feet on the floor if your back is sensitive'],
  },
  {
    id: 'x-bird-dog', name: 'Bird dog', equipment: 'Mat', category: 'core', pose: 'dead_bug_hanging',
    primary: ['core'], secondary: ['glutes', 'upper_back'], sets: 3, reps: [8, 12], rest: 45,
    how: ['On hands and knees, spine neutral.', 'Extend the opposite arm and leg until level with your torso.', 'Pause, then return without rocking.'],
    breathing: 'Exhale as you extend.', mistakes: ['Rotating the hips', 'Arching the lower back'], safety: ['Move slowly'],
    plate: 'dead_bug', picture: 'Dead bug (same opposite arm and leg pattern, on your back)',
  },
  {
    id: 'x-hollow-hold', name: 'Hollow body hold', equipment: 'Mat', category: 'core', pose: 'dead_bug_hanging',
    primary: ['core'], secondary: [], sets: 3, reps: [20, 40], unit: 'sec', rest: 45,
    how: ['Lie on your back and press the lower back into the floor.', 'Lift your shoulders and legs a few centimetres.', 'Hold, keeping the lower back flat. Bend the knees to make it easier.'],
    breathing: 'Breathe shallowly and keep the ribs down.', mistakes: ['Lower back lifting off the floor'], safety: ['Bend your knees if your back arches'],
    plate: 'dead_bug', picture: 'Dead bug (same flat-back position, on the mat)',
  },
  {
    id: 'x-incline-walk', name: 'Incline treadmill walk', equipment: 'Treadmill', category: 'cardio', pose: 'treadmill_intervals',
    primary: ['cardio'], secondary: ['glutes', 'calves'], sets: 1, reps: [20, 40], unit: 'min', rest: 0,
    how: ['Set the treadmill to a 6–12% incline and a brisk walking pace.', 'Walk tall without holding the rails.', 'Keep an effort where you can speak in short sentences.'],
    breathing: 'Breathe steadily.', mistakes: ['Holding the handrails', 'Leaning forward'], safety: ['Build up the incline gradually'],
    plate: 'treadmill_intervals', picture: 'Treadmill running (the walk is the same machine at a slower pace)',
  },
];
