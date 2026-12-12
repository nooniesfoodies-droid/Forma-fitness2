import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Bike, Footprints, Info } from 'lucide-react';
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
  const latestWeightKg =
    [...data.weightLogs].sort((a, b) => b.date.localeCompare(a.date))[0]?.weightKg ?? profile.startWeightKg;
  const [calcWeight, setCalcWeight] = useState(String(latestWeightKg || ''));
  const calcKcal = walkingCalories(Number(calcMin), Number(calcSpeed), Number(calcWeight));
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
      if (s.status === 'completed' && (s.day === 'Wednesday' || s.day === 'Friday')) {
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

  return (
    <div className="space-y-6">
      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-4">
          <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Active Target</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">
            {phaseInfo.activeTarget.toLocaleString()}
          </div>
          <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
            {phaseInfo.phaseLabel} ({phaseInfo.rangeLabel})
          </div>
        </div>

        <div className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-4">
          <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Weekly Average</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">
            {weeklyAvgSteps.toLocaleString()}
          </div>
          <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">steps / day</div>
        </div>

        <div className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-4">
          <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">30-Day Average</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">
            {monthlyAvgSteps.toLocaleString()}
          </div>
          <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">steps / day</div>
        </div>

        <div className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-4">
          <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Cardio Sessions</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">
            {cardioSessionsCount}
          </div>
          <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">completed total</div>
        </div>
      </div>

      {/* Log Form + 7-Day Step Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Activity for {selectedDate}</h3>
            {savedNotice && (
              <span className="text-xs font-medium text-[#2E6F5E] dark:text-[#4BA38B]">
                Saved
              </span>
            )}
          </div>

          <div>
            <label htmlFor="daily-steps-input" className="block text-xs font-medium mb-1">
              Daily Steps
            </label>
            <div className="flex gap-2">
              <input
                id="daily-steps-input"
                type="number"
                min="0"
                step="50"
                value={stepsInput}
                onChange={(e) => setStepsInput(e.target.value)}
                className="flex-1 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2.5 text-sm font-mono tabular-nums"
              />
              <button
                type="button"
                onClick={() => setStepsInput(String((Number(stepsInput) || 0) + 1000))}
                className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
              >
                +1,000
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-3 space-y-3">
            <div className="text-xs font-semibold">Calculate steps from a walk</div>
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
                    Number(calcSpeed) === p.kmh
                      ? 'bg-[#2E6F5E] text-white border-[#2E6F5E]'
                      : 'border-[#E6E3DD] dark:border-[#262A34]'
                  }`}
                >
                  {p.label} · {p.kmh} km/h
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="calc-min" className="block text-[11px] font-medium mb-1">Time (min)</label>
                <input id="calc-min" type="number" min="0" value={calcMin} onChange={(e) => setCalcMin(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-2.5 py-2 text-sm font-mono" />
              </div>
              <div>
                <label htmlFor="calc-speed" className="block text-[11px] font-medium mb-1">Speed (km/h)</label>
                <input id="calc-speed" type="number" min="0" step="0.1" value={calcSpeed}
                  onChange={(e) => {
                    setCalcSpeed(e.target.value);
                    const v = Number(e.target.value);
                    if (v > 0) setCalcPace(String(Math.round((60 / v) * 10) / 10));
                  }}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-2.5 py-2 text-sm font-mono" />
              </div>
              <div>
                <label htmlFor="calc-pace" className="block text-[11px] font-medium mb-1">Pace (min/km)</label>
                <input id="calc-pace" type="number" min="0" step="0.1" value={calcPace}
                  onChange={(e) => {
                    setCalcPace(e.target.value);
                    const v = paceToSpeedKmh(Number(e.target.value));
                    if (v > 0) setCalcSpeed(String(Math.round(v * 10) / 10));
                  }}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-2.5 py-2 text-sm font-mono" />
              </div>
              <div>
                <label htmlFor="calc-weight" className="block text-[11px] font-medium mb-1">Your weight (kg)</label>
                <input id="calc-weight" type="number" min="0" step="0.1" value={calcWeight} onChange={(e) => setCalcWeight(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-2.5 py-2 text-sm font-mono" />
              </div>
            </div>
            {calcResult ? (
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs text-[#525866] dark:text-[#A1A7B3]">
                  <span className="text-base font-bold font-mono text-[#18191B] dark:text-white">
                    ≈ {calcResult.steps.toLocaleString()} steps
                  </span>
                  <br />
                  {calcResult.distanceKm} km · {calcResult.cadence} steps/min · stride {calcResult.strideM} m (from your {profile.heightCm} cm height)
                  {calcKcal > 0 && <><br /><span className="font-semibold">≈ {calcKcal} kcal burned</span> at {calcWeight} kg</>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStepsInput(String((Number(stepsInput) || 0) + calcResult.steps));
                    setWalkMinInput(String((Number(walkMinInput) || 0) + Math.round(Number(calcMin))));
                    setWalkKmInput(String(round1((Number(walkKmInput) || 0) + calcResult.distanceKm)));
                  }}
                  className="shrink-0 rounded-xl bg-[#2E6F5E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#24594B]"
                >
                  Add to today
                </button>
              </div>
            ) : (
              <div className="text-xs text-[#6B7280]">Enter time and pace to see the estimate.</div>
            )}
            <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
              An estimate based on your height and pace, not a counted total. A phone or watch step count is more accurate when you have one. Remember to press Save afterwards.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="walk-min-input" className="block text-xs font-medium mb-1">
                Walk (min)
              </label>
              <input
                id="walk-min-input"
                type="number"
                min="0"
                value={walkMinInput}
                onChange={(e) => setWalkMinInput(e.target.value)}
                className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="walk-km-input" className="block text-xs font-medium mb-1">
                Distance (km)
              </label>
              <input
                id="walk-km-input"
                type="number"
                min="0"
                step="0.1"
                value={walkKmInput}
                onChange={(e) => setWalkKmInput(e.target.value)}
                className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="cycle-min-input" className="block text-xs font-medium mb-1">
                Cycling (min)
              </label>
              <input
                id="cycle-min-input"
                type="number"
                min="0"
                value={cycleMinInput}
                onChange={(e) => setCycleMinInput(e.target.value)}
                className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={cardioDone}
              onChange={(e) => setCardioDone(e.target.checked)}
              className="rounded border-[#E6E3DD]"
            />
            Dedicated cardio session completed today
          </label>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#2E6F5E] py-3 text-sm font-semibold text-white hover:bg-[#24594B] min-h-[44px]"
          >
            Save Daily Activity
          </button>
        </form>

        <section className="lg:col-span-7 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <Footprints className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
              7-Day Step History
            </h3>
            <span className="text-xs font-mono text-[#6B7280] dark:text-[#9CA3AF]">
              Goal {phaseInfo.activeTarget.toLocaleString()}
            </span>
          </div>
          <SimpleBarChart
            data={weeklyChartData}
            unit="steps"
            targetValue={phaseInfo.activeTarget}
          />

          <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3.5 flex items-start gap-2.5 text-xs text-[#525866] dark:text-[#A1A7B3]">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#2E6F5E] dark:text-[#4BA38B]" />
            <span>
              <strong>Apple Health Note:</strong> Static web apps and Safari Home Screen PWAs cannot read Apple HealthKit directly due to iOS privacy sandboxing. Enter your Apple Health step count here each evening (takes 5 seconds).
            </span>
          </div>
        </section>
      </div>

      {/* Gradual 6-Month Step Progression & Custom Override */}
      <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold">Six-Month Gradual Step Progression</h3>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Automatically scales with your transformation week, or set a custom target.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="step-override-input" className="text-xs font-medium">
              Override:
            </label>
            <input
              id="step-override-input"
              type="number"
              min="1000"
              step="500"
              placeholder="Auto"
              value={overrideInput}
              onChange={(e) => setOverrideInput(e.target.value)}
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          {STEP_PHASES.map((p) => {
            const isCurrent = p.period === phaseInfo.phaseLabel && !profile.stepTargetOverride;
            return (
              <div
                key={p.period}
                className={`rounded-xl border p-3 ${
                  isCurrent
                    ? 'border-[#2E6F5E] bg-[#2E6F5E]/8 dark:bg-[#4BA38B]/10'
                    : 'border-[#E6E3DD] dark:border-[#262A34]'
                }`}
              >
                <div className="text-xs font-semibold">{p.period}</div>
                <div className="text-xs font-mono tabular-nums text-[#525866] dark:text-[#A1A7B3] mt-1">
                  {p.targetRange}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
