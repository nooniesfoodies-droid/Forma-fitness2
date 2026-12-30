import { WEEKLY_WORKOUT_SPLIT, LIBRARY_ONLY_PROGRAMME_EXERCISES } from '../data/workoutProgram';
import { EXTRA_EXERCISES } from '../data/extraExercises';
import type {
  DayOfWeek,
  ExerciseCategory,
  ExercisePoseKey,
  MuscleGroup,
} from '../types/fitness';

export type ExerciseIllustrationPlateKey =
  | 'shoulder_press'
  | 'bent_row'
  | 'incline_press'
  | 'lateral_raise'
  | 'bicep_curl'
  | 'tricep_extension'
  | 'squat'
  | 'rdl'
  | 'hip_thrust'
  | 'calf_raise'
  | 'stationary_bike'
  | 'treadmill_intervals'
  | 'pullup'
  | 'plank_ball'
  | 'bulgarian_split_squat'
  | 'kettlebell_swing'
  | 'side_lying_hip_abduction'
  | 'dead_bug'
  | 'reverse_crunch'
  | 'side_plank'
  | 'dumbbell_pullover'
  | 'sliding_hamstring_curl';

export interface MovementArrow {
  id: string;
  d: string;
  color?: string;
}

export interface CalloutItem {
  label: string;
  lx: number;
  ly: number;
  tx: number;
  ty: number;
  align?: 'start' | 'end';
  isSecondary?: boolean;
}

export interface ExerciseIllustrationSpec {
  plateKey: ExerciseIllustrationPlateKey;
  plateFilename: string;
  alt: string;
  startLabel: string;
  finishLabel: string;
  labelPosition?: 'top' | 'bottom';
  variationLabel?: string;
  /** Plain description of what the photo really shows. */
  plateShows: string;
  isExactPlateMatch: boolean;
  arrows: MovementArrow[];
  callouts: CalloutItem[];
}

export interface CatalogExercise {
  id: string;
  name: string;
  isAlternative: boolean;
  parentPrimaryId?: string;
  /** Absent for library-only exercises that are not part of the weekly programme. */
  day?: DayOfWeek;
  workoutTitle?: string;
  category: ExerciseCategory;
  equipment: string;
  poseKey: ExercisePoseKey;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  sets: number;
  repMin: number;
  repMax: number;
  repUnit: 'reps' | 'sec' | 'min';
  recommendedWeightKg: number;
  incrementKg: number;
  restSeconds: number;
  instructions: string[];
  breathing: string;
  commonMistakes: string[];
  safetyTips: string[];
  alternativeIds: string[];
  /** True for library-only exercises (not in the weekly programme). */
  isLibraryOnly?: boolean;
}

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  shoulders: 'Deltoids (Shoulders)',
  upper_back: 'Upper Back & Rhomboids',
  lower_back: 'Lower Back (Erector Spinae)',
  lats: 'Latissimus Dorsi',
  chest: 'Pectoralis Major',
  biceps: 'Biceps Brachii',
  triceps: 'Triceps Brachii',
  forearms: 'Forearms & Brachioradialis',
  core: 'Rectus Abdominis & Core',
  glutes: 'Gluteus Maximus',
  quads: 'Quadriceps',
  hamstrings: 'Hamstrings',
  calves: 'Gastrocnemius & Soleus',
  cardio: 'Cardiorespiratory System',
};

export const PLATE_SHOWS: Record<ExerciseIllustrationPlateKey, string> = {
  shoulder_press: 'seated dumbbell shoulder press',
  bent_row: 'barbell bent-over row',
  incline_press: 'incline dumbbell press',
  lateral_raise: 'standing dumbbell lateral raise',
  bicep_curl: 'EZ-bar biceps curl',
  tricep_extension: 'seated overhead dumbbell triceps extension',
  squat: 'barbell back squat',
  rdl: 'barbell Romanian deadlift',
  hip_thrust: 'barbell hip thrust on a bench',
  calf_raise: 'standing dumbbell calf raise',
  stationary_bike: 'stationary bike riding',
  treadmill_intervals: 'treadmill running',
  pullup: 'pull-up',
  plank_ball: 'forearm plank on a stability ball',
  bulgarian_split_squat: 'Bulgarian split squat',
  kettlebell_swing: 'kettlebell swing',
  side_lying_hip_abduction: 'side-lying hip abduction',
  dead_bug: 'dead bug',
  reverse_crunch: 'reverse crunch on a mat',
  side_plank: 'side plank',
  dumbbell_pullover: 'dumbbell pullover',
  sliding_hamstring_curl: 'bridge hamstring curl on sliders',
};

export const PLATE_FILENAMES: Record<ExerciseIllustrationPlateKey, string> = {
  shoulder_press: 'shoulder_press_anatomy_guide_1796810554555.jpg',
  bent_row: 'bent_row_anatomy_guide_1796810555043.jpg',
  incline_press: 'incline_db_press_guide_1796810881753.jpg',
  lateral_raise: 'lateral_raise_db_guide_1796810880836.jpg',
  bicep_curl: 'ez_bicep_curl_guide_1796810881774.jpg',
  tricep_extension: 'tricep_extension_anatomy_guide_1796912127127.jpg',
  squat: 'squat_anatomy_guide_1796810553260.jpg',
  rdl: 'rdl_anatomy_guide_1796810552518.jpg',
  hip_thrust: 'hip_thrust_anatomy_guide_1796912125366.jpg',
  calf_raise: 'calf_raise_anatomy_guide_1796912130305.jpg',
  stationary_bike: 'stationary_bike_guide_1796810883322.jpg',
  treadmill_intervals: 'treadmill_intervals_anatomy_guide_1796912126905.jpg',
  pullup: 'pullup_anatomy_guide_1796810555622.jpg',
  plank_ball: 'plank_ball_anatomy_guide_1796912127542.jpg',
  bulgarian_split_squat: 'bulgarian_split_squat_guide_1796810882693.jpg',
  kettlebell_swing: 'kettlebell_swing_anatomy_guide_1796912126191.jpg',
  side_lying_hip_abduction: 'side_lying_hip_abduction_guide_1796913634019.jpg',
  dead_bug: 'dead_bug_anatomy_guide_1796913635170.jpg',
  reverse_crunch: 'reverse_crunch_anatomy_guide_1796913635621.jpg',
  side_plank: 'side_plank_anatomy_guide_1796913636433.jpg',
  dumbbell_pullover: 'dumbbell_pullover_anatomy_guide_1796913636672.jpg',
  sliding_hamstring_curl: 'sliding_hamstring_curl_guide_1796913636572.jpg',
};

