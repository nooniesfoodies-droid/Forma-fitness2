import React from 'react';
import { Info } from 'lucide-react';
import bentRowImg from '../assets/images/bent_row_anatomy_guide_1796810555043.jpg';
import bulgarianSplitImg from '../assets/images/bulgarian_split_squat_guide_1796810882693.jpg';
import ezBicepCurlImg from '../assets/images/ez_bicep_curl_guide_1796810881774.jpg';
import inclinePressImg from '../assets/images/incline_db_press_guide_1796810881753.jpg';
import lateralRaiseImg from '../assets/images/lateral_raise_db_guide_1796810880836.jpg';
import pullupImg from '../assets/images/pullup_anatomy_guide_1796810555622.jpg';
import rdlImg from '../assets/images/rdl_anatomy_guide_1796810552518.jpg';
import shoulderPressImg from '../assets/images/shoulder_press_anatomy_guide_1796810554555.jpg';
import squatImg from '../assets/images/squat_anatomy_guide_1796810553260.jpg';
import stationaryBikeImg from '../assets/images/stationary_bike_guide_1796810883322.jpg';
import type { MuscleGroup } from '../types/fitness';

interface ExerciseIllustrationProps {
  exerciseId: string;
  exerciseName: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  compact?: boolean;
}

interface CalloutItem {
  label: string;
  lx: number; // label anchor x (0..900)
  ly: number; // label baseline y (0..600)
  tx: number; // pointer target x on muscle
  ty: number; // pointer target y on muscle
  align?: 'start' | 'end';
  isSecondary?: boolean;
}

interface AnatomicalIllustrationAsset {
  src: string;
  alt: string;
  startLabel: string;
  finishLabel: string;
  labelPosition?: 'top' | 'bottom';
  callouts: CalloutItem[];
}

const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  shoulders: 'Deltoids (Shoulders)',
  upper_back: 'Upper Back & Rhomboids',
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

const BIKE_GUIDE: AnatomicalIllustrationAsset = {
  src: stationaryBikeImg,
  alt: 'Anatomical two-phase upright cycling guide on a female model highlighting primary quadriceps in red and secondary glutes and calves in lighter red',
  startLabel: '1. Top Pedal Stroke',
  finishLabel: '2. Power Downstroke',
  labelPosition: 'top',
  callouts: [
    { label: 'Gluteus Maximus', lx: 502, ly: 294, tx: 586, ty: 298, align: 'end', isSecondary: true },
    { label: 'Quadriceps', lx: 502, ly: 348, tx: 644, ty: 332, align: 'end', isSecondary: false },
    { label: 'Gastrocnemius', lx: 502, ly: 416, tx: 644, ty: 416, align: 'end', isSecondary: true },
  ],
};

