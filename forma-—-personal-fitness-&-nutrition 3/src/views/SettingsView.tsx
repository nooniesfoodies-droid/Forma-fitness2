import React, { useEffect, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useApp } from '../context/AppContext';
import { validateBackupJson } from '../db/idb';
import { calculateTdeeAndDeficit } from '../utils/calculations';

export const SettingsView: React.FC = () => {
  const { data, updateProfile, importFullBackup, resetToFreshDayOne } = useApp();
  const { profile, weightLogs } = data;

  const latestWeight =
    weightLogs.length > 0
      ? [...weightLogs].sort((a, b) => b.date.localeCompare(a.date))[0].weightKg
      : profile.startWeightKg;

  const energyEstimate = calculateTdeeAndDeficit(profile, latestWeight);

  const [calInput, setCalInput] = useState(String(profile.calorieTarget));
  const [proInput, setProInput] = useState(String(profile.proteinTargetG));
  const [carbInput, setCarbInput] = useState(String(profile.carbsTargetG));
  const [fatInput, setFatInput] = useState(String(profile.fatTargetG));
  const [waterInput, setWaterInput] = useState(String(profile.waterTargetMl));
  const [startDateInput, setStartDateInput] = useState(profile.startDate);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmFresh, setConfirmFresh] = useState(false);

  useEffect(() => {
    setCalInput(String(profile.calorieTarget));
    setProInput(String(profile.proteinTargetG));
    setCarbInput(String(profile.carbsTargetG));
    setFatInput(String(profile.fatTargetG));
    setWaterInput(String(profile.waterTargetMl));
    setStartDateInput(profile.startDate);
  }, [
    profile.calorieTarget,
    profile.proteinTargetG,
    profile.carbsTargetG,
    profile.fatTargetG,
    profile.waterTargetMl,
    profile.startDate,
  ]);

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      calorieTarget: Math.max(1150, Math.round(Number(calInput) || profile.calorieTarget)),
      proteinTargetG: Math.max(60, Math.round(Number(proInput) || profile.proteinTargetG)),
      carbsTargetG: Math.max(50, Math.round(Number(carbInput) || profile.carbsTargetG)),
      fatTargetG: Math.max(30, Math.round(Number(fatInput) || profile.fatTargetG)),
      waterTargetMl: Math.max(1000, Math.round(Number(waterInput) || profile.waterTargetMl)),
      startDate: startDateInput || profile.startDate,
    });
    setStatusMsg('Targets saved locally to IndexedDB.');
    window.setTimeout(() => setStatusMsg(null), 2500);
  };

  const handleExportJson = () => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `forma-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const validated = validateBackupJson(text);
      importFullBackup(validated);
      setCalInput(String(validated.profile.calorieTarget));
      setProInput(String(validated.profile.proteinTargetG));
      setCarbInput(String(validated.profile.carbsTargetG));
      setFatInput(String(validated.profile.fatTargetG));
      setWaterInput(String(validated.profile.waterTargetMl));
      setStartDateInput(validated.profile.startDate);
      setStatusMsg('Backup restored successfully.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Invalid backup file.');
    } finally {
      inputEl.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Editable Nutrition & Hydration Targets */}
        <form
          onSubmit={handleSaveTargets}
          className="lg:col-span-7 rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Nutrition, Water &amp; Plan Targets</h2>
            {statusMsg && (
              <span className="text-xs font-medium text-[#2E6F5E] dark:text-[#4BA38B]">
                {statusMsg}
              </span>
            )}
          </div>

          <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3.5 text-xs text-[#525866] dark:text-[#A1A7B3] space-y-1.5 leading-relaxed">
            <div>
              <strong>Initial Estimate — Not a Medically Verified Requirement:</strong> Using the Mifflin-St Jeor formula for age {profile.age}, height {profile.heightCm} cm, and current weight {latestWeight} kg, estimated resting BMR is{' '}
              <span className="font-mono font-semibold text-[#18191B] dark:text-[#F3F4F6]">
                {energyEstimate.bmr} kcal/day
              </span>{' '}
              and estimated TDEE (×{profile.activityMultiplier}) is{' '}
              <span className="font-mono font-semibold text-[#18191B] dark:text-[#F3F4F6]">
                ~{energyEstimate.tdee} kcal/day
              </span>
              .
            </div>
            <div>
              The default 1,450 kcal starting target (currently set to{' '}
              <span className="font-mono font-semibold text-[#18191B] dark:text-[#F3F4F6]">
                {profile.calorieTarget} kcal/day
              </span>
              , ~{energyEstimate.estimatedWeeklyLossKg} kg/week projected) is only an <strong>editable initial estimate</strong>, not medical advice or a medically verified requirement. Adjust it anytime below based on your energy, recovery, 2–3 week average weight trend, or guidance from a qualified healthcare professional.
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="set-cal" className="block text-xs font-medium mb-1">
                Daily Calories (kcal)
              </label>
              <input
                id="set-cal"
                type="number"
                min="1150"
                step="25"
                value={calInput}
                onChange={(e) => setCalInput(e.target.value)}
                className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums"
              />
              <span className="block text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                Editable initial estimate
              </span>
            </div>
            <div>
              <label htmlFor="set-pro" className="block text-xs font-medium mb-1">
                Protein (g)
              </label>
              <input
                id="set-pro"
                type="number"
                min="60"
                value={proInput}
                onChange={(e) => setProInput(e.target.value)}
                className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="set-carb" className="block text-xs font-medium mb-1">
                Carbs (g)
              </label>
              <input
                id="set-carb"
                type="number"
                min="50"
                value={carbInput}
                onChange={(e) => setCarbInput(e.target.value)}
                className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="set-fat" className="block text-xs font-medium mb-1">
                Fat (g)
              </label>
              <input
                id="set-fat"
                type="number"
                min="30"
                value={fatInput}
                onChange={(e) => setFatInput(e.target.value)}
                className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="set-water" className="block text-xs font-medium mb-1">
                Water Target (ml)
              </label>
              <input
                id="set-water"
                type="number"
                min="1000"
                step="100"
                value={waterInput}
                onChange={(e) => setWaterInput(e.target.value)}
                className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="set-start-date" className="block text-xs font-medium mb-1">
                Program Start Date
              </label>
              <input
                id="set-start-date"
                type="date"
                value={startDateInput}
                onChange={(e) => setStartDateInput(e.target.value)}
                className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            className="rounded-xl bg-[#2E6F5E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#24594B] min-h-[44px]"
          >
            Save Targets
          </button>
        </form>

        {/* Appearance, Timer Preferences & JSON Backup */}
        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 space-y-4">
            <h3 className="text-base font-semibold">Appearance &amp; Workout Timer</h3>

            <div className="flex items-center justify-between">
              <span className="text-sm">Theme</span>
              <button
                type="button"
                onClick={() => updateProfile({ darkMode: !profile.darkMode })}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3.5 py-2 text-xs font-semibold min-h-[40px]"
              >
                {profile.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                {profile.darkMode ? 'Dark Mode On' : 'Light Mode On'}
              </button>
            </div>

            <label className="flex items-center justify-between text-sm">
              <span>Rest timer audio chime</span>
              <input
                type="checkbox"
                checked={profile.timerSoundEnabled}
                onChange={(e) => updateProfile({ timerSoundEnabled: e.target.checked })}
                className="h-4 w-4 rounded"
              />
            </label>

            <label className="flex items-center justify-between text-sm">
              <span>Rest timer vibration</span>
              <input
                type="checkbox"
                checked={profile.timerVibrationEnabled}
                onChange={(e) => updateProfile({ timerVibrationEnabled: e.target.checked })}
                className="h-4 w-4 rounded"
              />
            </label>

            <div className="pt-2 border-t border-[#E6E3DD] dark:border-[#262A34] flex items-center justify-between gap-2">
              <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">iPhone Home Screen</span>
              <PWAInstallButton variant="full" />
            </div>
          </section>

          <section className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 space-y-3">
            <h3 className="text-base font-semibold">Local IndexedDB Backup</h3>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              All logs auto-save locally on your device. Export a JSON file anytime to back up or move your history to a new phone.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2E6F5E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#24594B] min-h-[42px]"
              >
                <Download className="w-4 h-4" />
                Export JSON Backup
              </button>
              <label
                htmlFor="import-json-backup"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-2.5 text-xs font-semibold cursor-pointer hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[42px]"
              >
                <Upload className="w-4 h-4" />
                Import JSON
              </label>
              <input
                id="import-json-backup"
                type="file"
                accept="application/json,.json"
                onChange={handleImportJson}
                className="sr-only"
              />
            </div>

            <div className="pt-2 border-t border-[#E6E3DD] dark:border-[#262A34]">
              {!confirmFresh ? (
                <button
                  type="button"
                  onClick={() => setConfirmFresh(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] hover:text-red-600 py-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear sample history &amp; start fresh from Day 1
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-red-600">Erase logs and start Day 1?</span>
                  <button
                    type="button"
                    onClick={() => {
                      resetToFreshDayOne();
                      setConfirmFresh(false);
                      setStatusMsg('Reset to a clean Day 1 starting at 65.0 kg.');
                    }}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmFresh(false)}
                    className="rounded-lg border border-[#E6E3DD] dark:border-[#262A34] px-3 py-1.5 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Free GitHub Pages Hosting Guide */}
      <section className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 sm:p-6 space-y-2">
        <h3 className="text-base font-semibold">Zero-Cost Hosting on GitHub Pages</h3>
        <ol className="text-xs text-[#525866] dark:text-[#A1A7B3] list-decimal list-inside space-y-1 leading-relaxed">
          <li>Download the project ZIP and push all files to a free GitHub repository.</li>
          <li>In GitHub, open <strong>Settings → Pages</strong> and set <strong>Build and deployment Source</strong> to <strong>GitHub Actions</strong> (the workflow in <code>.github/workflows/deploy.yml</code> is already included).</li>
          <li>Once published, open your <code>https://&lt;username&gt;.github.io/&lt;repo&gt;/</code> URL in Safari on your iPhone and tap <strong>Share → Add to Home Screen</strong>.</li>
        </ol>
      </section>
    </div>
  );
};