interface PlateBaseTemplate {
  plateKey: ExerciseIllustrationPlateKey;
  alt: string;
  startLabel: string;
  finishLabel: string;
  labelPosition?: 'top' | 'bottom';
  arrows: MovementArrow[];
  callouts: CalloutItem[];
}

const PLATE_TEMPLATES: Record<ExerciseIllustrationPlateKey, PlateBaseTemplate> = {
  shoulder_press: {
    plateKey: 'shoulder_press',
    alt: 'Anatomical two-phase shoulder press guide on a female model highlighting deltoids in red and triceps in lighter red',
    startLabel: '1. Starting Position',
    finishLabel: '2. Overhead Lockout',
    arrows: [{ id: 'press-up', d: 'M 738 232 L 738 118' }],
    callouts: [
      { label: 'Triceps Brachii', lx: 486, ly: 148, tx: 592, ty: 158, align: 'end', isSecondary: true },
      { label: 'Anterior & Lateral Deltoid', lx: 486, ly: 205, tx: 626, ty: 208, align: 'end', isSecondary: false },
      { label: 'Upper Pectorals', lx: 486, ly: 262, tx: 668, ty: 228, align: 'end', isSecondary: true },
    ],
  },
  bent_row: {
    plateKey: 'bent_row',
    alt: 'Anatomical two-phase bent-over row guide on a female model highlighting rhomboids, posterior deltoids, lats, and biceps',
    startLabel: '1. Hip-Hinge Start',
    finishLabel: '2. Pull to Lower Ribs',
    arrows: [{ id: 'row-pull', d: 'M 605 292 Q 618 250 634 224' }],
    callouts: [
      { label: 'Rhomboids & Mid-Traps', lx: 520, ly: 156, tx: 684, ty: 184, align: 'end', isSecondary: false },
      { label: 'Posterior Deltoid', lx: 520, ly: 214, tx: 632, ty: 196, align: 'end', isSecondary: false },
      { label: 'Latissimus Dorsi', lx: 520, ly: 274, tx: 674, ty: 238, align: 'end', isSecondary: false },
      { label: 'Biceps Brachii', lx: 520, ly: 332, tx: 614, ty: 244, align: 'end', isSecondary: true },
    ],
  },
  incline_press: {
    plateKey: 'incline_press',
    alt: 'Anatomical two-phase chest press guide on a female model highlighting pectoralis major and anterior deltoids in red and triceps in lighter red',
    startLabel: '1. Lowered Start',
    finishLabel: '2. Top Press Lockout',
    arrows: [{ id: 'chest-press-up', d: 'M 744 252 L 744 142' }],
    callouts: [
      { label: 'Triceps Brachii', lx: 520, ly: 158, tx: 662, ty: 194, align: 'end', isSecondary: true },
      { label: 'Anterior Deltoid', lx: 520, ly: 212, tx: 680, ty: 224, align: 'end', isSecondary: false },
      { label: 'Pectoralis Major', lx: 520, ly: 264, tx: 706, ty: 236, align: 'end', isSecondary: false },
    ],
  },
  lateral_raise: {
    plateKey: 'lateral_raise',
    alt: 'Anatomical two-phase lateral raise guide on a female model highlighting lateral deltoids in red and upper trapezius in lighter red',
    startLabel: '1. Starting Position',
    finishLabel: '2. Shoulder-Height Abduction',
    labelPosition: 'top',
    arrows: [
      { id: 'lat-raise-l', d: 'M 548 250 Q 528 182 546 125' },
      { id: 'lat-raise-r', d: 'M 784 250 Q 804 182 786 125' },
    ],
    callouts: [
      { label: 'Upper Trapezius', lx: 586, ly: 96, tx: 658, ty: 126, align: 'end', isSecondary: true },
      { label: 'Lateral Deltoid', lx: 604, ly: 248, tx: 640, ty: 134, align: 'end', isSecondary: false },
    ],
  },
  bicep_curl: {
    plateKey: 'bicep_curl',
    alt: 'Anatomical two-phase bicep curl guide on a female model highlighting biceps brachii in red and forearm flexors in lighter red',
    startLabel: '1. Full Arm Extension',
    finishLabel: '2. Top Elbow Flexion',
    arrows: [{ id: 'curl-arc', d: 'M 546 278 Q 530 232 562 198' }],
    callouts: [
      { label: 'Brachioradialis', lx: 506, ly: 232, tx: 626, ty: 222, align: 'end', isSecondary: true },
      { label: 'Biceps Brachii', lx: 506, ly: 284, tx: 610, ty: 244, align: 'end', isSecondary: false },
    ],
  },
  tricep_extension: {
    plateKey: 'tricep_extension',
    alt: 'Anatomical two-phase tricep extension guide on a female model highlighting triceps brachii in red and anterior deltoids and core in lighter red',
    startLabel: '1. Bent-Elbow Stretch',
    finishLabel: '2. Overhead Lockout',
    arrows: [{ id: 'tri-ext-up', d: 'M 594 176 Q 584 115 612 68' }],
    callouts: [
      { label: 'Triceps Brachii', lx: 506, ly: 170, tx: 628, ty: 195, align: 'end', isSecondary: false },
      { label: 'Anterior Deltoid', lx: 506, ly: 232, tx: 676, ty: 205, align: 'end', isSecondary: true },
      { label: 'Core Stabilisers', lx: 506, ly: 294, tx: 672, ty: 318, align: 'end', isSecondary: true },
    ],
  },
  squat: {
    plateKey: 'squat',
    alt: 'Anatomical two-phase squat guide on a female model highlighting quadriceps and glutes in red',
    startLabel: '1. Starting Position',
    finishLabel: '2. Parallel Squat Depth',
    arrows: [{ id: 'squat-depth', d: 'M 744 190 L 744 298' }],
    callouts: [
      { label: 'Core & Spine Brace', lx: 526, ly: 318, tx: 668, ty: 318, align: 'end', isSecondary: true },
      { label: 'Quadriceps', lx: 526, ly: 378, tx: 682, ty: 418, align: 'end', isSecondary: false },
      { label: 'Gluteus Maximus', lx: 526, ly: 446, tx: 604, ty: 416, align: 'end', isSecondary: false },
    ],
  },
  rdl: {
    plateKey: 'rdl',
    alt: 'Anatomical two-phase Romanian deadlift hip-hinge guide on a female model highlighting gluteus maximus, hamstrings, and calves',
    startLabel: '1. Hip-Hinge Bottom',
    finishLabel: '2. Standing Lockout',
    arrows: [{ id: 'rdl-drive', d: 'M 695 292 L 695 210' }],
    callouts: [
      { label: 'Gluteus Maximus', lx: 560, ly: 248, tx: 724, ty: 288, align: 'end', isSecondary: false },
      { label: 'Hamstrings', lx: 560, ly: 342, tx: 696, ty: 382, align: 'end', isSecondary: false },
      { label: 'Gastrocnemius', lx: 560, ly: 432, tx: 684, ty: 468, align: 'end', isSecondary: true },
    ],
  },
  hip_thrust: {
    plateKey: 'hip_thrust',
    alt: 'Anatomical two-phase hip thrust guide on a female model highlighting gluteus maximus in deep red and hamstrings and core in lighter red',
    startLabel: '1. Lowered Hips',
    finishLabel: '2. Horizontal Glute Lockout',
    arrows: [{ id: 'thrust-up', d: 'M 665 448 L 665 366' }],
    callouts: [
      { label: 'Core Brace', lx: 525, ly: 245, tx: 642, ty: 315, align: 'end', isSecondary: true },
      { label: 'Gluteus Maximus', lx: 515, ly: 495, tx: 668, ty: 416, align: 'end', isSecondary: false },
      { label: 'Hamstrings', lx: 855, ly: 495, tx: 755, ty: 416, align: 'end', isSecondary: true },
    ],
  },
  calf_raise: {
    plateKey: 'calf_raise',
    alt: 'Anatomical two-phase standing calf raise guide on a female model highlighting gastrocnemius and soleus in deep red',
    startLabel: '1. Neutral Floor Stance',
    finishLabel: '2. Peak Plantarflexion',
    arrows: [{ id: 'calf-lift', d: 'M 744 548 L 744 482' }],
    callouts: [
      { label: 'Forearms (Grip)', lx: 530, ly: 256, tx: 612, ty: 245, align: 'end', isSecondary: true },
      { label: 'Gastrocnemius & Soleus', lx: 530, ly: 468, tx: 636, ty: 462, align: 'end', isSecondary: false },
    ],
  },
  stationary_bike: {
    plateKey: 'stationary_bike',
    alt: 'Anatomical two-phase upright stationary cycling guide on a female model highlighting primary quadriceps in red and secondary glutes and calves',
    startLabel: '1. Top Pedal Stroke',
    finishLabel: '2. Power Downstroke',
    labelPosition: 'top',
    arrows: [{ id: 'pedal-circle', d: 'M 652 385 A 42 42 0 1 1 698 422' }],
    callouts: [
      { label: 'Gluteus Maximus', lx: 502, ly: 294, tx: 586, ty: 298, align: 'end', isSecondary: true },
      { label: 'Quadriceps', lx: 502, ly: 348, tx: 644, ty: 332, align: 'end', isSecondary: false },
      { label: 'Gastrocnemius', lx: 502, ly: 416, tx: 644, ty: 416, align: 'end', isSecondary: true },
    ],
  },
  treadmill_intervals: {
    plateKey: 'treadmill_intervals',
    alt: 'Anatomical two-phase incline treadmill running and walking guide on a female model highlighting quadriceps, glutes, hamstrings, and calves',
    startLabel: '1. Drive Phase Stride',
    finishLabel: '2. Push-Off & Extension',
    labelPosition: 'top',
    arrows: [{ id: 'treadmill-stride', d: 'M 548 418 L 620 400' }],
    callouts: [
      { label: 'Gluteus Maximus', lx: 874, ly: 270, tx: 726, ty: 292, align: 'end', isSecondary: true },
      { label: 'Quadriceps', lx: 518, ly: 342, tx: 662, ty: 342, align: 'end', isSecondary: false },
      { label: 'Hamstrings', lx: 874, ly: 356, tx: 744, ty: 360, align: 'end', isSecondary: true },
      { label: 'Gastrocnemius', lx: 518, ly: 432, tx: 650, ty: 430, align: 'end', isSecondary: true },
    ],
  },
  pullup: {
    plateKey: 'pullup',
    alt: 'Anatomical two-phase pull-up guide on a female model highlighting latissimus dorsi and upper back in red and biceps in lighter red',
    startLabel: '1. Extended Dead Hang',
    finishLabel: '2. Chin-Over-Bar Top',
    arrows: [{ id: 'pullup-up', d: 'M 762 248 L 762 142' }],
    callouts: [
      { label: 'Rhomboids & Rear Delts', lx: 520, ly: 170, tx: 672, ty: 185, align: 'end', isSecondary: false },
      { label: 'Latissimus Dorsi', lx: 520, ly: 242, tx: 702, ty: 236, align: 'end', isSecondary: false },
      { label: 'Biceps Brachii', lx: 520, ly: 312, tx: 608, ty: 196, align: 'end', isSecondary: true },
    ],
  },
  plank_ball: {
    plateKey: 'plank_ball',
    alt: 'Anatomical two-phase stability ball plank guide on a female model highlighting rectus abdominis and core in red and deltoids and glutes in lighter red',
    startLabel: '1. Braced Forearm Plank',
    finishLabel: '2. Controlled Stability Circle',
    arrows: [{ id: 'plank-circle', d: 'M 790 360 A 38 22 0 1 1 838 360' }],
    callouts: [
      { label: 'Glutes (Hip Lock)', lx: 546, ly: 174, tx: 642, ty: 272, align: 'end', isSecondary: true },
      { label: 'Deltoids (Stabilisers)', lx: 874, ly: 148, tx: 768, ty: 222, align: 'end', isSecondary: true },
      { label: 'Rectus Abdominis & Core', lx: 640, ly: 432, tx: 692, ty: 302, align: 'end', isSecondary: false },
    ],
  },
  bulgarian_split_squat: {
    plateKey: 'bulgarian_split_squat',
    alt: 'Anatomical two-phase split squat guide on a female model highlighting front-leg quadriceps and glutes',
    startLabel: '1. Upright Stance',
    finishLabel: '2. Split Squat Depth',
    labelPosition: 'top',
    arrows: [{ id: 'split-down', d: 'M 692 252 L 692 345' }],
    callouts: [
      { label: 'Quadriceps (Front)', lx: 470, ly: 332, tx: 568, ty: 388, align: 'end', isSecondary: false },
      { label: 'Gluteus Maximus', lx: 470, ly: 386, tx: 618, ty: 374, align: 'end', isSecondary: false },
      { label: 'Hamstrings', lx: 492, ly: 422, tx: 596, ty: 412, align: 'end', isSecondary: true },
    ],
  },
  kettlebell_swing: {
    plateKey: 'kettlebell_swing',
    alt: 'Anatomical two-phase kettlebell swing hip-snap guide on a female model highlighting gluteus maximus and hamstrings in red and core and deltoids in lighter red',
    startLabel: '1. Backswing Hip Hinge',
    finishLabel: '2. Hip-Snap Chest Float',
    arrows: [{ id: 'kb-arc', d: 'M 738 336 Q 798 286 815 206' }],
    callouts: [
      { label: 'Anterior Deltoid', lx: 520, ly: 190, tx: 622, ty: 198, align: 'end', isSecondary: true },
      { label: 'Core Brace', lx: 520, ly: 288, tx: 646, ty: 290, align: 'end', isSecondary: true },
      { label: 'Gluteus Maximus', lx: 520, ly: 382, tx: 604, ty: 382, align: 'end', isSecondary: false },
      { label: 'Hamstrings', lx: 520, ly: 454, tx: 618, ty: 446, align: 'end', isSecondary: false },
    ],
  },
  side_lying_hip_abduction: {
    plateKey: 'side_lying_hip_abduction',
    alt: 'Anatomical two-phase side-lying hip abduction guide on a female model highlighting gluteus medius in red and obliques in lighter red',
    startLabel: '1. Stacked Side-Lying Base',
    finishLabel: '2. Controlled Lateral Lift',
    arrows: [{ id: 'hip-abd-lift', d: 'M 852 332 Q 868 272 848 220' }],
    callouts: [
      { label: 'Gluteus Medius & Minimus', lx: 685, ly: 176, tx: 676, ty: 282, align: 'end', isSecondary: false },
      { label: 'Obliques & Core Brace', lx: 650, ly: 432, tx: 642, ty: 312, align: 'end', isSecondary: true },
    ],
  },
  dead_bug: {
    plateKey: 'dead_bug',
    alt: 'Anatomical multi-phase dead bug guide on a female model highlighting rectus abdominis in red and anterior deltoid and hip flexors in lighter red',
    startLabel: '1. 90° Tabletop Brace',
    finishLabel: '2. Opposite Arm & Leg Reach',
    arrows: [
      { id: 'dead-bug-arm', d: 'M 518 176 Q 466 214 434 268' },
      { id: 'dead-bug-leg', d: 'M 822 254 L 876 286' },
    ],
    callouts: [
      { label: 'Rectus Abdominis & Core', lx: 625, ly: 96, tx: 628, ty: 268, align: 'end', isSecondary: false },
      { label: 'Anterior Deltoid', lx: 525, ly: 142, tx: 554, ty: 224, align: 'end', isSecondary: true },
      { label: 'Hip Flexors', lx: 785, ly: 525, tx: 696, ty: 442, align: 'end', isSecondary: true },
    ],
  },
  reverse_crunch: {
    plateKey: 'reverse_crunch',
    alt: 'Anatomical two-phase reverse crunch guide on a female model highlighting rectus abdominis in red and obliques in lighter red',
    startLabel: '1. 90° Knees Braced',
    finishLabel: '2. Pelvis Curled Upward',
    arrows: [{ id: 'rev-crunch-curl', d: 'M 786 300 Q 752 246 706 232' }],
    callouts: [
      { label: 'Rectus Abdominis (Lower Core)', lx: 645, ly: 472, tx: 668, ty: 336, align: 'end', isSecondary: false },
      { label: 'Obliques', lx: 842, ly: 472, tx: 682, ty: 360, align: 'end', isSecondary: true },
    ],
  },
  side_plank: {
    plateKey: 'side_plank',
    alt: 'Anatomical two-phase side plank guide on a female model highlighting obliques and rectus abdominis in red and deltoids and gluteus medius in lighter red',
    startLabel: '1. Elbow Under Shoulder',
    finishLabel: '2. Rigid Oblique Plank',
    arrows: [{ id: 'side-plank-up', d: 'M 608 358 L 622 296' }],
    callouts: [
      { label: 'Obliques & Core', lx: 606, ly: 120, tx: 624, ty: 274, align: 'end', isSecondary: false },
      { label: 'Deltoid Stabiliser', lx: 530, ly: 432, tx: 548, ty: 282, align: 'end', isSecondary: true },
      { label: 'Gluteus Medius', lx: 735, ly: 432, tx: 672, ty: 312, align: 'end', isSecondary: true },
    ],
  },
  dumbbell_pullover: {
    plateKey: 'dumbbell_pullover',
    alt: 'Anatomical two-phase dumbbell pullover guide on a female model highlighting latissimus dorsi and pectorals in red and triceps in lighter red',
    startLabel: '1. Pressed Over Chest',
    finishLabel: '2. Overhead Lat Stretch',
    labelPosition: 'top',
    arrows: [{ id: 'pullover-arc', d: 'M 762 152 Q 828 164 854 222' }],
    callouts: [
      { label: 'Latissimus Dorsi', lx: 555, ly: 446, tx: 646, ty: 308, align: 'end', isSecondary: false },
      { label: 'Pectoralis Major', lx: 590, ly: 220, tx: 652, ty: 265, align: 'end', isSecondary: false },
      { label: 'Triceps Brachii', lx: 622, ly: 154, tx: 734, ty: 232, align: 'end', isSecondary: true },
    ],
  },
  sliding_hamstring_curl: {
    plateKey: 'sliding_hamstring_curl',
    alt: 'Anatomical two-phase sliding hamstring curl guide on a female model highlighting hamstrings in red and glutes and calves in lighter red',
    startLabel: '1. Elevated Bridge Extended',
    finishLabel: '2. Curl Heels Under Hips',
    arrows: [{ id: 'slide-curl-in', d: 'M 852 332 L 774 332' }],
    callouts: [
      { label: 'Hamstrings', lx: 782, ly: 130, tx: 786, ty: 268, align: 'end', isSecondary: false },
      { label: 'Gluteus Maximus', lx: 660, ly: 432, tx: 714, ty: 310, align: 'end', isSecondary: true },
      { label: 'Gastrocnemius', lx: 842, ly: 432, tx: 814, ty: 292, align: 'end', isSecondary: true },
    ],
  },
};

