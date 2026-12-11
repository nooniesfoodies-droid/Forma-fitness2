import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  Check,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Flame,
  Scale,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Utensils,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildDailyRecapData, buildWeeklyRecapData } from '../utils/recapEngine';

interface StorySlideSpec {
  id: string;
  bgClass: string;
  barActiveClass: string;
  kickerColorClass: string;
  render: () => React.ReactNode;
}

const RingGauge: React.FC<{
  percent: number;
  centerPrimary: string;
  centerSecondary: string;
  strokeColor: string;
  trackColor?: string;
  size?: number;
}> = ({
  percent,
  centerPrimary,
  centerSecondary,
  strokeColor,
  trackColor = '#202924',
  size = 228,
}) => {
  const strokeWidth = 18;
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
        <span
          className="text-5xl font-bold tracking-tight tabular-nums leading-none"
          style={{ color: strokeColor }}
        >
          {centerPrimary}
        </span>
        <span className="mt-2 text-xs font-medium tracking-[0.14em] uppercase text-[#C7CEC7]">
          {centerSecondary}
        </span>
      </div>
    </div>
  );
};

export const RecapStoriesModal: React.FC = () => {
  const { data, todayIso, activeRecap, closeRecap } = useApp();
  const [slideIdx, setSlideIdx] = useState(0);
  const [isHeld, setIsHeld] = useState(false);

  const pointerStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef(0);
  const activeBarRef = useRef<HTMLSpanElement | null>(null);

  const dailyData = useMemo(() => {
    if (!activeRecap || activeRecap.kind !== 'daily') return null;
    return buildDailyRecapData(data, activeRecap.dateIso, todayIso);
  }, [activeRecap, data, todayIso]);

  const weeklyData = useMemo(() => {
    if (!activeRecap || activeRecap.kind !== 'weekly') return null;
    return buildWeeklyRecapData(data, activeRecap.weekStartIso, activeRecap.weekEndIso);
  }, [activeRecap, data]);

  const slides: StorySlideSpec[] = useMemo(() => {
    const showMotivation = data.profile.recapMotivationalEnabled;

    if (dailyData) {
      return [
        // Story 1: Good morning
        {
          id: 'daily-greeting',
          bgClass: 'bg-[#0E1512]',
          barActiveClass: 'bg-[#D4F09A]',
          kickerColorClass: 'text-[#869B84]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-4">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#869B84]">
                  Your Daily Recap
                </div>
                <h2 className="text-4xl font-bold tracking-tight text-white leading-[1.12]">
                  {dailyData.morningGreeting}
                </h2>
                <p className="text-base text-[#B6C2B9] leading-relaxed max-w-[30ch]">
                  {dailyData.morningSubtitle}
                </p>
              </div>

              <div className="my-auto py-6">
                <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-5 space-y-3">
                  <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#9EB39C]">
                    Reviewing Yesterday
                  </div>
                  <div className="text-xl font-semibold text-white">{dailyData.formattedDate}</div>
                  <div className="text-sm text-[#B6C2B9]">
                    {dailyData.isRestDay
                      ? 'Scheduled Sunday rest & recovery day'
                      : `Scheduled split: ${dailyData.scheduledTitle}`}
                  </div>
                </div>
              </div>

              <div className="text-center space-y-3">
                {showMotivation && (
                  <p className="text-sm text-[#D7E2D8]">
                    Progress is built one honest day at a time.
                  </p>
                )}
                <div className="text-xs font-medium text-[#7C8D7E]">Tap to continue</div>
              </div>
            </div>
          ),
        },
        // Story 2: Yesterday in numbers
        {
          id: 'daily-numbers',
          bgClass: 'bg-[#0E1512]',
          barActiveClass: 'bg-[#D4F09A]',
          kickerColorClass: 'text-[#869B84]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#869B84]">
                  Yesterday In Numbers
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                  {dailyData.goalsCompleted >= 4
                    ? 'Strong follow-through.'
                    : dailyData.isSparseData
                    ? 'Baseline overview.'
                    : 'Steady daily steps.'}
                </h2>
                <p className="text-sm text-[#B6C2B9] leading-relaxed">
                  {dailyData.yesterdayScoreSubtitle}
                </p>
              </div>

              <div className="flex justify-center my-2">
                <RingGauge
                  percent={(dailyData.goalsCompleted / dailyData.goalsTotal) * 100}
                  centerPrimary={`${dailyData.goalsCompleted}/${dailyData.goalsTotal}`}
                  centerSecondary="Goals Completed"
                  strokeColor="#D4F09A"
                  trackColor="#202924"
                  size={210}
                />
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-1 gap-1.5 rounded-2xl bg-white/[0.04] border border-white/[0.07] p-3.5 text-xs">
                  {dailyData.goals.map((g) => (
                    <div key={g.id} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[#DCE4DC] truncate">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            g.completed
                              ? 'bg-[#D4F09A]'
                              : g.logged
                              ? 'bg-[#869B84]/50'
                              : 'bg-white/20'
                          }`}
                        />
                        <span className="truncate">{g.label}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[11px] text-[#A2B3A4] shrink-0">
                        {g.detail}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="text-center text-xs font-medium text-[#7C8D7E] pt-1">
                  Tap to continue
                </div>
              </div>
            </div>
          ),
        },
        // Story 3: Nutrition performance (Ref #2 midnight indigo layout)
        {
          id: 'daily-nutrition',
          bgClass: 'bg-[#121124]',
          barActiveClass: 'bg-[#B7A6F6]',
          kickerColorClass: 'text-[#A598DF]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A598DF]">
                  Nutrition
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                  {dailyData.nutritionHeadline}
                </h2>
                {dailyData.hasFoodLogs ? (
                  <div className="pt-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-bold tracking-tight font-mono tabular-nums text-white">
                        {dailyData.caloriesConsumed.toLocaleString()}
                      </span>
                      <span className="text-sm font-medium text-[#A598DF]">kcal</span>
                    </div>
                    <div className="text-sm text-[#B5A9EB] mt-0.5 font-mono tabular-nums">
                      {dailyData.caloriesPct}% of your {dailyData.calorieTarget.toLocaleString()} kcal target
                    </div>
                  </div>
                ) : (
                  <div className="pt-1 text-sm text-[#C7C2DE]">
                    No meals logged for {dailyData.formattedDate}. Target:{' '}
                    <span className="font-mono">{dailyData.calorieTarget.toLocaleString()} kcal</span>
                  </div>
                )}
              </div>

              <div className="space-y-4 my-auto py-3">
                {[
                  {
                    label: 'Protein',
                    val: dailyData.proteinConsumedG,
                    target: dailyData.proteinTargetG,
                    pct: dailyData.proteinPct,
                    bar: 'bg-[#B7A6F6]',
                  },
                  {
                    label: 'Carbs',
                    val: dailyData.carbsConsumedG,
                    target: dailyData.carbsTargetG,
                    pct: dailyData.carbsPct,
                    bar: 'bg-[#F2C58F]',
                  },
                  {
                    label: 'Fat',
                    val: dailyData.fatConsumedG,
                    target: dailyData.fatTargetG,
                    pct: dailyData.fatPct,
                    bar: 'bg-[#86D7B2]',
                  },
                ].map((m) => (
                  <div key={m.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-white">{m.label}</span>
                      <span className="font-mono tabular-nums text-xs text-[#D5D1EC]">
                        {dailyData.hasFoodLogs ? `${m.val} / ${m.target} g` : `— / ${m.target} g`}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${m.bar} transition-all duration-700`}
                        style={{ width: `${dailyData.hasFoodLogs ? Math.min(100, m.pct) : 0}%` }}
                      />
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between text-xs text-[#A598DF] pt-1 font-mono tabular-nums">
                  <span>Daily fibre guidance: {dailyData.fibreTargetG} g/day</span>
                  {dailyData.hasFoodLogs && (
                    <span>{dailyData.nutritionGoalsMetCount}/4 targets met</span>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B7A6F6]">
                    Today&apos;s Focus
                  </div>
                  <p className="text-sm text-[#E8E6F7] leading-relaxed">
                    {dailyData.nutritionSuggestion}
                  </p>
                </div>
                <div className="text-center text-xs font-medium text-[#8C84B8]">
                  Tap to continue
                </div>
              </div>
            </div>
          ),
        },
        // Story 4: Training & Movement
        {
          id: 'daily-training',
          bgClass: 'bg-[#0F1A1A]',
          barActiveClass: 'bg-[#7DE2C4]',
          kickerColorClass: 'text-[#7BCBB4]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7BCBB4]">
                  Training &amp; Movement
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                  {dailyData.trainingHeadline}
                </h2>
                <p className="text-sm text-[#B9D4CD] leading-relaxed">
                  {dailyData.trainingFeedback}
                </p>
              </div>

              <div className="space-y-3 my-auto py-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs text-[#7BCBB4]">
                      <Dumbbell className="w-3.5 h-3.5" />
                      {dailyData.isRestDay ? 'Recovery Day' : 'Volume Lifted'}
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-white">
                      {dailyData.workoutCompleted
                        ? `${dailyData.totalVolumeKg.toLocaleString()} kg`
                        : dailyData.isRestDay
                        ? 'Planned Rest'
                        : 'Not logged'}
                    </div>
                    <div className="text-[11px] text-[#9FBAB2]">
                      {dailyData.workoutCompleted
                        ? `${dailyData.exercisesCompletedCount} exercises · ${dailyData.workoutDurationMin} min`
                        : dailyData.scheduledTitle}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs text-[#7BCBB4]">
                      <Activity className="w-3.5 h-3.5" />
                      Daily Steps
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-white">
                      {dailyData.hasStepLogs ? dailyData.steps.toLocaleString() : 'Not logged'}
                    </div>
                    <div className="text-[11px] text-[#9FBAB2] font-mono tabular-nums">
                      Goal {dailyData.stepTarget.toLocaleString()} ({dailyData.stepPct}%)
                    </div>
                  </div>
                </div>

                {dailyData.cardioMinutes > 0 && (
                  <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] px-4 py-3 flex items-center justify-between text-xs text-[#D5EBE5]">
                    <span>Active walking &amp; cardio logged</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {dailyData.cardioMinutes} min
                    </span>
                  </div>
                )}

                {dailyData.personalRecords.length > 0 && (
                  <div className="rounded-2xl bg-[#7DE2C4]/10 border border-[#7DE2C4]/30 p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7DE2C4]">
                      <Award className="w-4 h-4" />
                      Personal Record Achieved
                    </div>
                    {dailyData.personalRecords.slice(0, 2).map((pr) => (
                      <div key={pr.exerciseId} className="text-sm text-white font-medium">
                        {pr.exerciseName} —{' '}
                        <span className="font-mono text-[#7DE2C4]">
                          {pr.weightKg} kg × {pr.reps}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="text-center text-xs font-medium text-[#709A8E]">
                Tap to continue
              </div>
            </div>
          ),
        },
        // Story 5: Hydration
        {
          id: 'daily-hydration',
          bgClass: 'bg-[#0C1724]',
          barActiveClass: 'bg-[#7CC7F0]',
          kickerColorClass: 'text-[#7AB7D9]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7AB7D9]">
                  Hydration
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                  {dailyData.hydrationHeadline}
                </h2>
              </div>

              <div className="flex flex-col items-center gap-5 my-auto py-3">
                <RingGauge
                  percent={dailyData.hasWaterLogs ? dailyData.waterPct : 0}
                  centerPrimary={dailyData.hasWaterLogs ? `${dailyData.waterPct}%` : '—'}
                  centerSecondary="Of Daily Goal"
                  strokeColor="#7CC7F0"
                  trackColor="#182B3E"
                  size={200}
                />
                <div className="text-center space-y-1">
                  <div className="text-2xl font-bold font-mono tabular-nums text-white flex items-center justify-center gap-2">
                    <Droplets className="w-5 h-5 text-[#7CC7F0]" />
                    {dailyData.hasWaterLogs
                      ? `${dailyData.waterMl.toLocaleString()} ml`
                      : 'Not logged'}
                  </div>
                  <div className="text-xs font-mono text-[#96BBD4]">
                    Daily target: {dailyData.waterTargetMl.toLocaleString()} ml
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7CC7F0]">
                    Practical Hydration Tip
                  </div>
                  <p className="text-sm text-[#DCECF7] leading-relaxed">
                    {dailyData.hydrationTip}
                  </p>
                </div>
                <div className="text-center text-xs font-medium text-[#6990AC]">
                  Tap to continue
                </div>
              </div>
            </div>
          ),
        },
        // Story 6: Your wins (Ref #3 exact obsidian-amber trophy card)
        {
          id: 'daily-wins',
          bgClass: 'bg-[#18150D]',
          barActiveClass: 'bg-[#E3BE78]',
          kickerColorClass: 'text-[#C8A668]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-5">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C8A668]">
                  Your Biggest Wins
                </div>
                <Trophy className="w-9 h-9 text-[#E3BE78]" strokeWidth={1.75} />
                <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                  Look what you achieved.
                </h2>
              </div>

              <div className="space-y-4 my-auto py-4">
                {dailyData.wins.map((win, idx) => (
                  <div key={idx} className="flex items-start gap-3.5">
                    <div className="w-6 h-6 rounded-full border border-[#C8A668]/70 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5 text-[#E3BE78]" />
                    </div>
                    <p className="text-base text-[#F4EFE4] leading-snug">{win}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                {showMotivation && (
                  <p className="text-sm text-[#D6C7A9]">{dailyData.winsQuote}</p>
                )}
                <div className="text-center text-xs font-medium text-[#A28A5B]">
                  Tap to continue
                </div>
              </div>
            </div>
          ),
        },
        // Story 7: Room for improvement (supportive, non-shaming)
        {
          id: 'daily-improve',
          bgClass: 'bg-[#17121E]',
          barActiveClass: 'bg-[#D8B4E2]',
          kickerColorClass: 'text-[#B998C4]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B998C4]">
                  Room For Improvement
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                  Small adjustments for today.
                </h2>
              </div>

              <div className="space-y-3 my-auto py-3">
                {dailyData.improvements.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 flex items-start gap-3"
                  >
                    <Sparkles className="w-4 h-4 text-[#D8B4E2] shrink-0 mt-1" />
                    <p className="text-sm text-[#EEE5F2] leading-relaxed">{item}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <p className="text-xs text-[#B998C4]">{dailyData.improvementsToneNote}</p>
                <div className="text-center text-xs font-medium text-[#8C7096]">
                  Tap to continue
                </div>
              </div>
            </div>
          ),
        },
        // Story 8: Today's focus (3 achievable priorities)
        {
          id: 'daily-focus',
          bgClass: 'bg-[#101A17]',
          barActiveClass: 'bg-[#8CE0B3]',
          kickerColorClass: 'text-[#7CC49E]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7CC49E]">
                  Today&apos;s Game Plan
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                  Three priorities for today.
                </h2>
                <p className="text-sm text-[#B7CFC2]">
                  Built around your goal and today&apos;s plan ({dailyData.todayTitle}).
                </p>
              </div>

              <div className="space-y-3 my-auto py-3">
                {dailyData.todayPriorities.map((priority, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 flex items-start gap-3.5"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#8CE0B3]/15 text-[#8CE0B3] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      0{idx + 1}
                    </span>
                    <p className="text-sm text-white leading-relaxed">{priority}</p>
                  </div>
                ))}
              </div>

              <div className="text-center text-xs font-medium text-[#6FA588]">
                Tap to continue
              </div>
            </div>
          ),
        },
        // Story 9: Motivation + Let's get started CTA
        {
          id: 'daily-closing',
          bgClass: 'bg-[#0E1A1E]',
          barActiveClass: 'bg-[#A8DCE8]',
          kickerColorClass: 'text-[#7AB7C4]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7AB7C4]">
                  Ready For Today
                </div>
                <h2 className="text-4xl font-bold tracking-tight text-white leading-[1.12]">
                  {dailyData.motivationHeadline}
                </h2>
              </div>

              <div className="my-auto py-4 space-y-4">
                {showMotivation && (
                  <p className="text-lg text-[#CFE4E9] leading-relaxed">
                    {dailyData.motivationMessage}
                  </p>
                )}
                <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 flex items-center gap-3 text-sm text-[#DCECF0]">
                  <Target className="w-5 h-5 text-[#A8DCE8] shrink-0" />
                  <span>
                    Today&apos;s focus: <strong className="text-white">{dailyData.todayTitle}</strong>
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  data-stop-story-tap="true"
                  onClick={closeRecap}
                  className="w-full h-14 rounded-full bg-[#A8DCE8] text-[#0D1B20] font-semibold text-base hover:opacity-95 active:scale-[0.98] transition-all"
                >
                  Let&apos;s get started
                </button>
              </div>
            </div>
          ),
        },
      ];
    }

    if (weeklyData) {
      return [
        // Week Story 1: Title & Consistency Overview
        {
          id: 'weekly-intro',
          bgClass: 'bg-[#0E1A1E]',
          barActiveClass: 'bg-[#A8DCE8]',
          kickerColorClass: 'text-[#7AB7C4]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7AB7C4]">
                  Your Week In Review
                </div>
                <h2 className="text-4xl font-bold tracking-tight text-white leading-[1.1]">
                  Monday–Sunday Recap
                </h2>
                <div className="text-base font-mono text-[#A8DCE8]">{weeklyData.weekLabel}</div>
              </div>

              <div className="flex justify-center my-2">
                <RingGauge
                  percent={weeklyData.overallConsistencyPct}
                  centerPrimary={`${weeklyData.overallConsistencyPct}%`}
                  centerSecondary="Weekly Consistency"
                  strokeColor="#A8DCE8"
                  trackColor="#1E3036"
                  size={206}
                />
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 flex items-center justify-between text-sm">
                  <span className="text-[#C7DDE2] flex items-center gap-2">
                    <Flame className="w-4 h-4 text-[#A8DCE8]" />
                    Longest active habit streak
                  </span>
                  <span className="font-mono font-bold text-white">
                    {weeklyData.longestActiveHabitStreak} days
                  </span>
                </div>
                <div className="text-center text-xs font-medium text-[#6C98A4]">
                  Tap to continue
                </div>
              </div>
            </div>
          ),
        },
        // Week Story 2: Workouts & M-S Bar Chart Comparison (Ref #4 exact layout!)
        {
          id: 'weekly-comparison',
          bgClass: 'bg-[#0E1A1E]',
          barActiveClass: 'bg-[#A8DCE8]',
          kickerColorClass: 'text-[#7AB7C4]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7AB7C4]">
                  Your Week In Review
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                  {weeklyData.comparisonHeadline}
                </h2>
                <div className="text-2xl font-bold text-[#A8DCE8] font-mono tabular-nums pt-1">
                  {weeklyData.workoutsCompleted} workout{weeklyData.workoutsCompleted === 1 ? '' : 's'}
                </div>
                <p className="text-sm text-[#8EB7C2] leading-relaxed">
                  {weeklyData.comparisonSubline}
                </p>
              </div>

              {/* Sleek M T W T F S S pill bar chart */}
              <div className="my-auto py-4">
                <div className="h-44 flex items-end justify-between gap-2.5 px-1">
                  {weeklyData.dailyBars.map((bar) => (
                    <div key={bar.dateIso} className="flex-1 flex flex-col items-center gap-3 h-full justify-end">
                      <div className="w-full flex-1 flex items-end justify-center">
                        <div
                          className={`w-full max-w-[34px] rounded-xl transition-all duration-700 ${
                            bar.workoutCompleted ? 'bg-[#A8DCE8]' : 'bg-[#263237]'
                          }`}
                          style={{ height: `${bar.barHeightPct}%` }}
                          title={`${bar.dayName}: ${
                            bar.workoutCompleted ? 'Workout completed' : `${bar.steps.toLocaleString()} steps`
                          }`}
                        />
                      </div>
                      <span className="text-sm font-medium text-[#C8DFE5]">{bar.shortLabel}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="text-center text-xs font-medium text-[#6C98A4]">
                Tap to continue
              </div>
            </div>
          ),
        },
        // Week Story 3: Weekly Nutrition Averages
        {
          id: 'weekly-nutrition',
          bgClass: 'bg-[#121124]',
          barActiveClass: 'bg-[#B7A6F6]',
          kickerColorClass: 'text-[#A598DF]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A598DF]">
                  Weekly Nutrition
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                  {weeklyData.foodLoggedDaysCount > 0
                    ? `${weeklyData.avgDailyCalories.toLocaleString()} kcal / day`
                    : 'No nutrition logged.'}
                </h2>
                <p className="text-sm text-[#B8AEE5]">
                  {weeklyData.foodLoggedDaysCount > 0
                    ? `Averaged across ${weeklyData.foodLoggedDaysCount} logged day${
                        weeklyData.foodLoggedDaysCount === 1 ? '' : 's'
                      } (target ${weeklyData.avgCalorieTarget.toLocaleString()} kcal)`
                    : 'Log meals daily to unlock weekly calorie and macro averages.'}
                </p>
              </div>

              <div className="space-y-4 my-auto py-3">
                {[
                  {
                    label: 'Avg Protein',
                    val: weeklyData.avgProteinG,
                    target: weeklyData.avgProteinTargetG,
                    bar: 'bg-[#B7A6F6]',
                  },
                  {
                    label: 'Avg Carbs',
                    val: weeklyData.avgCarbsG,
                    target: weeklyData.avgCarbsTargetG,
                    bar: 'bg-[#F2C58F]',
                  },
                  {
                    label: 'Avg Fat',
                    val: weeklyData.avgFatG,
                    target: weeklyData.avgFatTargetG,
                    bar: 'bg-[#86D7B2]',
                  },
                ].map((m) => {
                  const pct = m.target > 0 ? Math.min(100, Math.round((m.val / m.target) * 100)) : 0;
                  return (
                    <div key={m.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-white font-medium">{m.label}</span>
                        <span className="font-mono tabular-nums text-xs text-[#D5D1EC]">
                          {weeklyData.foodLoggedDaysCount > 0
                            ? `${m.val} / ${m.target} g`
                            : `— / ${m.target} g`}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${m.bar}`}
                          style={{ width: `${weeklyData.foodLoggedDaysCount > 0 ? pct : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 flex items-center justify-between text-sm text-white">
                  <span className="flex items-center gap-2 text-[#D5D1EC]">
                    <Utensils className="w-4 h-4 text-[#B7A6F6]" />
                    On-target nutrition days
                  </span>
                  <span className="font-mono font-bold">
                    {weeklyData.nutritionConsistentDays} / {Math.max(weeklyData.foodLoggedDaysCount, 0)} logged
                  </span>
                </div>
                <div className="text-center text-xs font-medium text-[#8C84B8]">
                  Tap to continue
                </div>
              </div>
            </div>
          ),
        },
        // Week Story 4: Strength Volume & PRs + Steps & Hydration
        {
          id: 'weekly-training-hydration',
          bgClass: 'bg-[#0F1A1A]',
          barActiveClass: 'bg-[#7DE2C4]',
          kickerColorClass: 'text-[#7BCBB4]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7BCBB4]">
                  Strength, Steps &amp; Hydration
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                  Weekly effort &amp; output.
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3 my-auto py-3">
                <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 space-y-1">
                  <div className="text-xs text-[#7BCBB4]">Total Volume</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-white">
                    {weeklyData.totalVolumeKg.toLocaleString()} kg
                  </div>
                  <div className="text-[11px] text-[#9FBAB2]">
                    {weeklyData.workoutsCompleted}/{weeklyData.plannedWorkouts} workouts ·{' '}
                    {weeklyData.cardioSessionsCompleted} cardio
                  </div>
                </div>

                <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 space-y-1">
                  <div className="text-xs text-[#7CC7F0]">Avg Hydration</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-white">
                    {weeklyData.waterLoggedDaysCount > 0
                      ? `${weeklyData.avgDailyWaterMl.toLocaleString()} ml`
                      : 'Not logged'}
                  </div>
                  <div className="text-[11px] text-[#9FBAB2]">
                    {weeklyData.waterGoalHitDays} target days hit
                  </div>
                </div>

                <div className="col-span-2 rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-[#7BCBB4]">Daily &amp; Weekly Steps</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-white mt-0.5">
                      {weeklyData.avgDailySteps > 0
                        ? `${weeklyData.avgDailySteps.toLocaleString()} / day`
                        : 'Not logged'}
                    </div>
                    <div className="text-[11px] text-[#9FBAB2]">
                      {weeklyData.totalSteps.toLocaleString()} total · {weeklyData.stepGoalHitDays} goal days
                    </div>
                  </div>
                  {weeklyData.stepsDeltaPerDay !== 0 && weeklyData.prevWeekAvgDailySteps > 0 && (
                    <span className="rounded-lg bg-[#7DE2C4]/15 px-2.5 py-1 text-xs font-mono font-semibold text-[#7DE2C4]">
                      {weeklyData.stepsDeltaPerDay > 0 ? '+' : ''}
                      {weeklyData.stepsDeltaPerDay.toLocaleString()}/day vs last wk
                    </span>
                  )}
                </div>

                {weeklyData.weeklyPRs.length > 0 && (
                  <div className="col-span-2 rounded-2xl bg-[#7DE2C4]/10 border border-[#7DE2C4]/30 p-3.5 text-xs text-white space-y-1">
                    <div className="font-semibold text-[#7DE2C4] flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5" />
                      Weekly Personal Records ({weeklyData.weeklyPRs.length})
                    </div>
                    {weeklyData.weeklyPRs.slice(0, 2).map((pr) => (
                      <div key={pr.exerciseId} className="font-mono">
                        {pr.exerciseName}: {pr.weightKg} kg × {pr.reps}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="text-center text-xs font-medium text-[#709A8E]">
                Tap to continue
              </div>
            </div>
          ),
        },
        // Week Story 5: 7-Day Rolling Weight Trend
        {
          id: 'weekly-weight-trend',
          bgClass: 'bg-[#111920]',
          barActiveClass: 'bg-[#A8DCE8]',
          kickerColorClass: 'text-[#84B6C4]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#84B6C4]">
                  Weight Trend &amp; Goal Progress
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                  Smoothed weight trend.
                </h2>
                <p className="text-sm text-[#B7CFD6]">
                  Day-to-day swings of 1–2 kg from water, salt, and your menstrual cycle are normal; smoothed weekly averages reveal your true trend.
                </p>
              </div>

              <div className="space-y-3 my-auto py-3">
                <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#9ABCC7]">
                    <span className="flex items-center gap-1.5">
                      <Scale className="w-4 h-4 text-[#A8DCE8]" />
                      Weekly Rolling Change
                    </span>
                    <span className="font-mono">{weeklyData.weightWeighInsCount} weigh-ins</span>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-white whitespace-nowrap shrink-0">
                      {weeklyData.endOfWeekRollingAvgKg !== null
                        ? `${weeklyData.endOfWeekRollingAvgKg} kg`
                        : '—'}
                    </span>
                    {weeklyData.weeklyRollingWeightDeltaKg !== null && (
                      <span className="text-xs sm:text-sm font-mono font-semibold text-[#A8DCE8]">
                        ({weeklyData.weeklyRollingWeightDeltaKg > 0 ? '+' : ''}
                        {weeklyData.weeklyRollingWeightDeltaKg} kg vs week start)
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-[#9ABCC7]">
                    Target weight: {weeklyData.goalWeightLabel}
                  </div>
                </div>

                <div className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-4 flex items-start gap-3 text-sm text-[#DCE9EE]">
                  <TrendingUp className="w-4 h-4 text-[#A8DCE8] shrink-0 mt-1" />
                  <p className="leading-relaxed">{weeklyData.goalAlignmentText}</p>
                </div>
              </div>

              <div className="text-center text-xs font-medium text-[#6C98A4]">
                Tap to continue
              </div>
            </div>
          ),
        },
        // Week Story 6: Achievements & Constructive Focus
        {
          id: 'weekly-wins-improve',
          bgClass: 'bg-[#18150D]',
          barActiveClass: 'bg-[#E3BE78]',
          kickerColorClass: 'text-[#C8A668]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C8A668]">
                  Highlights &amp; Reflection
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                  What stood out last week.
                </h2>
              </div>

              <div className="space-y-4 my-auto py-2">
                <div className="space-y-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E3BE78]">
                    Biggest Achievements
                  </div>
                  {weeklyData.achievements.map((a, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-sm text-[#F4EFE4]">
                      <CheckCircle2 className="w-4 h-4 text-[#E3BE78] shrink-0 mt-0.5" />
                      <span>{a}</span>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D8B4E2]">
                    Constructive Opportunities
                  </div>
                  {weeklyData.areasToImprove.map((area, idx) => (
                    <p key={idx} className="text-xs text-[#DFD7CA] leading-relaxed">
                      • {area}
                    </p>
                  ))}
                </div>
              </div>

              <div className="text-center text-xs font-medium text-[#A28A5B]">
                Tap to continue
              </div>
            </div>
          ),
        },
        // Week Story 7: Upcoming Week Priorities & Let's get started CTA
        {
          id: 'weekly-closing',
          bgClass: 'bg-[#0E1A1E]',
          barActiveClass: 'bg-[#A8DCE8]',
          kickerColorClass: 'text-[#7AB7C4]',
          render: () => (
            <div className="flex-1 flex flex-col justify-between py-2">
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7AB7C4]">
                  Upcoming Week Priorities
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
                  Your focus for this week.
                </h2>
              </div>

              <div className="space-y-2.5 my-auto py-3">
                {weeklyData.upcomingWeekPriorities.map((p, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-white/[0.05] border border-white/[0.08] p-3.5 flex items-start gap-3"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#A8DCE8]/15 text-[#A8DCE8] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      0{idx + 1}
                    </span>
                    <p className="text-sm text-[#E5F2F5] leading-snug">{p}</p>
                  </div>
                ))}
                {showMotivation && (
                  <p className="text-sm text-[#B8D7DE] pt-2">{weeklyData.closingMotivation}</p>
                )}
              </div>

              <div>
                <button
                  type="button"
                  data-stop-story-tap="true"
                  onClick={closeRecap}
                  className="w-full h-14 rounded-full bg-[#A8DCE8] text-[#0D1B20] font-semibold text-base hover:opacity-95 active:scale-[0.98] transition-all"
                >
                  Let&apos;s get started
                </button>
              </div>
            </div>
          ),
        },
      ];
    }

    return [];
  }, [dailyData, weeklyData, data.profile.recapMotivationalEnabled, closeRecap]);

  // Reset slide index whenever recap target opens/changes
  useEffect(() => {
    setSlideIdx(0);
    progressRef.current = 0;
    if (activeBarRef.current) activeBarRef.current.style.width = '0%';
    setIsHeld(false);
  }, [activeRecap]);

  const totalSlides = slides.length;

  const goNext = useCallback(() => {
    progressRef.current = 0;
    if (activeBarRef.current) activeBarRef.current.style.width = '0%';
    setSlideIdx((prev) => {
      if (prev + 1 >= totalSlides) {
        return prev;
      }
      return prev + 1;
    });
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    progressRef.current = 0;
    if (activeBarRef.current) activeBarRef.current.style.width = '0%';
    setSlideIdx((prev) => Math.max(0, prev - 1));
  }, []);

  // Auto-advance timer (pauses cleanly when pressed & held or on final CTA slide; mutates DOM ref directly for 60fps without React re-renders)
  const durationMs = Math.max(3000, (data.profile.recapDurationSec || 7) * 1000);
  const autoAdvanceEnabled =
    data.profile.recapAutoAdvance &&
    totalSlides > 0 &&
    slideIdx < totalSlides - 1;

  useEffect(() => {
    if (!activeRecap || !autoAdvanceEnabled || isHeld) return;

    let lastTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = now - lastTs;
      lastTs = now;
      const nextRatio = progressRef.current + dt / durationMs;
      if (nextRatio >= 1) {
        progressRef.current = 0;
        if (activeBarRef.current) activeBarRef.current.style.width = '0%';
        setSlideIdx((prev) => Math.min(totalSlides - 1, prev + 1));
        return;
      }
      progressRef.current = nextRatio;
      if (activeBarRef.current) {
        activeBarRef.current.style.width = `${(nextRatio * 100).toFixed(1)}%`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeRecap, autoAdvanceEnabled, isHeld, slideIdx, durationMs, totalSlides]);

  // Keyboard support
  useEffect(() => {
    if (!activeRecap) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRecap();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsHeld((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeRecap, closeRecap, goNext, goPrev]);

  if (!activeRecap || slides.length === 0) return null;

  const activeSlide = slides[Math.min(slideIdx, slides.length - 1)];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-stop-story-tap="true"]') || target.closest('button')) {
      return;
    }
    pointerStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    setIsHeld(true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    setIsHeld(false);
    if (!start) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const elapsed = Date.now() - start.time;

    // Swipe horizontally (>= 45px)
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
      return;
    }

    // Quick tap (< 320ms, tiny movement): left 32% goes back, right 68% advances
    if (elapsed < 320 && Math.abs(dx) < 12 && Math.abs(dy) < 12) {
      const rect = cardRef.current?.getBoundingClientRect();
      if (!rect) return;
      const relX = e.clientX - rect.left;
      if (relX < rect.width * 0.32) {
        goPrev();
      } else if (slideIdx < totalSlides - 1) {
        goNext();
      }
    }
  };

  const handlePointerCancel = () => {
    pointerStartRef.current = null;
    setIsHeld(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#060807]/95 flex items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={activeRecap.kind === 'weekly' ? 'Weekly performance recap' : 'Daily morning recap'}
      data-testid="recap-stories-modal"
      data-story-kind={activeRecap.kind}
      data-story-index={slideIdx}
      data-story-paused={isHeld ? 'true' : 'false'}
    >
      <div
        ref={cardRef}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className={`relative w-full h-full sm:h-[88vh] sm:max-h-[820px] sm:max-w-[430px] sm:rounded-[28px] shadow-2xl overflow-hidden flex flex-col px-6 pt-5 pb-7 select-none touch-pan-y transition-colors duration-300 ${activeSlide.bgClass}`}
      >
        {/* Top segmented progress bars + visible Dismiss X */}
        <div className="flex items-center gap-3 mb-5 shrink-0">
          <div className="flex-1 flex items-center gap-1.5" aria-label={`Story ${slideIdx + 1} of ${totalSlides}`}>
            {slides.map((s, idx) => {
              const isPast = idx < slideIdx;
              const isActive = idx === slideIdx;
              const staticWidth = isPast ? '100%' : isActive && !autoAdvanceEnabled ? '100%' : '0%';
              return (
                <button
                  key={s.id}
                  type="button"
                  data-stop-story-tap="true"
                  aria-label={`Jump to story ${idx + 1}`}
                  onClick={() => {
                    progressRef.current = 0;
                    if (activeBarRef.current) activeBarRef.current.style.width = '0%';
                    setSlideIdx(idx);
                  }}
                  className="flex-1 py-2 group"
                >
                  <span className="block h-[3px] w-full rounded-full bg-white/20 overflow-hidden">
                    <span
                      ref={isActive ? activeBarRef : undefined}
                      className={`block h-full rounded-full ${activeSlide.barActiveClass}`}
                      style={{
                        width: isActive && autoAdvanceEnabled ? `${Math.round(progressRef.current * 100)}%` : staticWidth,
                      }}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-stop-story-tap="true"
            onClick={closeRecap}
            aria-label="Close recap"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Slide Body */}
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">{activeSlide.render()}</div>
      </div>
    </div>
  );
};
