import React, { useId } from 'react';
import { Info, Maximize2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PLATE_IMAGE_SRC } from '../data/exerciseIllustrations';
import { getExercisePhoto } from '../data/exercisePhotos';
import { getGuidePic } from '../data/guidePics';
import type { MuscleGroup } from '../types/fitness';
import {
  getExerciseIllustrationSpec,
  MUSCLE_LABELS,
  type ExerciseIllustrationSpec,
} from '../utils/exerciseLibrary';

interface ExerciseIllustrationProps {
  exerciseId: string;
  exerciseName: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  compact?: boolean;
  thumbnail?: boolean;
  interactive?: boolean;
  onOpenDetail?: (exerciseId: string) => void;
}

const CalloutOverlay: React.FC<{
  spec: ExerciseIllustrationSpec;
  arrowMarkerId: string;
}> = ({ spec, arrowMarkerId }) => {
  const phaseLabelY = spec.labelPosition === 'top' ? 30 : 576;
  return (
    <svg
      viewBox="0 0 900 600"
      preserveAspectRatio="xMidYMid meet"
      className="pointer-events-none absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      <defs>
        <marker
          id={arrowMarkerId}
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="6.5"
          markerHeight="6.5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#C92A2A" />
        </marker>
      </defs>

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
        {spec.startLabel}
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
        {spec.finishLabel}
      </text>

      {spec.arrows.map((arrow) => (
        <g key={arrow.id}>
          <path
            d={arrow.d}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeOpacity="0.9"
          />
          <path
            d={arrow.d}
            fill="none"
            stroke={arrow.color ?? '#C92A2A'}
            strokeWidth="2.8"
            strokeDasharray="6 3.5"
            strokeLinecap="round"
            markerEnd={`url(#${arrowMarkerId})`}
          />
        </g>
      ))}

      {spec.callouts.map((c) => {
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
  thumbnail = false,
  interactive = true,
  onOpenDetail,
}) => {
  const { openExerciseDetail } = useApp();
  const markerUid = useId().replace(/:/g, '');
  const spec = getExerciseIllustrationSpec(exerciseId);
  const imgSrc = spec ? PLATE_IMAGE_SRC[spec.plateKey] : undefined;
  const photo = getExercisePhoto(exerciseId);
  const guidePic = getGuidePic(exerciseId);

  const handleOpen = () => {
    if (!interactive) return;
    if (onOpenDetail) {
      onOpenDetail(exerciseId);
    } else {
      openExerciseDetail(exerciseId);
    }
  };

  if (guidePic) {
    const picture = thumbnail ? (
      <div className="relative aspect-[3/2] w-full rounded-xl bg-white border border-[#E6E3DD] dark:border-[#353B48] overflow-hidden shadow-xs">
        <img
          src={guidePic}
          alt={`${exerciseName}: start on the left, finish on the right`}
          loading="lazy"
          className="w-full h-full object-contain select-none"
        />
        {interactive && (
          <span className="absolute bottom-1 right-1 rounded bg-white/90 p-0.5 text-[#18191B]" aria-hidden="true">
            <Maximize2 className="w-3 h-3" />
          </span>
        )}
      </div>
    ) : (
      <div className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white p-2 sm:p-3">
        <img
          data-testid="guide-pic"
          src={guidePic}
          alt={`${exerciseName}: start on the left, finish on the right`}
          className="w-full max-w-[660px] mx-auto object-contain select-none"
        />
        <p className="mt-1 text-center text-[11px] font-semibold text-[#525866]">
          Left: start · Right: finish · Red: working muscles
        </p>
      </div>
    );
    if (!thumbnail || !interactive) return picture;
    return (
      <button
        type="button"
        onClick={handleOpen}
        aria-label={`View full form guide for ${exerciseName}`}
        className="block w-full text-left rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E6F5E]"
      >
        {picture}
      </button>
    );
  }

  if (thumbnail && photo) {
    const photoThumb = (
      <div className="relative aspect-[3/2] w-full rounded-xl bg-white border border-[#E6E3DD] dark:border-[#353B48] overflow-hidden shadow-xs">
        <img
          src={photo.frames[0]}
          alt={`${exerciseName} start position`}
          loading="lazy"
          className="w-full h-full object-contain select-none"
        />
        <span className="absolute bottom-1 right-1 rounded bg-white/90 p-0.5 text-[#18191B]" aria-hidden="true">
          <Maximize2 className="w-3 h-3" />
        </span>
      </div>
    );
    if (!interactive) return photoThumb;
    return (
      <button
        type="button"
        onClick={handleOpen}
        aria-label={`View full form guide for ${exerciseName}`}
        className="block w-full text-left rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E6F5E]"
      >
        {photoThumb}
      </button>
    );
  }

  if (thumbnail) {
    if (!spec || !imgSrc) {
      return (
        <div className="aspect-[3/2] w-full rounded-lg bg-white border border-[#E6E3DD] dark:border-[#262A34] flex items-center justify-center text-[11px] text-[#6B7280]">
          {exerciseName}
        </div>
      );
    }
    const thumbContent = (
      <div className="relative aspect-[3/2] w-full rounded-xl bg-white border border-[#E6E3DD] dark:border-[#353B48] overflow-hidden shadow-xs">
        <img
          src={imgSrc}
          alt={spec.alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="w-full h-full object-contain select-none"
        />
        <svg
          viewBox="0 0 900 600"
          preserveAspectRatio="xMidYMid meet"
          className="pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <marker
              id={`thumb-${markerUid}`}
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#C92A2A" />
            </marker>
          </defs>
          {spec.arrows.map((arrow) => (
            <path
              key={arrow.id}
              d={arrow.d}
              fill="none"
              stroke={arrow.color ?? '#C92A2A'}
              strokeWidth="4"
              strokeDasharray="8 4"
              strokeLinecap="round"
              markerEnd={`url(#thumb-${markerUid})`}
            />
          ))}
        </svg>
        {interactive && (
          <span
            aria-hidden="true"
            className="absolute bottom-1 right-1 w-4 h-4 rounded bg-white/92 border border-[#D1CEC7] text-[#18191B] inline-flex items-center justify-center shadow-xs"
          >
            <Maximize2 className="w-2.5 h-2.5" />
          </span>
        )}
      </div>
    );

    if (!interactive) return thumbContent;
    return (
      <button
        type="button"
        onClick={handleOpen}
        aria-label={`View full form guide for ${exerciseName}`}
        className="block w-full text-left rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E6F5E] transition-transform active:scale-[0.99]"
      >
        {thumbContent}
      </button>
    );
  }

  const containerWidth = compact
    ? 'w-full max-w-[400px] sm:max-w-[440px]'
    : 'w-full max-w-[560px] sm:max-w-[660px]';

  return (
    <div className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#F5F3EF] dark:bg-[#14171E] p-3 sm:p-4">
      {photo ? (
        <div className={`${containerWidth} mx-auto`}>
          <div className="grid grid-cols-2 gap-2">
            {photo.frames.map((src, i) => (
              <figure key={src} className="rounded-lg bg-white border border-[#E6E3DD] dark:border-[#353B48] overflow-hidden">
                <img
                  src={src}
                  alt={`${exerciseName} ${i === 0 ? 'start' : 'finish'} position`}
                  className="w-full aspect-square object-contain select-none"
                />
                <figcaption className="py-1 text-center text-[11px] font-semibold text-[#525866]">
                  {photo.frames.length > 1 ? (i === 0 ? '1. Start' : '2. Finish') : 'Position'}
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="mt-2 text-[11px] text-[#525866] dark:text-[#A1A7B3] text-center font-medium">
            {photo.approx
              ? `Closest picture: ${photo.source}. Your exercise: ${exerciseName}. Follow the steps below for the exact movement.`
              : `Picture: ${photo.source}`}
            <div className="mt-0.5 text-[10px] opacity-70">Illustration: Everkinetic via open-exercise-muscles, CC BY-SA 4.0</div>
          </div>
        </div>
      ) : spec && imgSrc ? (
        <div className={`${containerWidth} mx-auto`}>
          {interactive ? (
            <button
              type="button"
              onClick={handleOpen}
              aria-label={`Open full-screen anatomy and technique guide for ${exerciseName}`}
              className="group relative block w-full text-left rounded-lg bg-white border border-[#E6E3DD] dark:border-[#3A4150] overflow-hidden shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E6F5E]"
            >
              <div className="relative aspect-[3/2] w-full bg-white">
                <img
                  src={imgSrc}
                  alt={spec.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain select-none"
                />
                <CalloutOverlay spec={spec} arrowMarkerId={`arrow-${markerUid}`} />
              </div>
              <span
                aria-hidden="true"
                className="absolute top-2.5 right-2.5 rounded-lg bg-[#18191B]/80 text-white px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity"
              >
                <Maximize2 className="w-3 h-3" />
                Full Guide
              </span>
            </button>
          ) : (
            <div className="relative aspect-[3/2] w-full rounded-lg bg-white border border-[#E6E3DD] dark:border-[#3A4150] overflow-hidden shadow-xs">
              <img
                src={imgSrc}
                alt={spec.alt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain select-none"
              />
              <CalloutOverlay spec={spec} arrowMarkerId={`arrow-${markerUid}`} />
            </div>
          )}

          {!spec.isExactPlateMatch && (
            <div className="mt-2 text-[11px] text-[#525866] dark:text-[#A1A7B3] text-center font-medium">
              Closest photo: {spec.plateShows}. Your exercise: {exerciseName}. Follow the steps below for the exact movement.
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg bg-white dark:bg-[#0F1115] border border-dashed border-[#D6D2C9] dark:border-[#2E3440] p-4 sm:p-5 text-left space-y-2">
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-[#18191B] dark:text-[#F3F4F6]">
                Form Reference for {exerciseName}
              </div>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 leading-relaxed">
                Follow the primary/secondary muscle breakdown and step-by-step execution cues below.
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
        {(spec || photo) && (
          <span className="inline-flex items-start gap-1.5">
            <span className="inline-block w-2.5 h-2.5 shrink-0 mt-0.5 rounded-sm bg-[#9CA3AF]" aria-hidden="true" />
            <span>Inactive: Grayscale</span>
          </span>
        )}
      </div>
    </div>
  );
};