interface ExerciseIllustrationMapping {
  plateKey: ExerciseIllustrationPlateKey;
  isExactPlateMatch: boolean;
  variationLabel?: string;
  startLabel?: string;
  finishLabel?: string;
}

const EXERCISE_PLATE_MAPPING: Record<string, ExerciseIllustrationMapping> = {
  // Exact 1:1 biomechanical matches
  'seated-db-shoulder-press': { plateKey: 'shoulder_press', isExactPlateMatch: true },
  'bb-bent-over-row': { plateKey: 'bent_row', isExactPlateMatch: true },
  'incline-db-press': { plateKey: 'incline_press', isExactPlateMatch: true },
  'db-lateral-raise': { plateKey: 'lateral_raise', isExactPlateMatch: true },
  'ez-bicep-curl': { plateKey: 'bicep_curl', isExactPlateMatch: true },
  'db-oh-tricep-ext': { plateKey: 'tricep_extension', isExactPlateMatch: true },
  'bb-back-squat': { plateKey: 'squat', isExactPlateMatch: true },
  'bb-rdl': { plateKey: 'rdl', isExactPlateMatch: true },
  'bb-hip-thrust': { plateKey: 'hip_thrust', isExactPlateMatch: true },
  'standing-calf-raises': { plateKey: 'calf_raise', isExactPlateMatch: true },
  'db-calf-raise': { plateKey: 'calf_raise', isExactPlateMatch: true },
  'bike-intervals': { plateKey: 'stationary_bike', isExactPlateMatch: true },
  'bike-zone2-cooldown': {
    plateKey: 'stationary_bike',
    isExactPlateMatch: true,
    variationLabel: 'Zone-2 conversational cadence',
  },
  'cardio-walk-cycle': {
    plateKey: 'stationary_bike',
    isExactPlateMatch: false,
    variationLabel: 'Brisk walking or moderate Zone 2–3 stationary cycling (30–40 min)',
  },
  'alt-bike-endurance': {
    plateKey: 'stationary_bike',
    isExactPlateMatch: true,
    variationLabel: 'Steady tempo intervals (75–90 RPM)',
  },
  'alt-bike-threshold': {
    plateKey: 'stationary_bike',
    isExactPlateMatch: true,
    variationLabel: 'Threshold intervals (80–90 RPM)',
  },
  'treadmill-intervals': { plateKey: 'treadmill_intervals', isExactPlateMatch: true },
  'alt-treadmill-walk-jog': {
    plateKey: 'treadmill_intervals',
    isExactPlateMatch: false,
    variationLabel: 'Incline brisk walking progression (2–5% grade)',
  },
  'alt-treadmill-walk': {
    plateKey: 'treadmill_intervals',
    isExactPlateMatch: false,
    variationLabel: 'Low-incline recovery & mobility walk',
  },
  'pullup-eccentric': { plateKey: 'pullup', isExactPlateMatch: true },
  'ball-stir-the-pot': { plateKey: 'plank_ball', isExactPlateMatch: true },
  'plank': {
    plateKey: 'plank_ball',
    isExactPlateMatch: false,
    variationLabel: 'Forearm isometric plank (keep glutes & ribs braced)',
    startLabel: '1. Elbow & Toe Alignment',
    finishLabel: '2. Rigid 30–60s Hold',
  },
  'alt-ball-plank': { plateKey: 'plank_ball', isExactPlateMatch: true },
  'bulgarian-split-squat': { plateKey: 'bulgarian_split_squat', isExactPlateMatch: true },
  'kb-swing': { plateKey: 'kettlebell_swing', isExactPlateMatch: true },
  'alt-ez-row': {
    plateKey: 'bent_row',
    isExactPlateMatch: false,
    variationLabel: 'Underhand EZ-bar row variation (supinated grip)',
  },
  'alt-db-rdl': {
    plateKey: 'rdl',
    isExactPlateMatch: false,
    variationLabel: 'Dumbbell RDL variation (same hip-hinge pattern)',
  },
  'alt-db-calf-sat': {
    plateKey: 'calf_raise',
    isExactPlateMatch: false,
  },

  // Sibling biomechanical plates with clear variation cues
  'alt-standing-bb-press': {
    plateKey: 'shoulder_press',
    isExactPlateMatch: false,
    variationLabel: 'Standing barbell overhead press (brace glutes & ribs)',
  },
  'single-arm-db-row': {
    plateKey: 'bent_row',
    isExactPlateMatch: false,
    variationLabel: 'Single-arm bench-supported row (same lat/rhomboid pull arc)',
  },
  'alt-kb-row': {
    plateKey: 'bent_row',
    isExactPlateMatch: false,
    variationLabel: 'Single-arm kettlebell row variation',
  },
  'alt-wallbar-inverted-row': {
    plateKey: 'bent_row',
    isExactPlateMatch: false,
    variationLabel: 'Supine inverted row pulling chest toward fixed bar',
  },
  'db-pullover': {
    plateKey: 'dumbbell_pullover',
    isExactPlateMatch: true,
  },
  'rear-delt-fly': {
    plateKey: 'bent_row',
    isExactPlateMatch: false,
    variationLabel: 'Wide rear-delt sweep targeting posterior deltoids & rhomboids',
    startLabel: '1. Arms Extended Down',
    finishLabel: '2. Wide Rear-Delt Sweep',
  },
  'incline-rear-delt-fly': {
    plateKey: 'bent_row',
    isExactPlateMatch: false,
    variationLabel: 'Chest-supported wide rear-delt fly (same posterior delt/rhomboid line)',
    startLabel: '1. Arms Extended Down',
    finishLabel: '2. Wide Rear-Delt Sweep',
  },
  'alt-bent-rear-fly': {
    plateKey: 'bent_row',
    isExactPlateMatch: false,
    variationLabel: 'Bent-over wide rear-delt fly variation',
    startLabel: '1. Hinged Start',
    finishLabel: '2. Wide Rear-Delt Sweep',
  },
  'alt-flat-bb-press': {
    plateKey: 'incline_press',
    isExactPlateMatch: false,
    variationLabel: 'Flat barbell bench press (mid-chest press line)',
  },
  'flat-db-chest-press': {
    plateKey: 'incline_press',
    isExactPlateMatch: false,
    variationLabel: 'Flat bench dumbbell chest press (mid-chest press path)',
    startLabel: '1. Lowered Mid-Chest',
    finishLabel: '2. Top Press Lockout',
  },
  'alt-db-floor-press': {
    plateKey: 'incline_press',
    isExactPlateMatch: false,
    variationLabel: 'Supine floor press (floor stops upper arms at 45°)',
    startLabel: '1. Upper Arms on Floor',
    finishLabel: '2. Press Overhead',
  },
  'db-floor-press': {
    plateKey: 'incline_press',
    isExactPlateMatch: false,
    variationLabel: 'Supine floor press (floor stops upper arms at 45°)',
    startLabel: '1. Upper Arms on Floor',
    finishLabel: '2. Press Overhead',
  },
  'alt-flat-db-press': {
    plateKey: 'incline_press',
    isExactPlateMatch: false,
    variationLabel: 'Flat bench dumbbell press variation',
  },
  'alt-seated-lat-raise': {
    plateKey: 'lateral_raise',
    isExactPlateMatch: false,
    variationLabel: 'Seated strict variation (zero torso momentum)',
  },
  'alt-db-supinated-curl': {
    plateKey: 'bicep_curl',
    isExactPlateMatch: false,
    variationLabel: 'Alternating supinated dumbbell curl variation',
  },
  'seated-calf-raise': {
    plateKey: 'calf_raise',
    isExactPlateMatch: false,
    variationLabel: 'Standing dumbbell calf raise (same heel raise; yours is seated with bent knees to hit the soleus)',
  },
  'pendlay-row': {
    plateKey: 'bent_row',
    isExactPlateMatch: false,
    variationLabel: 'Barbell bent-over row (same pull; Pendlay starts each rep with the bar resting on the floor)',
  },
  'db-lateral-raise-paused': { plateKey: 'lateral_raise', isExactPlateMatch: true },
  'db-incline-curl': {
    plateKey: 'bicep_curl',
    isExactPlateMatch: false,
    variationLabel: 'EZ-bar biceps curl (same curl; yours is done on a 45° incline bench with palms turning up)',
  },
  'ez-reverse-curl': {
    plateKey: 'bicep_curl',
    isExactPlateMatch: false,
    variationLabel: 'EZ-bar biceps curl (same curl; yours is done with palms facing down)',
  },
  'db-stiff-leg-deadlift': {
    plateKey: 'rdl',
    isExactPlateMatch: false,
    variationLabel: 'Barbell Romanian deadlift (same hip hinge; yours uses dumbbells with straighter knees)',
  },
  'weighted-crunch': {
    plateKey: 'reverse_crunch',
    isExactPlateMatch: false,
    variationLabel: 'Reverse crunch (also trains the abs; yours is a crunch holding a weight)',
  },
  'db-wrist-curl': {
    plateKey: 'bicep_curl',
    isExactPlateMatch: false,
    variationLabel: 'EZ-bar biceps curl (same curling motion; yours is done with the wrists only, forearms resting on your thighs)',
  },
  'seated-back-extension': {
    plateKey: 'rdl',
    isExactPlateMatch: false,
    variationLabel: 'Barbell Romanian deadlift (same hip-hinge and lower-back muscles; yours is done seated on the machine)',
  },
  'ball-crunch': {
    plateKey: 'reverse_crunch',
    isExactPlateMatch: false,
    variationLabel: 'Reverse crunch on a mat (also trains the abs; yours is a crunch over a stability ball)',
  },
  'db-hammer-curl': {
    plateKey: 'bicep_curl',
    isExactPlateMatch: false,
    variationLabel: 'Neutral palms-in hammer curl (targets brachioradialis + biceps)',
  },
  'alt-incline-db-curl': {
    plateKey: 'bicep_curl',
    isExactPlateMatch: false,
    variationLabel: '45° incline curl variation (vertical upper-arm stretch)',
  },
  'ez-skullcrusher': {
    plateKey: 'tricep_extension',
    isExactPlateMatch: false,
    variationLabel: 'Supine flat-bench EZ skullcrusher (same elbow extension line)',
    startLabel: '1. Lower Behind Forehead',
    finishLabel: '2. Full Elbow Lockout',
  },
  'alt-ez-tricep-ext': {
    plateKey: 'tricep_extension',
    isExactPlateMatch: false,
    variationLabel: 'Supine EZ-bar tricep extension variation',
    startLabel: '1. Lower Behind Crown',
    finishLabel: '2. Full Elbow Lockout',
  },
  'alt-db-kickback': {
    plateKey: 'tricep_extension',
    isExactPlateMatch: false,
    variationLabel: 'Hinged dumbbell tricep kickback (same 3-head tricep extension)',
    startLabel: '1. 90° Pinned Upper Arm',
    finishLabel: '2. Full Rear Extension',
  },
  'goblet-squat': {
    plateKey: 'squat',
    isExactPlateMatch: false,
    variationLabel: 'Front-loaded kettlebell/dumbbell goblet squat (upright chest)',
    startLabel: '1. Tall Goblet Hold',
    finishLabel: '2. Deep Squat Parallel',
  },
  'kb-goblet-squat': {
    plateKey: 'squat',
    isExactPlateMatch: false,
    variationLabel: 'Front-loaded 15 kg kettlebell goblet squat (upright torso)',
  },
  'alt-kb-goblet-squat': {
    plateKey: 'squat',
    isExactPlateMatch: false,
    variationLabel: 'Front-loaded kettlebell goblet squat variation',
  },
  'alt-db-goblet-squat': {
    plateKey: 'squat',
    isExactPlateMatch: false,
    variationLabel: 'Dumbbell goblet squat held vertically at sternum',
  },
  'alt-ball-wall-squat': {
    plateKey: 'squat',
    isExactPlateMatch: false,
    variationLabel: 'Isometric stability-ball wall squat hold at 90° knee bend',
    startLabel: '1. Wall Ball Alignment',
    finishLabel: '2. Isometric 90° Hold',
  },
  'ball-wall-squat-hold': {
    plateKey: 'squat',
    isExactPlateMatch: false,
    variationLabel: 'Isometric stability-ball wall squat hold at 90° knee bend',
    startLabel: '1. Wall Ball Alignment',
    finishLabel: '2. Isometric 90° Hold',
  },
  'alt-kb-rdl-single': {
    plateKey: 'rdl',
    isExactPlateMatch: false,
    variationLabel: 'B-Stance kickstand kettlebell RDL (80% front-leg load)',
  },
  'alt-db-swing-rdl': {
    plateKey: 'rdl',
    isExactPlateMatch: false,
    variationLabel: 'Wide sumo-stance dumbbell hinge variation',
  },
  'ball-hamstring-curl': {
    plateKey: 'sliding_hamstring_curl',
    isExactPlateMatch: false,
    variationLabel: 'Supine bridge-and-curl posterior-chain guide (stability ball or floor slider)',
  },
  'side-lying-hip-abduction': {
    plateKey: 'side_lying_hip_abduction',
    isExactPlateMatch: true,
  },
  'single-leg-hip-thrust': {
    plateKey: 'hip_thrust',
    isExactPlateMatch: false,
    variationLabel: 'Single-leg unilateral hip thrust (opposite knee tucked)',
  },
  'alt-db-hip-thrust': {
    plateKey: 'hip_thrust',
    isExactPlateMatch: false,
    variationLabel: 'Dumbbell / kettlebell balanced across hip crease',
  },
  'alt-b-stance-thrust': {
    plateKey: 'hip_thrust',
    isExactPlateMatch: false,
    variationLabel: 'B-Stance kickstand hip thrust (80–90% drive on working heel)',
  },
  'alt-wallbar-single-calf': {
    plateKey: 'calf_raise',
    isExactPlateMatch: false,
    variationLabel: 'Single-leg wall-bar calf raise variation',
  },
  'dead-bug': {
    plateKey: 'dead_bug',
    isExactPlateMatch: true,
  },
  'reverse-crunch': {
    plateKey: 'reverse_crunch',
    isExactPlateMatch: true,
  },
  'side-plank': {
    plateKey: 'side_plank',
    isExactPlateMatch: true,
  },
  'alt-reverse-wrist-curl': {
    plateKey: 'bicep_curl',
    isExactPlateMatch: false,
    variationLabel: 'EZ-bar biceps curl (same curling motion; yours is wrists only, palms down)',
  },
  'alt-ball-back-extension': {
    plateKey: 'rdl',
    isExactPlateMatch: false,
    variationLabel: 'Barbell Romanian deadlift (same hip-hinge and lower-back muscles; yours is done face-down over a ball)',
  },
  'alt-mat-crunch': {
    plateKey: 'reverse_crunch',
    isExactPlateMatch: false,
    variationLabel: 'Reverse crunch on a mat (also trains the abs; yours curls the ribs up instead)',
  },
  'alt-hanging-knee-raise': {
    plateKey: 'reverse_crunch',
    isExactPlateMatch: false,
    variationLabel: 'Wall-bar / pull-up bar hang: curl pelvis & knees upward to chest',
    startLabel: '1. Braced Bar Hang',
    finishLabel: '2. Curl Pelvis & Knees Up',
  },
  'hanging-knee-raise': {
    plateKey: 'reverse_crunch',
    isExactPlateMatch: false,
    variationLabel: 'Wall-bar / pull-up bar hang: curl pelvis & knees upward to chest',
    startLabel: '1. Braced Bar Hang',
    finishLabel: '2. Curl Pelvis & Knees Up',
  },
  'alt-floor-plank': {
    plateKey: 'plank_ball',
    isExactPlateMatch: false,
    variationLabel: 'Floor RKC forearm plank (squeeze glutes & brace ribs)',
    finishLabel: '2. Rigid Isometric Brace',
  },
  'alt-ball-crunch-deadbug': {
    plateKey: 'reverse_crunch',
    isExactPlateMatch: false,
    variationLabel: 'Supine abdominal curl / crunch variation (flex ribs gently to pelvis)',
    startLabel: '1. Supine Braced Base',
    finishLabel: '2. Rib-to-Pelvis Curl',
  },
  'alt-db-pallof-twist': {
    plateKey: 'side_plank',
    isExactPlateMatch: false,
    variationLabel: 'Seated oblique rotation (rotational core control)',
    startLabel: '1. Hinged Tall Spine',
    finishLabel: '2. Rotate Ribcage',
  },
  'alt-reverse-lunge': {
    plateKey: 'bulgarian_split_squat',
    isExactPlateMatch: false,
    variationLabel: 'Floor-stepped dumbbell reverse lunge (same unilateral pattern)',
    startLabel: '1. Upright Step Back',
    finishLabel: '2. Vertical Shin Split',
  },
  'kb-suitcase-carry': {
    plateKey: 'kettlebell_swing',
    isExactPlateMatch: false,
    variationLabel: 'Single-arm upright suitcase hold & march (anti-lateral flexion)',
    startLabel: '1. Tall Upright Brace',
    finishLabel: '2. Single-Knee March',
  },
};