// Strict 1-to-1 exercise-specific verified anatomical assets (never guessed or swapped for mismatched equipment)
const EXERCISE_ANATOMY_ASSETS: Record<string, AnatomicalIllustrationAsset> = {
  'seated-db-shoulder-press': {
    src: shoulderPressImg,
    alt: 'Anatomical two-phase Seated Dumbbell Shoulder Press guide on a female model highlighting deltoids in deep red and triceps in lighter red',
    startLabel: '1. Starting Position',
    finishLabel: '2. Overhead Lockout',
    callouts: [
      { label: 'Triceps Brachii', lx: 486, ly: 148, tx: 592, ty: 158, align: 'end', isSecondary: true },
      { label: 'Anterior & Lateral Deltoid', lx: 486, ly: 205, tx: 626, ty: 208, align: 'end', isSecondary: false },
      { label: 'Upper Pectorals', lx: 486, ly: 262, tx: 668, ty: 228, align: 'end', isSecondary: true },
    ],
  },
  'bb-bent-over-row': {
    src: bentRowImg,
    alt: 'Anatomical two-phase Barbell Bent-Over Row guide on a female model highlighting rhomboids, posterior deltoids, lats, and biceps',
    startLabel: '1. Hip-Hinge Start',
    finishLabel: '2. Pull to Lower Ribs',
    callouts: [
      { label: 'Rhomboids & Mid-Traps', lx: 520, ly: 156, tx: 684, ty: 184, align: 'end', isSecondary: false },
      { label: 'Posterior Deltoid', lx: 520, ly: 214, tx: 632, ty: 196, align: 'end', isSecondary: false },
      { label: 'Latissimus Dorsi', lx: 520, ly: 274, tx: 674, ty: 238, align: 'end', isSecondary: false },
      { label: 'Biceps Brachii', lx: 520, ly: 332, tx: 614, ty: 244, align: 'end', isSecondary: true },
    ],
  },
  'incline-db-press': {
    src: inclinePressImg,
    alt: 'Anatomical two-phase Incline Dumbbell Chest Press guide on a female model highlighting upper chest and anterior deltoids in red and triceps in lighter red',
    startLabel: '1. Lowered Start',
    finishLabel: '2. Top Press Lockout',
    callouts: [
      { label: 'Triceps Brachii', lx: 520, ly: 158, tx: 662, ty: 194, align: 'end', isSecondary: true },
      { label: 'Anterior Deltoid', lx: 520, ly: 212, tx: 680, ty: 224, align: 'end', isSecondary: false },
      { label: 'Pectoralis Major', lx: 520, ly: 264, tx: 706, ty: 236, align: 'end', isSecondary: false },
    ],
  },
  'db-lateral-raise': {
    src: lateralRaiseImg,
    alt: 'Anatomical two-phase Standing Dumbbell Lateral Raise guide on a female model highlighting lateral deltoids in red and upper trapezius in lighter red',
    startLabel: '1. Starting Position',
    finishLabel: '2. Shoulder-Height Abduction',
    labelPosition: 'top',
    callouts: [
      { label: 'Upper Trapezius', lx: 586, ly: 96, tx: 658, ty: 126, align: 'end', isSecondary: true },
      { label: 'Lateral Deltoid', lx: 604, ly: 248, tx: 640, ty: 134, align: 'end', isSecondary: false },
    ],
  },
  'ez-bicep-curl': {
    src: ezBicepCurlImg,
    alt: 'Anatomical two-phase EZ-Bar Bicep Curl guide on a female model highlighting biceps brachii in red and forearm flexors in lighter red',
    startLabel: '1. Full Arm Extension',
    finishLabel: '2. Top Elbow Flexion',
    callouts: [
      { label: 'Brachioradialis', lx: 506, ly: 232, tx: 626, ty: 222, align: 'end', isSecondary: true },
      { label: 'Biceps Brachii', lx: 506, ly: 284, tx: 610, ty: 244, align: 'end', isSecondary: false },
    ],
  },
  'bb-back-squat': {
    src: squatImg,
    alt: 'Anatomical two-phase Barbell Back Squat guide on a female model highlighting quadriceps and glutes in red',
    startLabel: '1. Starting Position',
    finishLabel: '2. Parallel Squat Depth',
    callouts: [
      { label: 'Core & Spine Brace', lx: 526, ly: 318, tx: 668, ty: 318, align: 'end', isSecondary: true },
      { label: 'Quadriceps', lx: 526, ly: 378, tx: 682, ty: 418, align: 'end', isSecondary: false },
      { label: 'Gluteus Maximus', lx: 526, ly: 446, tx: 604, ty: 416, align: 'end', isSecondary: false },
    ],
  },
  'bb-rdl': {
    src: rdlImg,
    alt: 'Anatomical two-phase Barbell Romanian Deadlift guide on a female model highlighting gluteus maximus, hamstrings, and gastrocnemius',
    startLabel: '1. Hip-Hinge Bottom',
    finishLabel: '2. Standing Lockout',
    callouts: [
      { label: 'Gluteus Maximus', lx: 560, ly: 248, tx: 724, ty: 288, align: 'end', isSecondary: false },
      { label: 'Hamstrings', lx: 560, ly: 342, tx: 696, ty: 382, align: 'end', isSecondary: false },
      { label: 'Gastrocnemius', lx: 560, ly: 432, tx: 684, ty: 468, align: 'end', isSecondary: true },
    ],
  },
  'pullup-eccentric': {
    src: pullupImg,
    alt: 'Anatomical two-phase Pull-Up guide on a female model highlighting latissimus dorsi and upper back in red and biceps in lighter red',
    startLabel: '1. Extended Dead Hang',
    finishLabel: '2. Chin-Over-Bar Top',
    callouts: [
      { label: 'Rhomboids & Rear Delts', lx: 520, ly: 170, tx: 672, ty: 185, align: 'end', isSecondary: false },
      { label: 'Latissimus Dorsi', lx: 520, ly: 242, tx: 702, ty: 236, align: 'end', isSecondary: false },
      { label: 'Biceps Brachii', lx: 520, ly: 312, tx: 608, ty: 196, align: 'end', isSecondary: true },
    ],
  },
  'bulgarian-split-squat': {
    src: bulgarianSplitImg,
    alt: 'Anatomical two-phase Dumbbell Bulgarian Split Squat guide on a female model highlighting front-leg quadriceps and glutes',
    startLabel: '1. Upright Stance',
    finishLabel: '2. Split Squat Depth',
    labelPosition: 'top',
    callouts: [
      { label: 'Quadriceps (Front)', lx: 470, ly: 332, tx: 568, ty: 388, align: 'end', isSecondary: false },
      { label: 'Gluteus Maximus', lx: 470, ly: 386, tx: 618, ty: 374, align: 'end', isSecondary: false },
      { label: 'Hamstrings', lx: 492, ly: 422, tx: 596, ty: 412, align: 'end', isSecondary: true },
    ],
  },
  'bike-intervals': BIKE_GUIDE,
  'bike-zone2-cooldown': BIKE_GUIDE,
  'alt-bike-endurance': BIKE_GUIDE,
};

