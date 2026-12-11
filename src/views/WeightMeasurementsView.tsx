import React, { useEffect, useMemo, useState } from 'react';
import { Camera, Edit3, Lock, Ruler, Scale, Trash2 } from 'lucide-react';
import { WeightTrendChart } from '../components/Charts';
import { useApp } from '../context/AppContext';
import type { ProgressPhotoEntry } from '../types/fitness';
import {
  addDaysISO,
  buildWeightTrendSeries,
  calculateEmaTrendWeight,
  calculateRollingWeightAverage,
  formatTargetWeightLabel,
  round1,
} from '../utils/calculations';
import { compressImageFile } from '../utils/imageCompression';

type BodySubTab = 'weight' | 'measurements' | 'photos';

export const WeightMeasurementsView: React.FC = () => {
  const {
    data,
    selectedDate,
    upsertWeightLog,
    deleteWeightLog,
    addMeasurementLog,
    deleteMeasurementLog,
    addProgressPhoto,
    deleteProgressPhoto,
    logCycleDay,
  } = useApp();

  const { profile, weightLogs, measurementLogs, progressPhotos } = data;
  const [subTab, setSubTab] = useState<BodySubTab>('weight');

  // Morning weigh-in state
  const existingToday = weightLogs.find((w) => w.date === selectedDate);
  const [weightInput, setWeightInput] = useState(
    existingToday ? String(existingToday.weightKg) : '',
  );
  const [weightNote, setWeightNote] = useState(existingToday?.note ?? '');
  const [weightFeedback, setWeightFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [editingWeightId, setEditingWeightId] = useState<string | null>(null);
  const [editWeightVal, setEditWeightVal] = useState('');

  // Measurements state
  const latestMeas = measurementLogs[0];
  const [waist, setWaist] = useState(String(latestMeas?.waistCm ?? 75));
  const [hips, setHips] = useState(String(latestMeas?.hipsCm ?? 98));
  const [thighs, setThighs] = useState(String(latestMeas?.thighsCm ?? 58));
  const [arms, setArms] = useState(String(latestMeas?.upperArmsCm ?? 29.4));
  const [chest, setChest] = useState(String(latestMeas?.chestCm ?? 89.5));
  const [measFeedback, setMeasFeedback] = useState<string | null>(null);

  // Progress photos state
  const [photoPose, setPhotoPose] = useState<ProgressPhotoEntry['pose']>('Front');
  const [photoDate, setPhotoDate] = useState(selectedDate);
  const [photoNote, setPhotoNote] = useState('');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [compareLeftId, setCompareLeftId] = useState<string>('');
  const [compareRightId, setCompareRightId] = useState<string>('');

  useEffect(() => {
    setWeightInput(existingToday ? String(existingToday.weightKg) : '');
    setWeightNote(existingToday?.note ?? '');
    setWeightFeedback(null);
  }, [selectedDate, existingToday]);

  useEffect(() => {
    setPhotoDate(selectedDate);
  }, [selectedDate]);

  const sortedWeights = useMemo(
    () => [...weightLogs].sort((a, b) => a.date.localeCompare(b.date)),
    [weightLogs],
  );
  const prevDayIso = addDaysISO(selectedDate, -1);
  const prevDayEntry = sortedWeights.find((w) => w.date === prevDayIso);

  const trendInfo = useMemo(
    () =>
      calculateEmaTrendWeight(
        sortedWeights,
        profile.currentWeightKg || profile.startWeightKg,
        selectedDate,
      ),
    [sortedWeights, profile.currentWeightKg, profile.startWeightKg, selectedDate],
  );
  const emaTrendWeight = trendInfo.trendWeightKg;
  const monthlyAvg = calculateRollingWeightAverage(sortedWeights, selectedDate, 30) ?? emaTrendWeight;
  const overallChange = round1(emaTrendWeight - profile.startWeightKg);
  const goalMid = round1((profile.targetWeightMinKg + profile.targetWeightMaxKg) / 2);
  const remainingKg = round1(Math.max(0, emaTrendWeight - goalMid));

  const chartPoints = useMemo(
    () => buildWeightTrendSeries(sortedWeights, profile.startWeightKg),
    [sortedWeights, profile.startWeightKg],
  );
  const existingCycleDay = useMemo(
    () => (data.cycleLogs ?? []).find((c) => c.date === selectedDate),
    [data.cycleLogs, selectedDate],
  );

  const sortedMeasurements = useMemo(
    () => [...measurementLogs].sort((a, b) => a.date.localeCompare(b.date)),
    [measurementLogs],
  );
  const firstMeas = sortedMeasurements[0];
  const lastMeas = sortedMeasurements[sortedMeasurements.length - 1];

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(weightInput);
    if (!Number.isFinite(val) || val < 30 || val > 220) {
      setWeightFeedback({ ok: false, msg: 'Enter a weight between 30 and 220 kg.' });
      return;
    }
    upsertWeightLog(selectedDate, val, weightNote.trim() || undefined);
    setWeightFeedback({ ok: true, msg: `Saved ${round1(val)} kg for ${selectedDate}.` });
  };

  const handleMeasSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addMeasurementLog({
      date: selectedDate,
      waistCm: round1(Math.max(10, Number(waist) || 0)),
      hipsCm: round1(Math.max(10, Number(hips) || 0)),
      thighsCm: round1(Math.max(10, Number(thighs) || 0)),
      upperArmsCm: round1(Math.max(10, Number(arms) || 0)),
      chestCm: round1(Math.max(10, Number(chest) || 0)),
    });
    setMeasFeedback(`Measurements saved for ${selectedDate}.`);
    window.setTimeout(() => setMeasFeedback(null), 2500);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;
    setPhotoError(null);
    try {
      const compressed = await compressImageFile(file, 1080, 0.75);
      addProgressPhoto({
        date: photoDate,
        pose: photoPose,
        photoDataUrl: compressed.dataUrl,
        originalKb: compressed.originalKb,
        compressedKb: compressed.compressedKb,
        note: photoNote.trim() || undefined,
      });
      setPhotoNote('');
    } catch {
      setPhotoError('Could not process that photograph.');
    } finally {
      inputEl.value = '';
    }
  };

  const leftPhoto = progressPhotos.find((p) => p.id === compareLeftId) ?? progressPhotos[progressPhotos.length - 1];
  const rightPhoto = progressPhotos.find((p) => p.id === compareRightId) ?? progressPhotos[0];

  return (
    <div className="space-y-6">
      {/* Sub-Tabs */}
      <div className="inline-flex rounded-xl bg-[#EFECE6] dark:bg-[#171A21] p-1 border border-[#E6E3DD] dark:border-[#262A34]">
        {(
          [
            ['weight', 'Morning Weigh-In'],
            ['measurements', 'Body Measurements'],
            ['photos', 'Private Progress Photos'],
          ] as [BodySubTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] ${
              subTab === id
                ? 'bg-white dark:bg-[#262A34] text-[#18191B] dark:text-white shadow-xs'
                : 'text-[#6B7280] dark:text-[#9CA3AF]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* WEIGHT TAB */}
      {subTab === 'weight' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            {[
              { label: 'Selected Day', val: existingToday ? `${existingToday.weightKg} kg` : '—' },
              { label: 'Previous Day', val: prevDayEntry ? `${prevDayEntry.weightKg} kg` : '—' },
              {
                label: trendInfo.method === 'ema' ? 'EMA Trend Weight' : '7d Trend Weight',
                val: `${emaTrendWeight} kg`,
              },
              { label: '30-Day Avg', val: `${monthlyAvg} kg` },
              {
                label: 'Overall Change',
                val: `${overallChange > 0 ? '+' : ''}${overallChange} kg`,
              },
              { label: 'To Goal', val: `${remainingKg} kg` },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-4"
              >
                <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">{item.label}</div>
                <div className="text-lg font-bold font-mono tabular-nums mt-1">{item.val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleWeightSubmit}
              className="lg:col-span-4 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4"
            >
              <h3 className="text-base font-semibold flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
                Log Morning Weight
              </h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                Weigh in after waking and using the bathroom, before eating or drinking. Your smoothed EMA trend weight drives calorie, protein, and timeline math.
              </p>

              <div>
                <label htmlFor="morning-weight-kg" className="block text-xs font-medium mb-1">
                  Weight on {selectedDate} (kg)
                </label>
                <input
                  id="morning-weight-kg"
                  type="number"
                  step="0.1"
                  min="30"
                  max="220"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder="e.g. 64.0"
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2.5 text-base font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="morning-weight-note" className="block text-xs font-medium mb-1">
                  Optional Note
                </label>
                <input
                  id="morning-weight-note"
                  type="text"
                  value={weightNote}
                  onChange={(e) => setWeightNote(e.target.value)}
                  placeholder="e.g. Salty dinner yesterday, sore legs"
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm"
                />
              </div>

              {profile.cycleTrackingEnabled && (
                <label className="flex items-center gap-2 text-xs text-[#525866] dark:text-[#A1A7B3] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(existingCycleDay?.highWaterRetentionExpected)}
                    onChange={(e) =>
                      logCycleDay({
                        date: selectedDate,
                        phaseNote: e.target.checked ? 'Higher water retention expected' : existingCycleDay?.phaseNote,
                        highWaterRetentionExpected: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded accent-[#2E6F5E]"
                  />
                  Cycle / higher water retention expected today
                </label>
              )}

              {weightFeedback && (
                <p
                  role={weightFeedback.ok ? 'status' : 'alert'}
                  className={`text-xs font-medium ${
                    weightFeedback.ok
                      ? 'text-[#2E6F5E] dark:text-[#4BA38B]'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {weightFeedback.msg}
                </p>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-[#2E6F5E] py-3 text-sm font-semibold text-white hover:bg-[#24594B] min-h-[44px]"
              >
                Save Weigh-In
              </button>
            </form>

            <section className="lg:col-span-8 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold">Daily Weigh-Ins &amp; EMA Trend Line</h3>
                <span className="text-xs font-mono text-[#6B7280] dark:text-[#9CA3AF]">
                  Start {profile.startWeightKg} kg → Goal {formatTargetWeightLabel(profile)}
                </span>
              </div>
              <WeightTrendChart
                points={chartPoints}
                goalMidKg={goalMid}
                trendMethod={trendInfo.method}
              />
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                Daily swings of 1–2 kg from water, salt, and the menstrual cycle are normal—watch the smoothed trend line rather than any single morning number.
              </p>
            </section>
          </div>

          {/* Weigh-in History Table with Edit/Delete */}
          <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E6E3DD] dark:border-[#262A34]">
              <h3 className="text-sm font-semibold">Recent Weigh-In Log</h3>
            </div>
            <div className="divide-y divide-[#E6E3DD] dark:divide-[#262A34] max-h-80 overflow-y-auto">
              {[...sortedWeights].reverse().map((entry) => (
                <div key={entry.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  {editingWeightId === entry.id ? (
                    <div className="flex items-center gap-2 flex-1">
                      <span className="text-xs font-mono">{entry.date}</span>
                      <input
                        type="number"
                        step="0.1"
                        value={editWeightVal}
                        onChange={(e) => setEditWeightVal(e.target.value)}
                        aria-label={`Edit weight for ${entry.date}`}
                        className="w-24 rounded-lg border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2 py-1 text-sm font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          upsertWeightLog(entry.date, Number(editWeightVal) || entry.weightKg, entry.note);
                          setEditingWeightId(null);
                        }}
                        className="rounded-lg bg-[#2E6F5E] px-3 py-1 text-xs font-semibold text-white"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingWeightId(null)}
                        className="rounded-lg border border-[#E6E3DD] dark:border-[#262A34] px-2.5 py-1 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div>
                      <span className="text-xs font-mono text-[#6B7280] dark:text-[#9CA3AF] mr-3">
                        {entry.date}
                      </span>
                      <span className="text-sm font-semibold font-mono tabular-nums">
                        {entry.weightKg} kg
                      </span>
                      {entry.note && (
                        <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] ml-2">
                          · {entry.note}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit weigh-in ${entry.date}`}
                      onClick={() => {
                        setEditingWeightId(entry.id);
                        setEditWeightVal(String(entry.weightKg));
                      }}
                      className="p-2 text-[#6B7280] hover:text-[#18191B] dark:hover:text-white"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete weigh-in ${entry.date}`}
                      onClick={() => deleteWeightLog(entry.id)}
                      className="p-2 text-[#6B7280] hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* MEASUREMENTS TAB */}
      {subTab === 'measurements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleMeasSubmit}
            className="lg:col-span-5 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4"
          >
            <h3 className="text-base font-semibold flex items-center gap-2">
              <Ruler className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
              Body Measurements ({selectedDate})
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['waist-cm', 'Waist (cm)', waist, setWaist],
                ['hips-cm', 'Hips (cm)', hips, setHips],
                ['thighs-cm', 'Thighs (cm)', thighs, setThighs],
                ['arms-cm', 'Upper Arms (cm)', arms, setArms],
                ['chest-cm', 'Chest (cm)', chest, setChest],
              ].map(([id, label, val, setter]) => (
                <div key={String(id)}>
                  <label htmlFor={String(id)} className="block text-xs font-medium mb-1">
                    {String(label)}
                  </label>
                  <input
                    id={String(id)}
                    type="number"
                    step="0.1"
                    min="10"
                    value={String(val)}
                    onChange={(e) => (setter as React.Dispatch<React.SetStateAction<string>>)(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>
              ))}
            </div>
            {measFeedback && (
              <p role="status" className="text-xs font-medium text-[#2E6F5E] dark:text-[#4BA38B]">
                {measFeedback}
              </p>
            )}
            <button
              type="submit"
              className="w-full rounded-xl bg-[#2E6F5E] py-3 text-sm font-semibold text-white hover:bg-[#24594B] min-h-[44px]"
            >
              Save Measurements
            </button>
          </form>

          <section className="lg:col-span-7 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4">
            <h3 className="text-base font-semibold">Baseline vs Latest Comparison</h3>
            {firstMeas && lastMeas ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#E6E3DD] dark:border-[#262A34] text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      <th className="text-left py-2 font-medium">Site</th>
                      <th className="text-right py-2 font-medium">First ({firstMeas.date})</th>
                      <th className="text-right py-2 font-medium">Latest ({lastMeas.date})</th>
                      <th className="text-right py-2 font-medium">Change</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E3DD] dark:divide-[#262A34] font-mono tabular-nums">
                    {(
                      [
                        ['Waist', firstMeas.waistCm, lastMeas.waistCm],
                        ['Hips', firstMeas.hipsCm, lastMeas.hipsCm],
                        ['Thighs', firstMeas.thighsCm, lastMeas.thighsCm],
                        ['Upper Arms', firstMeas.upperArmsCm, lastMeas.upperArmsCm],
                        ['Chest', firstMeas.chestCm, lastMeas.chestCm],
                      ] as [string, number, number][]
                    ).map(([site, startV, latestV]) => {
                      const diff = round1(latestV - startV);
                      return (
                        <tr key={site}>
                          <td className="py-2.5 font-sans font-medium">{site}</td>
                          <td className="py-2.5 text-right">{startV} cm</td>
                          <td className="py-2.5 text-right">{latestV} cm</td>
                          <td className="py-2.5 text-right text-[#2E6F5E] dark:text-[#4BA38B]">
                            {diff > 0 ? `+${diff}` : diff} cm
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-[#6B7280]">No measurements logged yet.</p>
            )}

            <div className="pt-2 border-t border-[#E6E3DD] dark:border-[#262A34] space-y-2">
              <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                Measurement History
              </h4>
              {sortedMeasurements.map((m) => (
                <div key={m.id} className="flex items-center justify-between text-xs py-1">
                  <span className="font-mono tabular-nums">
                    {m.date} · W {m.waistCm} · H {m.hipsCm} · T {m.thighsCm} · A {m.upperArmsCm} · C {m.chestCm} cm
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete measurements ${m.date}`}
                    onClick={() => deleteMeasurementLog(m.id)}
                    className="p-1.5 text-[#6B7280] hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* PRIVATE PROGRESS PHOTOS TAB */}
      {subTab === 'photos' && (
        <div className="space-y-6">
          <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#2E6F5E] dark:text-[#4BA38B] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold">Private On-Device Progress Photos</h3>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                  Photographs are resized and compressed locally on your iPhone/browser before saving to private IndexedDB storage. They are never uploaded to any cloud server.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="photo-date" className="block text-xs font-medium mb-1">
                  Date
                </label>
                <input
                  id="photo-date"
                  type="date"
                  value={photoDate}
                  onChange={(e) => setPhotoDate(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label htmlFor="photo-pose" className="block text-xs font-medium mb-1">
                  Angle
                </label>
                <select
                  id="photo-pose"
                  value={photoPose}
                  onChange={(e) => setPhotoPose(e.target.value as ProgressPhotoEntry['pose'])}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm"
                >
                  <option value="Front">Front</option>
                  <option value="Side">Side</option>
                  <option value="Back">Back</option>
                </select>
              </div>
              <div>
                <label htmlFor="photo-note" className="block text-xs font-medium mb-1">
                  Note (optional)
                </label>
                <input
                  id="photo-note"
                  type="text"
                  value={photoNote}
                  onChange={(e) => setPhotoNote(e.target.value)}
                  placeholder="e.g. Month 1 morning light"
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="progress-photo-input"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2E6F5E] px-4 py-2.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#24594B] min-h-[44px]"
              >
                <Camera className="w-4 h-4" />
                Upload or Take Progress Photo
              </label>
              <input
                id="progress-photo-input"
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
              {photoError && <p className="text-xs text-red-600 mt-2">{photoError}</p>}
            </div>
          </section>

          {progressPhotos.length >= 2 && leftPhoto && rightPhoto && (
            <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4">
              <h3 className="text-base font-semibold">Side-by-Side Comparison</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <select
                    aria-label="Select earlier comparison photo"
                    value={leftPhoto.id}
                    onChange={(e) => setCompareLeftId(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-xs font-mono"
                  >
                    {progressPhotos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.date} · {p.pose}
                      </option>
                    ))}
                  </select>
                  <img
                    src={leftPhoto.photoDataUrl}
                    alt={`${leftPhoto.pose} on ${leftPhoto.date}`}
                    className="w-full aspect-[3/4] object-cover rounded-xl border border-[#E6E3DD] dark:border-[#262A34]"
                  />
                </div>
                <div className="space-y-2">
                  <select
                    aria-label="Select later comparison photo"
                    value={rightPhoto.id}
                    onChange={(e) => setCompareRightId(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-xs font-mono"
                  >
                    {progressPhotos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.date} · {p.pose}
                      </option>
                    ))}
                  </select>
                  <img
                    src={rightPhoto.photoDataUrl}
                    alt={`${rightPhoto.pose} on ${rightPhoto.date}`}
                    className="w-full aspect-[3/4] object-cover rounded-xl border border-[#E6E3DD] dark:border-[#262A34]"
                  />
                </div>
              </div>
            </section>
          )}

          {/* Photo Gallery */}
          <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {progressPhotos.length === 0 ? (
              <div className="col-span-full rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-6 text-center text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                No private progress photos stored yet. Upload your Day 1 photos to compare monthly changes.
              </div>
            ) : (
              progressPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] overflow-hidden"
                >
                  <img
                    src={photo.photoDataUrl}
                    alt={`${photo.pose} on ${photo.date}`}
                    className="w-full aspect-[3/4] object-cover"
                  />
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-mono font-semibold truncate">
                        {photo.date} · {photo.pose}
                      </div>
                      <div className="text-[11px] font-mono text-[#6B7280]">
                        {photo.originalKb}KB → {photo.compressedKb}KB
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete photo from ${photo.date}`}
                      onClick={() => deleteProgressPhoto(photo.id)}
                      className="p-1.5 text-[#6B7280] hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      )}
    </div>
  );
};