export function flattenExerciseLibrary(): CatalogExercise[] {
  const list: CatalogExercise[] = [];
  const sources: { day?: DayOfWeek; title?: string; exercises: typeof LIBRARY_ONLY_PROGRAMME_EXERCISES; libOnly: boolean }[] = [
    ...WEEKLY_WORKOUT_SPLIT.map((p) => ({ day: p.day, title: p.title, exercises: p.exercises, libOnly: false })),
    { exercises: LIBRARY_ONLY_PROGRAMME_EXERCISES, libOnly: true },
  ];
  for (const plan of sources) {
    for (const ex of plan.exercises) {
      list.push({
        id: ex.id,
        name: ex.name,
        isAlternative: false,
        day: plan.day,
        ...(plan.libOnly ? { isLibraryOnly: true } : {}),
        workoutTitle: plan.title,
        category: ex.category,
        equipment: ex.equipment,
        poseKey: ex.poseKey,
        primaryMuscles: ex.primaryMuscles,
        secondaryMuscles: ex.secondaryMuscles,
        sets: ex.sets,
        repMin: ex.repMin,
        repMax: ex.repMax,
        repUnit: ex.repUnit,
        recommendedWeightKg: ex.recommendedWeightKg,
        incrementKg: ex.incrementKg,
        restSeconds: ex.restSeconds,
        instructions: ex.instructions,
        breathing: ex.breathing,
        commonMistakes: ex.commonMistakes,
        safetyTips: ex.safetyTips,
        alternativeIds: ex.alternatives.map((a) => a.id),
      });

      for (const alt of ex.alternatives) {
        list.push({
          id: alt.id,
          name: alt.name,
          isAlternative: true,
          parentPrimaryId: ex.id,
          day: plan.day,
        ...(plan.libOnly ? { isLibraryOnly: true } : {}),
          workoutTitle: plan.title,
          category: ex.category,
          equipment: alt.equipment,
          poseKey: alt.poseKey,
          primaryMuscles: alt.primaryMuscles ?? ex.primaryMuscles,
          secondaryMuscles: alt.secondaryMuscles ?? ex.secondaryMuscles,
          sets: ex.sets,
          repMin: ex.repMin,
          repMax: ex.repMax,
          repUnit: ex.repUnit,
          recommendedWeightKg: ex.recommendedWeightKg,
          incrementKg: ex.incrementKg,
          restSeconds: ex.restSeconds,
          instructions: alt.instructions,
          breathing: alt.breathing,
          commonMistakes: alt.commonMistakes,
          safetyTips: alt.safetyTips,
          alternativeIds: [ex.id, ...ex.alternatives.filter((o) => o.id !== alt.id).map((o) => o.id)],
        });
      }
    }
  }
  return list;
}

