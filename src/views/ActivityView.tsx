import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, ChevronDown, Footprints, Info } from 'lucide-react';
import { SimpleBarChart } from '../components/Charts';
import { useApp } from '../context/AppContext';
import { addDaysISO, getStepTargetForDate, round1 } from '../utils/calculations';
import { estimateSteps, paceToSpeedKmh, walkingCalories } from '../utils/stepEstimate';

const STEP_PHASES = [
  { period: 'Weeks 1–2', targetRange: '4,000–5,000 steps', defaultVal: 4500 },
  { period: 'Weeks 3–4', targetRange: '5,000–6,000 steps', defaultVal: 5500 },
  { period: 'Month 2', targetRange: '6,000–7,000 steps', defaultVal: 6500 },
  { period: 'Month 3', targetRange: '7,000–8,000 steps', defaultVal: 7500 },
  { period: 'Months 4–6', targetRange: '8,000–10,000 steps', defaultVal: 9000 },
];

export const ActivityView: React.FC = () => {
  const { data, selectedDate, upsertActivityLog, updateProfile } = useApp();
  const { profile, activityLogs, workoutSessions } = data;

  const currentLog = activityLogs.find((a) => a.date === selectedDate);
  const [stepsInput, setStepsInput] = useState(String(currentLog?.steps ?? 0));
  const [walkMinInput, setWalkMinInput] = useState(String(currentLog?.walkingMinutes ?? 0));
  const [walkKmInput, setWalkKmInput] = useState(String(currentLog?.walkingDistanceKm ?? 0));
  const [cycleMinInput, setCycleMinInput] = useState(String(currentLog?.cyclingMinutes ?? 0));
  const [cardioDone, setCardioDone] = useState(Boolean(currentLog?.cardioCompleted));
  const [overrideInput, setOverrideInput] = useState(
    profile.stepTargetOverride ? String(profile.stepTargetOverride) : '',
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [calcMin, setCalcMin] = useState('30');
  const [calcSpeed, setCalcSpeed] = useState('4.8');
  const [calcPace, setCalcPace] = useState('12.5');
  const calcWeightKg = profile.currentWeightKg || profile.startWeightKg;
  const calcKcal = walkingCalories(Number(calcMin), Number(calcSpeed), calcWeightKg);
  const calcResult = estimateSteps(Number(calcMin), Number(calcSpeed), profile.heightCm);
  const PACES = [
    { label: 'Slow stroll', kmh: 3.2 },
    { label: 'Normal', kmh: 4.8 },
    { label: 'Brisk', kmh: 5.6 },
    { label: 'Fast', kmh: 6.4 },
  ];

  useEffect(() => {
    const entry = activityLogs.find((a) => a.date === selectedDate);
    setStepsInput(String(entry?.steps ?? 0));
    setWalkMinInput(String(entry?.walkingMinutes ?? 0));
    setWalkKmInput(String(entry?.walkingDistanceKm ?? 0));
    setCycleMinInput(String(entry?.cyclingMinutes ?? 0));
    setCardioDone(Boolean(entry?.cardioCompleted));
  }, [selectedDate, activityLogs]);

  const phaseInfo = getStepTargetForDate(
    profile.startDate,
    selectedDate,
    profile.stepTargetOverride,
  );

  const weeklyChartData = useMemo(() => {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const date = addDaysISO(selectedDate, -i);
      const entry = activityLogs.find((a) => a.date === date);
      out.push({ label: date.slice(5), value: entry?.steps ?? 0 });
    }
    return out;
  }, [activityLogs, selectedDate]);

  const weeklyAvgSteps = useMemo(() => {
    const vals = weeklyChartData.filter((d) => d.value > 0);
    if (vals.length === 0) return 0;
    return Math.round(vals.reduce((s, d) => s + d.value, 0) / vals.length);
  }, [weeklyChartData]);

  const monthlyAvgSteps = useMemo(() => {
    const minIso = addDaysISO(selectedDate, -29);
    const vals = activityLogs.filter((a) => a.date >= minIso && a.date <= selectedDate && a.steps > 0);
    if (vals.length === 0) return 0;
    return Math.round(vals.reduce((s, a) => s + a.steps, 0) / vals.length);
  }, [activityLogs, selectedDate]);

  const cardioSessionsCount = useMemo(() => {
    const dates = new Set<string>();
    for (const s of workoutSessions) {
      if (s.status === 'completed' && (s.day === 'Wednesday' || s.exercises.some((e) => !e.skipped && e.category === 'cardio'))) {
        dates.add(s.date);
      }
    }
    for (const a of activityLogs) {
      if (a.cardioCompleted) dates.add(a.date);
    }
    return dates.size;
  }, [workoutSessions, activityLogs]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const steps = Math.max(0, Math.round(Number(stepsInput) || 0));
    const walkMin = Math.max(0, Math.round(Number(walkMinInput) || 0));
    const walkKm = Math.max(0, round1(Number(walkKmInput) || 0));
    const cycleMin = Math.max(0, Math.round(Number(cycleMinInput) || 0));

    upsertActivityLog(selectedDate, {
      steps,
      walkingMinutes: walkMin,
      walkingDistanceKm: walkKm,
      cyclingMinutes: cycleMin,
      cardioCompleted: cardioDone,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const stepsNum = Math.max(0, Math.round(Number(stepsInput) || 0));
  const goal = phaseInfo.activeTarget;
  const pct = goal > 0 ? Math.round((stepsNum / goal) * 100) : 0;
  const ringR = 52;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - Math.min(1, pct / 100));
  const addSteps = (n: number) => setStepsInput(String(stepsNum + n));
  const card =
    'rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)]';
  const fieldCls =
    'w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2.5 text-sm font-mono tabular-nums';

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* 1. Add today's steps: the first thing you see */}
      <form onSubmit={handleSave} className={`${card} p-5 space-y-4`} aria-label="Add today's steps">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Steps for {selectedDate}</h2>
          {savedNotice && (
            <span role="status" className="text-xs font-semibold text-[#2E6F5E] dark:text-[#4BA38B]">
              ✓ Saved
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="relative w-28 h-28 shrink-0" aria-hidden="true">
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle cx="60" cy="60" r={ringR} fill="none" strokeWidth="10" className="stroke-[#E6E3DD] dark:stroke-[#262A34]" />
              <circle
                cx="60" cy="60" r={ringR} fill="none" strokeWidth="10" strokeLinecap="round"
                strokeDasharray={ringC} strokeDashoffset={ringOffset}
                className={pct >= 100 ? 'stroke-[#2E6F5E]' : 'stroke-[#4BA38B]'}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <Footprints className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
              <span className="text-lg font-bold font-mono tabular-nums">{pct}%</span>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <label htmlFor="daily-steps-input" className="block text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1">
              Total steps today
            </label>
            <input
              id="daily-steps-input"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={stepsInput === '0' ? '' : stepsInput}
              placeholder="0"
              onChange={(e) => setStepsInput(e.target.value)}
              className="w-full rounded-2xl border-2 border-[#2E6F5E]/40 focus:border-[#2E6F5E] outline-none bg-[#FAF9F7] dark:bg-[#0F1115] px-4 py-3 text-3xl font-bold font-mono tabular-nums"
            />
            <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
              Goal {goal.toLocaleString()} · {phaseInfo.phaseLabel}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[500, 1000, 2000].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => addSteps(n)}
              className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[40px]"
            >
              +{n.toLocaleString()}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setStepsInput(String(goal))}
            className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[40px]"
          >
            Set to goal
          </button>
        </div>

        <button
          type="submit"
          className="w-full rounded-2xl bg-[#2E6F5E] py-3.5 text-base font-semibold text-white hover:bg-[#24594B] min-h-[52px]"
        >
          Save steps
        </button>

        <details className="group rounded-2xl border border-[#E6E3DD] dark:border-[#262A34]">
          <summary className="flex items-center justify-between cursor-pointer list-none px-3.5 py-3 text-sm font-medium">
            Walking, cycling &amp; cardio (optional)
            <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-3.5 pb-3.5 space-y-3">
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="walk-min-input" className="block text-xs font-medium mb-1">Walk (min)</label>
                <input id="walk-min-input" type="number" inputMode="numeric" min="0" value={walkMinInput}
                  onChange={(e) => setWalkMinInput(e.target.value)} className={fieldCls} />
              </div>
              <div>
                <label htmlFor="walk-km-input" className="block text-xs font-medium mb-1">Distance (km)</label>
                <input id="walk-km-input" type="number" inputMode="decimal" min="0" step="any" value={walkKmInput}
                  onChange={(e) => setWalkKmInput(e.target.value)} className={fieldCls} />
              </div>
              <div>
                <label htmlFor="cycle-min-input" className="block text-xs font-medium mb-1">Cycling (min)</label>
                <input id="cycle-min-input" type="number" inputMode="numeric" min="0" value={cycleMinInput}
                  onChange={(e) => setCycleMinInput(e.target.value)} className={fieldCls} />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input type="checkbox" checked={cardioDone} onChange={(e) => setCardioDone(e.target.checked)}
                className="rounded border-[#E6E3DD]" />
              Dedicated cardio session completed today
            </label>
            <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Press “Save steps” above to store these too.</p>
          </div>
        </details>
      </form>

      {/* 2. This week */}
      <section className={`${card} p-5 space-y-4`}>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">7-day avg</div>
            <div className="text-lg font-bold font-mono tabular-nums">{weeklyAvgSteps.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">30-day avg</div>
            <div className="text-lg font-bold font-mono tabular-nums">{monthlyAvgSteps.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Cardio sessions</div>
            <div className="text-lg font-bold font-mono tabular-nums">{cardioSessionsCount}</div>
          </div>
        </div>
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Footprints className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
          Last 7 days
          <span className="ml-auto text-xs font-mono font-normal text-[#6B7280] dark:text-[#9CA3AF]">Goal {goal.toLocaleString()}</span>
        </h3>
        <SimpleBarChart data={weeklyChartData} unit="steps" targetValue={goal} />
        <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3 flex items-start gap-2.5 text-xs text-[#525866] dark:text-[#A1A7B3]">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#2E6F5E] dark:text-[#4BA38B]" />
          <span>
            Safari Home Screen apps can’t read Apple Health. Copy your step total from the Health app each evening.
          </span>
        </div>
      </section>

      {/* 3. Calculator: only when you don't have a step count */}
      <details className={`${card} group`}>
        <summary className="flex items-center justify-between cursor-pointer list-none px-5 py-4">
          <span className="flex items-center gap-2.5">
            <Calculator className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
            <span>
              <span className="block text-sm font-semibold">No step count? Estimate from a walk</span>
              <span className="block text-xs text-[#6B7280] dark:text-[#9CA3AF]">Pick a pace and minutes, we work out the steps</span>
            </span>
          </span>
          <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="px-5 pb-5 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {PACES.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setCalcSpeed(String(p.kmh));
                  setCalcPace(String(Math.round((60 / p.kmh) * 10) / 10));
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
                  Number(calcSpeed) === p.kmh ? 'bg-[#2E6F5E] text-white border-[#2E6F5E]' : 'border-[#E6E3DD] dark:border-[#262A34]'
                }`}
              >
                {p.label} · {p.kmh} km/h
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="calc-min" className="block text-[11px] font-medium mb-1">Time (min)</label>
              <input id="calc-min" type="number" inputMode="numeric" min="0" value={calcMin} onChange={(e) => setCalcMin(e.target.value)} className={fieldCls} />
            </div>
            <div>
              <label htmlFor="calc-speed" className="block text-[11px] font-medium mb-1">Speed (km/h)</label>
              <input id="calc-speed" type="number" inputMode="decimal" min="0" step="any" value={calcSpeed}
                onChange={(e) => {
                  setCalcSpeed(e.target.value);
                  const v = Number(e.target.value);
                  if (v > 0) setCalcPace(String(Math.round((60 / v) * 10) / 10));
                }} className={fieldCls} />
            </div>
            <div>
              <label htmlFor="calc-pace" className="block text-[11px] font-medium mb-1">Pace (min/km)</label>
              <input id="calc-pace" type="number" inputMode="decimal" min="0" step="any" value={calcPace}
                onChange={(e) => {
                  setCalcPace(e.target.value);
                  const v = paceToSpeedKmh(Number(e.target.value));
                  if (v > 0) setCalcSpeed(String(Math.round(v * 10) / 10));
                }} className={fieldCls} />
            </div>
          </div>
          {calcResult ? (
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs text-[#525866] dark:text-[#A1A7B3]">
                <span className="text-base font-bold font-mono text-[#18191B] dark:text-white">≈ {calcResult.steps.toLocaleString()} steps</span>
                <br />
                {calcResult.distanceKm} km · {calcResult.cadence} steps/min
                {calcKcal > 0 && <> · ≈ {calcKcal} kcal</>}
              </div>
              <button
                type="button"
                onClick={() => {
                  setStepsInput(String(stepsNum + calcResult.steps));
                  setWalkMinInput(String((Number(walkMinInput) || 0) + Math.round(Number(calcMin))));
                  setWalkKmInput(String(round1((Number(walkKmInput) || 0) + calcResult.distanceKm)));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="shrink-0 rounded-xl bg-[#2E6F5E] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#24594B]"
              >
                Add to today
              </button>
            </div>
          ) : (
            <div className="text-xs text-[#6B7280]">Enter time and pace to see the estimate.</div>
          )}
          <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
            Estimate from your height and pace. “Add to today” fills the box at the top; press Save steps there.
          </p>
        </div>
      </details>

      {/* 4. Goal progression */}
      <details className={`${card} group`}>
        <summary className="flex items-center justify-between cursor-pointer list-none px-5 py-4">
          <span>
            <span className="block text-sm font-semibold">Step goal plan</span>
            <span className="block text-xs text-[#6B7280] dark:text-[#9CA3AF]">Goal now: {goal.toLocaleString()} · rises over six months</span>
          </span>
          <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="px-5 pb-5 space-y-4">
          <div className="flex items-center gap-2">
            <label htmlFor="step-override-input" className="text-xs font-medium">Custom goal:</label>
            <input
              id="step-override-input" type="number" inputMode="numeric" min="1000" step="1" placeholder="Auto"
              value={overrideInput} onChange={(e) => setOverrideInput(e.target.value)}
              className="w-24 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-1.5 text-xs font-mono"
            />
            <button
              type="button"
              onClick={() => {
                const n = Number(overrideInput);
                updateProfile({ stepTargetOverride: Number.isFinite(n) && n >= 1000 ? n : null });
              }}
              className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-1.5 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
            >
              Apply
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {STEP_PHASES.map((p) => {
              const isCurrent = p.period === phaseInfo.phaseLabel && !profile.stepTargetOverride;
              return (
                <div key={p.period} className={`rounded-xl border px-3 py-2 flex justify-between text-xs ${
                  isCurrent ? 'border-[#2E6F5E] bg-[#2E6F5E]/8 dark:bg-[#4BA38B]/10' : 'border-[#E6E3DD] dark:border-[#262A34]'
                }`}>
                  <span className="font-semibold">{p.period}</span>
                  <span className="font-mono tabular-nums text-[#525866] dark:text-[#A1A7B3]">{p.targetRange}</span>
                </div>
              );
            })}
          </div>
        </div>
      </details>
    </div>
  );
};