const CalloutOverlay: React.FC<{ asset: AnatomicalIllustrationAsset }> = ({ asset }) => {
  const phaseLabelY = asset.labelPosition === 'top' ? 30 : 576;
  return (
    <svg
      viewBox="0 0 900 600"
      preserveAspectRatio="xMidYMid meet"
      className="pointer-events-none absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      <text
        x="26"
        y={phaseLabelY}
        fontSize="15"
        fontWeight="600"
        fill="#475569"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        paintOrder="stroke"
        fontFamily="DM Sans, sans-serif"
      >
        {asset.startLabel}
      </text>
      <text
        x="874"
        y={phaseLabelY}
        textAnchor="end"
        fontSize="15"
        fontWeight="600"
        fill="#B91C1C"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        paintOrder="stroke"
        fontFamily="DM Sans, sans-serif"
      >
        {asset.finishLabel}
      </text>

    {asset.callouts.map((c) => {
      const markerFill = c.isSecondary ? '#E87E6B' : '#C92A2A';
      const textFill = c.isSecondary ? '#475569' : '#0F172A';
      return (
        <g key={c.label}>
          <line
            x1={c.lx + (c.align === 'end' ? 6 : -6)}
            y1={c.ly - 4}
            x2={c.tx}
            y2={c.ty}
            stroke="#FFFFFF"
            strokeWidth="3.8"
            strokeOpacity="0.92"
            strokeLinecap="round"
          />
          <line
            x1={c.lx + (c.align === 'end' ? 6 : -6)}
            y1={c.ly - 4}
            x2={c.tx}
            y2={c.ty}
            stroke={c.isSecondary ? '#64748B' : '#1E293B'}
            strokeWidth="1.8"
            strokeDasharray={c.isSecondary ? '4 2.5' : undefined}
            strokeLinecap="round"
          />
          <circle
            cx={c.tx}
            cy={c.ty}
            r="4.5"
            fill={markerFill}
            stroke="#FFFFFF"
            strokeWidth="1.6"
          />
          <text
            x={c.lx}
            y={c.ly}
            textAnchor={c.align ?? 'end'}
            fontSize="15.5"
            fontWeight={c.isSecondary ? '500' : '700'}
            fill={textFill}
            stroke="#FFFFFF"
            strokeWidth="4.2"
            paintOrder="stroke"
            fontFamily="DM Sans, system-ui, sans-serif"
          >
            {c.isSecondary ? `${c.label} (Sec.)` : c.label}
          </text>
        </g>
      );
    })}
    </svg>
  );
};

export const ExerciseIllustration: React.FC<ExerciseIllustrationProps> = ({
  exerciseId,
  exerciseName,
  primaryMuscles,
  secondaryMuscles,
  compact = false,
}) => {
  const asset = EXERCISE_ANATOMY_ASSETS[exerciseId];
  const containerWidth = compact
    ? 'w-full max-w-[400px] sm:max-w-[440px]'
    : 'w-full max-w-[560px] sm:max-w-[660px]';

  return (
    <div className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#F5F3EF] dark:bg-[#14171E] p-3 sm:p-4">
      {asset ? (
        <div className={`${containerWidth} mx-auto`}>
          <div className="relative aspect-[3/2] w-full rounded-lg bg-white border border-[#E6E3DD] dark:border-[#262A34] overflow-hidden shadow-xs">
            <img
              src={asset.src}
              alt={asset.alt}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain select-none"
            />
            <CalloutOverlay asset={asset} />
          </div>
        </div>
      ) : (
        <div className="rounded-lg bg-white dark:bg-[#0F1115] border border-dashed border-[#D6D2C9] dark:border-[#2E3440] p-4 sm:p-5 text-left space-y-2">
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-[#18191B] dark:text-[#F3F4F6]">
                Anatomical Illustration Unavailable for {exerciseName}
              </div>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 leading-relaxed">
                No simplified or substituted figure is shown. Use the form execution cues below alongside the target muscle breakdown.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Muscle Color Legend matching Primary (Red), Secondary (Lighter Red), Inactive (Grayscale) */}
      <div className="mt-2.5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-4 gap-y-1.5 text-xs text-[#525866] dark:text-[#A1A7B3]">
        <span className="inline-flex items-start gap-1.5">
          <span className="inline-block w-2.5 h-2.5 shrink-0 mt-0.5 rounded-sm bg-[#C92A2A]" aria-hidden="true" />
          <span>
            <strong className="font-medium text-[#18191B] dark:text-[#F3F4F6]">Primary (Red):</strong>{' '}
            {primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
          </span>
        </span>
        {secondaryMuscles.length > 0 && (
          <span className="inline-flex items-start gap-1.5">
            <span className="inline-block w-2.5 h-2.5 shrink-0 mt-0.5 rounded-sm bg-[#E87E6B]" aria-hidden="true" />
            <span>
              <strong className="font-medium text-[#18191B] dark:text-[#F3F4F6]">Secondary (Light Red):</strong>{' '}
              {secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
            </span>
          </span>
        )}
        {asset && (
          <span className="inline-flex items-start gap-1.5">
            <span className="inline-block w-2.5 h-2.5 shrink-0 mt-0.5 rounded-sm bg-[#9CA3AF]" aria-hidden="true" />
            <span>Inactive: Grayscale</span>
          </span>
        )}
      </div>
    </div>
  );
};