function buildExtraCatalog(): CatalogExercise[] {
  return EXTRA_EXERCISES.map((x) => {
    if (x.plate) {
      EXERCISE_PLATE_MAPPING[x.id] = {
        plateKey: x.plate,
        isExactPlateMatch: !!x.exact,
        variationLabel: x.picture,
      };
    }
    return {
      id: x.id,
      name: x.name,
      isAlternative: false,
      isLibraryOnly: true,
      category: x.category,
      equipment: x.equipment,
      poseKey: x.pose,
      primaryMuscles: x.primary,
      secondaryMuscles: x.secondary,
      sets: x.sets,
      repMin: x.reps[0],
      repMax: x.reps[1],
      repUnit: x.unit ?? 'reps',
      recommendedWeightKg: 0,
      incrementKg: x.category === 'isolation' ? 1 : 2.5,
      restSeconds: x.rest,
      instructions: x.how,
      breathing: x.breathing,
      commonMistakes: x.mistakes,
      safetyTips: x.safety,
      alternativeIds: [],
    };
  });
}

const FLAT_CATALOG = flattenExerciseLibrary();
const PROGRAMME_IDS = new Set(FLAT_CATALOG.map((c) => c.id));
// Extras that are now part of the weekly plan are listed once (as plan exercises), not again as library-only.
const CATALOG_CACHE: CatalogExercise[] = [
  ...FLAT_CATALOG,
  ...buildExtraCatalog().filter((c) => !PROGRAMME_IDS.has(c.id)),
];
const CATALOG_MAP = new Map<string, CatalogExercise>(CATALOG_CACHE.map((c) => [c.id, c]));

const LEGACY_EXERCISE_ALIASES: Record<string, string> = {
  'db-calf-raise': 'standing-calf-raises',
  'kb-goblet-squat': 'goblet-squat',
  'db-floor-press': 'flat-db-chest-press',
  'incline-rear-delt-fly': 'rear-delt-fly',
  'hanging-knee-raise': 'dead-bug',
  'ball-stir-the-pot': 'plank',
  'bike-intervals': 'cardio-walk-cycle',
  'kb-suitcase-carry': 'side-plank',
  'pullup-eccentric': 'db-pullover',
  'ball-wall-squat-hold': 'alt-ball-wall-squat',
  'alt-floor-plank': 'plank',
  'alt-db-calf-sat': 'standing-calf-raises',
};

export function findCatalogExerciseById(id: string): CatalogExercise | undefined {
  return CATALOG_MAP.get(id) ?? CATALOG_MAP.get(LEGACY_EXERCISE_ALIASES[id] ?? '');
}

export function getSameMuscleAlternatives(exerciseId: string): CatalogExercise[] {
  const target = CATALOG_MAP.get(exerciseId);
  if (!target) return [];

  const results: CatalogExercise[] = [];
  const seen = new Set<string>([exerciseId]);

  for (const directId of target.alternativeIds) {
    const match = CATALOG_MAP.get(directId);
    if (match && !seen.has(match.id)) {
      results.push(match);
      seen.add(match.id);
    }
  }

  for (const candidate of CATALOG_CACHE) {
    if (seen.has(candidate.id)) continue;
    const sharesPrimary = candidate.primaryMuscles.some((m) => target.primaryMuscles.includes(m));
    if (sharesPrimary) {
      results.push(candidate);
      seen.add(candidate.id);
      if (results.length >= 4) break;
    }
  }

  return results;
}

export function filterExerciseLibrary(opts: {
  query?: string;
  category?: ExerciseCategory | 'all';
  muscle?: MuscleGroup | 'all';
}): CatalogExercise[] {
  const q = (opts.query ?? '').trim().toLowerCase();
  const cat = opts.category ?? 'all';
  const mus = opts.muscle ?? 'all';

  return CATALOG_CACHE.filter((ex) => {
    if (cat !== 'all' && ex.category !== cat) return false;
    if (
      mus !== 'all' &&
      !ex.primaryMuscles.includes(mus) &&
      !ex.secondaryMuscles.includes(mus)
    ) {
      return false;
    }
    if (q) {
      const hay = [
        ex.name,
        ex.equipment,
        ex.workoutTitle ?? 'library',
        ex.day ?? '',
        ...ex.primaryMuscles.map((m) => MUSCLE_LABELS[m]),
        ...ex.secondaryMuscles.map((m) => MUSCLE_LABELS[m]),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}


function exerciseHaystack(ex: CatalogExercise): string {
  return [
    ex.name,
    ex.equipment,
    ex.category,
    ...ex.primaryMuscles.map((m) => `${m} ${MUSCLE_LABELS[m]}`),
    ...ex.secondaryMuscles.map((m) => `${m} ${MUSCLE_LABELS[m]}`),
  ]
    .join(' ')
    .toLowerCase()
    .replace(/[-_]/g, ' ');
}

/** Search the WHOLE library (programme + alternatives + extras) by name, equipment or muscle. */
export function searchExerciseLibrary(query: string, excludeId?: string, limit = 40): CatalogExercise[] {
  const tokens = query
    .toLowerCase()
    .replace(/[-_]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return [];
  const scored: Array<{ ex: CatalogExercise; score: number }> = [];
  for (const ex of CATALOG_CACHE) {
    if (ex.id === excludeId) continue;
    const hay = exerciseHaystack(ex);
    if (!tokens.every((t) => hay.includes(t))) continue;
    const name = ex.name.toLowerCase();
    const score = tokens.reduce((n, t) => n + (name.includes(t) ? 2 : 0), 0) + (ex.isAlternative ? 0 : 1);
    scored.push({ ex, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.ex.name.localeCompare(b.ex.name))
    .slice(0, limit)
    .map((s) => s.ex);
}

/**
 * "Suggested" replacements: other exercises that train the same primary muscle(s),
 * ranked by how much they overlap, then same category, then hand-picked alternatives first.
 */
export function getSuggestedReplacements(exerciseId: string, limit = 12): CatalogExercise[] {
  const target = CATALOG_MAP.get(exerciseId);
  if (!target) return [];
  const direct = new Set(target.alternativeIds);
  const scored: Array<{ ex: CatalogExercise; score: number }> = [];
  for (const ex of CATALOG_CACHE) {
    if (ex.id === exerciseId) continue;
    const primaryOverlap = ex.primaryMuscles.filter((m) => target.primaryMuscles.includes(m)).length;
    if (primaryOverlap === 0) continue;
    const secondaryOverlap = ex.secondaryMuscles.filter((m) => target.primaryMuscles.includes(m)).length;
    let score = primaryOverlap * 10 + secondaryOverlap;
    if (ex.category === target.category) score += 3;
    if (direct.has(ex.id)) score += 5;
    scored.push({ ex, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.ex.name.localeCompare(b.ex.name))
    .slice(0, limit)
    .map((s) => s.ex);
}

export function getExerciseIllustrationSpec(exerciseId: string): ExerciseIllustrationSpec | undefined {
  const mapping = EXERCISE_PLATE_MAPPING[exerciseId];
  if (!mapping) return undefined;
  const tpl = PLATE_TEMPLATES[mapping.plateKey];
  if (!tpl) return undefined;
  return {
    plateKey: mapping.plateKey,
    plateFilename: PLATE_FILENAMES[mapping.plateKey],
    alt: tpl.alt,
    startLabel: mapping.startLabel ?? tpl.startLabel,
    finishLabel: mapping.finishLabel ?? tpl.finishLabel,
    labelPosition: tpl.labelPosition,
    variationLabel: mapping.variationLabel,
    plateShows: PLATE_SHOWS[mapping.plateKey],
    isExactPlateMatch: mapping.isExactPlateMatch,
    arrows: tpl.arrows,
    callouts: tpl.callouts,
  };
}
