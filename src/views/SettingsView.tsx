import { testGeminiApiKey } from '../utils/geminiVision';
import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Calculator,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Droplets,
  Eye,
  EyeOff,
  ExternalLink,
  History,
  Info,
  KeyRound,
  Monitor,
  Moon,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { BmiScaleBar, MacroDistributionChart } from '../components/Charts';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useApp } from '../context/AppContext';
import { sanitizeBackupForExport, validateBackupJson } from '../db/idb';
import type { ActivityLevel, FitnessGoal, Sex, ThemeMode, UserProfile } from '../types/fitness';
import {
  ACTIVITY_LEVEL_OPTIONS,
  calculateComprehensivePlan,
  calculateMacroDistributionPercentages,
  FITNESS_GOAL_OPTIONS,
  getActivityMultiplierForLevel,
  round1,
} from '../utils/calculations';
import {
  formatReadableDate,
  listAvailableDailyRecapDates,
  listAvailableWeeklyRecapRanges,
} from '../utils/recapEngine';

export const SettingsView: React.FC = () => {
  const {
    data,
    todayIso,
    trendWeightInfo,
    weeklyCheckIn,
    updateProfile,
    activateMaintenanceWeek,
    endMaintenanceWeek,
    importFullBackup,
    resetToFreshDayOne,
    openDailyRecap,
    openWeeklyRecap,
    geminiApiKey,
    updateGeminiApiKey,
  } = useApp();
  const { profile, weightLogs, foodLogs } = data;

  const recentDailyDates = useMemo(
    () => listAvailableDailyRecapDates(data, todayIso, 14),
    [data, todayIso],
  );
  const recentWeeklyRanges = useMemo(
    () => listAvailableWeeklyRecapRanges(data, todayIso, 8),
    [data, todayIso],
  );

  // Personal Profile editable draft state
  const [nameInput, setNameInput] = useState(profile.name);
  const [dobInput, setDobInput] = useState(profile.dateOfBirth);
  const [sexInput, setSexInput] = useState<Sex>(profile.sex);
  const [heightInput, setHeightInput] = useState(String(profile.heightCm));
  const [currentWeightInput, setCurrentWeightInput] = useState(
    String(trendWeightInfo.trendWeightKg || profile.currentWeightKg),
  );
  const [targetWeightInput, setTargetWeightInput] = useState(String(profile.targetWeightKg));
  const [bodyFatInput, setBodyFatInput] = useState(
    profile.bodyFatPct !== null ? String(profile.bodyFatPct) : '',
  );
  const [activityInput, setActivityInput] = useState<ActivityLevel>(profile.activityLevel);
  const [trainingDaysInput, setTrainingDaysInput] = useState(String(profile.weeklyTrainingDays));
  const [goalInput, setGoalInput] = useState<FitnessGoal>(profile.fitnessGoal);
  const [ratePctInput, setRatePctInput] = useState(String(profile.targetLossRatePctPerWeek));
  const [proteinGoalInput, setProteinGoalInput] = useState(String(profile.proteinPerKgGoal));
  const [startDateInput, setStartDateInput] = useState(profile.startDate);

  // Manual nutritional & hydration target inputs
  const [calInput, setCalInput] = useState(String(profile.calorieTarget));
  const [proInput, setProInput] = useState(String(profile.proteinTargetG));
  const [carbInput, setCarbInput] = useState(String(profile.carbsTargetG));
  const [fatInput, setFatInput] = useState(String(profile.fatTargetG));
  const [fibreInput, setFibreInput] = useState(String(profile.fibreTargetG));
  const [waterInput, setWaterInput] = useState(String(profile.waterTargetMl));

  const [showFormulas, setShowFormulas] = useState(false);
  const [profileStatusMsg, setProfileStatusMsg] = useState<string | null>(null);
  const [targetsStatusMsg, setTargetsStatusMsg] = useState<string | null>(null);
  const [backupStatusMsg, setBackupStatusMsg] = useState<string | null>(null);
  const [confirmFresh, setConfirmFresh] = useState(false);

  // Gemini BYOK API Key state (stored strictly on-device in IndexedDB, never in backups)
  const [geminiKeyInput, setGeminiKeyInput] = useState(geminiApiKey);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [keyTestStatus, setKeyTestStatus] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    setGeminiKeyInput(geminiApiKey);
  }, [geminiApiKey]);

  useEffect(() => {
    if (!confirmFresh) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmFresh(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmFresh]);

  // Sync individual inputs only when the corresponding stored profile field changed externally
  const prevProfileRef = React.useRef<UserProfile>(profile);
  useEffect(() => {
    const prev = prevProfileRef.current;
    if (prev.name !== profile.name) setNameInput(profile.name);
    if (prev.dateOfBirth !== profile.dateOfBirth) setDobInput(profile.dateOfBirth);
    if (prev.sex !== profile.sex) setSexInput(profile.sex);
    if (prev.heightCm !== profile.heightCm) setHeightInput(String(profile.heightCm));
    if (prev.currentWeightKg !== profile.currentWeightKg) {
      setCurrentWeightInput(String(profile.currentWeightKg));
    }
    if (prev.targetWeightKg !== profile.targetWeightKg) {
      setTargetWeightInput(String(profile.targetWeightKg));
    }
    if (prev.bodyFatPct !== profile.bodyFatPct) {
      setBodyFatInput(profile.bodyFatPct !== null ? String(profile.bodyFatPct) : '');
    }
    if (prev.activityLevel !== profile.activityLevel) setActivityInput(profile.activityLevel);
    if (prev.weeklyTrainingDays !== profile.weeklyTrainingDays) {
      setTrainingDaysInput(String(profile.weeklyTrainingDays));
    }
    if (prev.fitnessGoal !== profile.fitnessGoal) setGoalInput(profile.fitnessGoal);
    if (prev.targetLossRatePctPerWeek !== profile.targetLossRatePctPerWeek) {
      setRatePctInput(String(profile.targetLossRatePctPerWeek));
    }
    if (prev.proteinPerKgGoal !== profile.proteinPerKgGoal) {
      setProteinGoalInput(String(profile.proteinPerKgGoal));
    }
    if (prev.startDate !== profile.startDate) setStartDateInput(profile.startDate);

    if (prev.calorieTarget !== profile.calorieTarget) setCalInput(String(profile.calorieTarget));
    if (prev.proteinTargetG !== profile.proteinTargetG) setProInput(String(profile.proteinTargetG));
    if (prev.carbsTargetG !== profile.carbsTargetG) setCarbInput(String(profile.carbsTargetG));
    if (prev.fatTargetG !== profile.fatTargetG) setFatInput(String(profile.fatTargetG));
    if (prev.fibreTargetG !== profile.fibreTargetG) setFibreInput(String(profile.fibreTargetG));
    if (prev.waterTargetMl !== profile.waterTargetMl) setWaterInput(String(profile.waterTargetMl));

    prevProfileRef.current = profile;
  }, [profile]);

  const draftProfile: UserProfile = useMemo(() => {
    const parsedHeight = Number(heightInput);
    const parsedCurrWt = Number(currentWeightInput);
    const parsedTargetWt = Number(targetWeightInput);
    const trimmedBf = bodyFatInput.trim();
    const parsedBf = trimmedBf === '' ? null : Number(trimmedBf);
    const parsedDays = Number(trainingDaysInput);
    const parsedRatePct = Number(ratePctInput);
    const parsedProGoal = Number(proteinGoalInput);

    return {
      ...profile,
      name: nameInput,
      dateOfBirth: dobInput,
      sex: sexInput,
      heightCm: heightInput.trim() === '' ? NaN : parsedHeight,
      currentWeightKg: currentWeightInput.trim() === '' ? NaN : parsedCurrWt,
      targetWeightKg: targetWeightInput.trim() === '' ? NaN : parsedTargetWt,
      bodyFatPct: parsedBf,
      activityLevel: activityInput,
      activityMultiplier: getActivityMultiplierForLevel(activityInput),
      weeklyTrainingDays: trainingDaysInput.trim() === '' ? NaN : parsedDays,
      fitnessGoal: goalInput,
      targetLossRatePctPerWeek: ratePctInput.trim() === '' ? NaN : parsedRatePct,
      proteinPerKgGoal: proteinGoalInput.trim() === '' ? NaN : parsedProGoal,
      startDate: startDateInput || profile.startDate,
    };
  }, [
    profile,
    nameInput,
    dobInput,
    sexInput,
    heightInput,
    currentWeightInput,
    targetWeightInput,
    bodyFatInput,
    activityInput,
    trainingDaysInput,
    goalInput,
    ratePctInput,
    proteinGoalInput,
    startDateInput,
  ]);

  // Automatically compute all scientific outputs using EMA trend weight & adaptive TDEE
  const plan = useMemo(
    () =>
      calculateComprehensivePlan(draftProfile, todayIso, {
        weightLogs,
        foodLogs,
      }),
    [draftProfile, todayIso, weightLogs, foodLogs],
  );

  // Live macro breakdown for the manual target fields
  const activeManualMacros = useMemo(
    () =>
      calculateMacroDistributionPercentages(
        Number(proInput) || 0,
        Number(carbInput) || 0,
        Number(fatInput) || 0,
      ),
    [proInput, carbInput, fatInput],
  );

  const buildValidatedProfilePatch = (targetDraft: UserProfile): Partial<UserProfile> => {
    const cleanTarget = round1(targetDraft.targetWeightKg);
    const effectiveTrendWt =
      weightLogs.length > 0 ? trendWeightInfo.trendWeightKg : round1(targetDraft.currentWeightKg);
    const ratePct = Math.round(targetDraft.targetLossRatePctPerWeek * 100) / 100;
    return {
      name: targetDraft.name.trim(),
      dateOfBirth: targetDraft.dateOfBirth,
      age: plan.calculatedAge,
      sex: targetDraft.sex,
      heightCm: round1(targetDraft.heightCm),
      currentWeightKg: effectiveTrendWt,
      targetWeightKg: cleanTarget,
      targetWeightMinKg: cleanTarget,
      targetWeightMaxKg: cleanTarget,
      bodyFatPct: targetDraft.bodyFatPct !== null ? round1(targetDraft.bodyFatPct) : null,
      activityLevel: targetDraft.activityLevel,
      activityMultiplier: getActivityMultiplierForLevel(targetDraft.activityLevel),
      weeklyTrainingDays: Math.round(targetDraft.weeklyTrainingDays),
      fitnessGoal: targetDraft.fitnessGoal,
      targetLossRatePctPerWeek: ratePct,
      weightChangeRateKgPerWeek: Math.round(((ratePct / 100) * effectiveTrendWt) * 100) / 100,
      proteinPerKgGoal: Math.round(targetDraft.proteinPerKgGoal * 100) / 100,
      startDate: targetDraft.startDate,
    };
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plan.validation.valid) {
      setProfileStatusMsg('Fix the highlighted validation errors before saving.');
      return;
    }
    updateProfile(buildValidatedProfilePatch(draftProfile));
    setProfileStatusMsg('Personal profile saved locally.');
    window.setTimeout(() => setProfileStatusMsg(null), 2800);
  };

  const handleUseTrendWeight = () => {
    const trendKg = round1(trendWeightInfo.trendWeightKg);
    setCurrentWeightInput(String(trendKg));
    const updatedDraft: UserProfile = {
      ...draftProfile,
      currentWeightKg: trendKg,
    };
    const nextPlan = calculateComprehensivePlan(updatedDraft, todayIso, { weightLogs, foodLogs });
    if (nextPlan.validation.valid) {
      updateProfile({
        currentWeightKg: trendKg,
      });
    }
    setProfileStatusMsg(
      `Recalculated using smoothed ${trendWeightInfo.method === 'ema' ? 'EMA' : '7-day'} trend weight (${trendKg} kg).`,
    );
    window.setTimeout(() => setProfileStatusMsg(null), 3200);
  };

  const handleApplyRecommendedTargets = () => {
    if (!plan.validation.valid) {
      setTargetsStatusMsg('Resolve profile validation errors above before applying targets.');
      return;
    }
    const patch: Partial<UserProfile> = {
      ...buildValidatedProfilePatch(draftProfile),
      calorieTarget: plan.recommendedCalories,
      proteinTargetG: plan.macros.proteinG,
      carbsTargetG: plan.macros.carbsG,
      fatTargetG: plan.macros.fatG,
      fibreTargetG: plan.recommendedFibreG,
      waterTargetMl: plan.recommendedWaterMl,
    };
    updateProfile(patch);
    setCalInput(String(plan.recommendedCalories));
    setProInput(String(plan.macros.proteinG));
    setCarbInput(String(plan.macros.carbsG));
    setFatInput(String(plan.macros.fatG));
    setFibreInput(String(plan.recommendedFibreG));
    setWaterInput(String(plan.recommendedWaterMl));
    setTargetsStatusMsg('Recommended targets applied and synced across your trackers.');
    window.setTimeout(() => setTargetsStatusMsg(null), 3200);
  };

  const handleSaveManualTargets = (e: React.FormEvent) => {
    e.preventDefault();
    const minCal = draftProfile.sex === 'male' ? 1500 : 1200;
    const cal = Math.max(minCal, Math.min(6000, Math.round(Number(calInput) || profile.calorieTarget)));
    const pro = Math.max(40, Math.min(400, Math.round(Number(proInput) || profile.proteinTargetG)));
    const carb = Math.max(20, Math.min(800, Math.round(Number(carbInput) || profile.carbsTargetG)));
    const fat = Math.max(25, Math.min(250, Math.round(Number(fatInput) || profile.fatTargetG)));
    const fibre = Math.max(15, Math.min(100, Math.round(Number(fibreInput) || profile.fibreTargetG)));
    const water = Math.max(1000, Math.min(6000, Math.round(Number(waterInput) || profile.waterTargetMl)));

    setCalInput(String(cal));
    setProInput(String(pro));
    setCarbInput(String(carb));
    setFatInput(String(fat));
    setFibreInput(String(fibre));
    setWaterInput(String(water));

    updateProfile({
      calorieTarget: cal,
      proteinTargetG: pro,
      carbsTargetG: carb,
      fatTargetG: fat,
      fibreTargetG: fibre,
      waterTargetMl: water,
      startDate: startDateInput || profile.startDate,
    });
    setTargetsStatusMsg('Manual targets saved and synced across Dashboard, Nutrition & Water.');
    window.setTimeout(() => setTargetsStatusMsg(null), 3000);
  };

  const handleExportJson = () => {
    const safeBackup = sanitizeBackupForExport(data);
    const json = JSON.stringify(safeBackup, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `forma-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveGeminiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = geminiKeyInput.trim();
    await updateGeminiApiKey(cleaned);
    setKeyTestStatus(
      cleaned
        ? { ok: true, message: 'Gemini API key saved on this device only.' }
        : { ok: true, message: 'Gemini API key removed from this device.' },
    );
  };

  const handleTestGeminiKey = async () => {
    const keyToTest = geminiKeyInput.trim() || geminiApiKey;
    if (!keyToTest) {
      setKeyTestStatus({ ok: false, message: 'Enter a Gemini API key first.' });
      return;
    }
    setTestingKey(true);
    setKeyTestStatus(null);
    try {
      const res = await testGeminiApiKey(keyToTest);
      if (res.ok && geminiKeyInput.trim() !== geminiApiKey) {
        await updateGeminiApiKey(geminiKeyInput.trim());
      }
      setKeyTestStatus(res);
    } catch (err) {
      setKeyTestStatus({
        ok: false,
        message: `Could not test the key: ${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      setTestingKey(false);
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const validated = validateBackupJson(text);
      importFullBackup(validated);
      setBackupStatusMsg('Backup restored successfully.');
    } catch (err) {
      setBackupStatusMsg(err instanceof Error ? err.message : 'Invalid backup file.');
    } finally {
      inputEl.value = '';
    }
  };

  const selectedActivityMeta = ACTIVITY_LEVEL_OPTIONS.find((o) => o.value === activityInput);
  const selectedGoalMeta = FITNESS_GOAL_OPTIONS.find((o) => o.value === goalInput);

  return (
    <div className="space-y-6">
      {/* SECTION 1: PERSONAL PROFILE */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold flex items-center gap-2">
              <User className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
              Personal Profile &amp; Goal Parameters
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              Changes below update your BMI, BMR, TDEE, and recommended intake live.
            </p>
          </div>
          {profileStatusMsg && (
            <span
              role="status"
              className="text-xs font-medium text-[#2E6F5E] dark:text-[#4BA38B]"
            >
              {profileStatusMsg}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Name */}
          <div className="sm:col-span-2">
            <label htmlFor="profile-name" className="block text-xs font-medium mb-1">
              Name / Profile Title
            </label>
            <input
              id="profile-name"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm min-h-[42px]"
            />
            {plan.validation.errors.name && (
              <p role="alert" className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                {plan.validation.errors.name}
              </p>
            )}
          </div>

          {/* Date of Birth & Auto Age */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="profile-dob" className="block text-xs font-medium">
                Date of Birth
              </label>
              <span
                data-testid="calculated-age-badge"
                className="text-[11px] font-mono font-semibold text-[#2E6F5E] dark:text-[#4BA38B]"
              >
                Age: {plan.calculatedAge} yrs
              </span>
            </div>
            <input
              id="profile-dob"
              type="date"
              value={dobInput}
              onChange={(e) => setDobInput(e.target.value)}
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono min-h-[42px]"
            />
            {plan.validation.errors.dateOfBirth && (
              <p role="alert" className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                {plan.validation.errors.dateOfBirth}
              </p>
            )}
          </div>

          {/* Sex */}
          <div>
            <label htmlFor="profile-sex" className="block text-xs font-medium mb-1">
              Sex (Metabolic Equation)
            </label>
            <select
              id="profile-sex"
              value={sexInput}
              onChange={(e) => setSexInput(e.target.value as Sex)}
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm min-h-[42px]"
            >
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </div>

          {/* Height */}
          <div>
            <label htmlFor="profile-height" className="block text-xs font-medium mb-1">
              Height (cm)
            </label>
            <input
              id="profile-height"
              type="number"
              step="0.5"
              min="120"
              max="230"
              value={heightInput}
              onChange={(e) => setHeightInput(e.target.value)}
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px]"
            />
            {plan.validation.errors.heightCm && (
              <p role="alert" className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                {plan.validation.errors.heightCm}
              </p>
            )}
          </div>

          {/* Current Trend Weight */}
          <div>
            <div className="flex items-center justify-between mb-1 gap-1">
              <label htmlFor="profile-current-weight" className="block text-xs font-medium">
                {weightLogs.length > 0 ? 'Trend Weight (EMA, kg)' : 'Current Weight (kg)'}
              </label>
              {weightLogs.length > 0 && (
                <span className="text-[11px] font-mono text-[#2E6F5E] dark:text-[#4BA38B]">
                  {trendWeightInfo.trendWeightKg} kg
                </span>
              )}
            </div>
            <input
              id="profile-current-weight"
              type="number"
              step="0.1"
              min="35"
              max="250"
              value={currentWeightInput}
              onChange={(e) => setCurrentWeightInput(e.target.value)}
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px]"
            />
            {plan.validation.errors.currentWeightKg && (
              <p role="alert" className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                {plan.validation.errors.currentWeightKg}
              </p>
            )}
          </div>

          {/* Target Weight */}
          <div>
            <label htmlFor="profile-target-weight" className="block text-xs font-medium mb-1">
              Target Weight (kg)
            </label>
            <input
              id="profile-target-weight"
              type="number"
              step="0.1"
              min="35"
              max="220"
              value={targetWeightInput}
              onChange={(e) => setTargetWeightInput(e.target.value)}
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px]"
            />
            {plan.validation.errors.targetWeightKg && (
              <p role="alert" className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                {plan.validation.errors.targetWeightKg}
              </p>
            )}
          </div>

          {/* Optional Body Fat % */}
          <div>
            <label htmlFor="profile-body-fat" className="block text-xs font-medium mb-1">
              Body Fat % (optional)
            </label>
            <input
              id="profile-body-fat"
              type="number"
              step="0.5"
              min="5"
              max="60"
              placeholder="Optional (e.g. 28)"
              value={bodyFatInput}
              onChange={(e) => setBodyFatInput(e.target.value)}
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px]"
            />
            {plan.validation.errors.bodyFatPct && (
              <p role="alert" className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                {plan.validation.errors.bodyFatPct}
              </p>
            )}
          </div>

          {/* Activity Level */}
          <div className="sm:col-span-2">
            <label htmlFor="profile-activity" className="block text-xs font-medium mb-1">
              Activity Level (PAL Multiplier)
            </label>
            <select
              id="profile-activity"
              value={activityInput}
              onChange={(e) => setActivityInput(e.target.value as ActivityLevel)}
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm min-h-[42px]"
            >
              {ACTIVITY_LEVEL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} (×{opt.multiplier})
                </option>
              ))}
            </select>
            {selectedActivityMeta && (
              <span className="block text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                {selectedActivityMeta.description}
              </span>
            )}
          </div>

          {/* Weekly Training Frequency */}
          <div>
            <label htmlFor="profile-training-days" className="block text-xs font-medium mb-1">
              Training Days / Week
            </label>
            <input
              id="profile-training-days"
              type="number"
              min="0"
              max="7"
              step="1"
              value={trainingDaysInput}
              onChange={(e) => setTrainingDaysInput(e.target.value)}
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px]"
            />
            {plan.validation.errors.weeklyTrainingDays && (
              <p role="alert" className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                {plan.validation.errors.weeklyTrainingDays}
              </p>
            )}
          </div>

          {/* Program Start Date */}
          <div>
            <label htmlFor="profile-start-date" className="block text-xs font-medium mb-1">
              Program Start Date
            </label>
            <input
              id="profile-start-date"
              type="date"
              value={startDateInput}
              onChange={(e) => setStartDateInput(e.target.value)}
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono min-h-[42px]"
            />
          </div>

          {/* Fitness Goal */}
          <div className="sm:col-span-2">
            <label htmlFor="profile-goal" className="block text-xs font-medium mb-1">
              Fitness Goal
            </label>
            <select
              id="profile-goal"
              value={goalInput}
              onChange={(e) => {
                const nextGoal = e.target.value as FitnessGoal;
                setGoalInput(nextGoal);
                if (nextGoal === 'maintenance') {
                  setRatePctInput('0');
                } else if (nextGoal === 'body_recomposition') {
                  setRatePctInput('0.35');
                } else if (nextGoal === 'fat_loss' && (Number(ratePctInput) === 0 || !Number.isFinite(Number(ratePctInput)))) {
                  setRatePctInput('0.7');
                } else if (nextGoal === 'muscle_gain' && (Number(ratePctInput) === 0 || Number(ratePctInput) > 0.8)) {
                  setRatePctInput('0.35');
                }
              }}
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm min-h-[42px]"
            >
              {FITNESS_GOAL_OPTIONS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
            {selectedGoalMeta && (
              <span className="block text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                {selectedGoalMeta.description}
              </span>
            )}
          </div>

          {/* Target Rate as % of Body Weight / Week */}
          <div>
            <label htmlFor="profile-rate-pct" className="block text-xs font-medium mb-1">
              Target Rate (% Body Weight / week)
            </label>
            <input
              id="profile-rate-pct"
              type="number"
              step="0.05"
              min="0"
              max={goalInput === 'muscle_gain' ? '0.8' : '1.5'}
              disabled={goalInput === 'maintenance' || goalInput === 'body_recomposition'}
              value={ratePctInput}
              onChange={(e) => setRatePctInput(e.target.value)}
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px] disabled:opacity-60"
            />
            <span className="block text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-1">
              {goalInput === 'maintenance'
                ? 'Maintenance holds near TDEE.'
                : `Default 0.7%/wk (safe 0.5–1.0%/wk) ≈ ${plan.targetLossRateKgPerWeek} kg/wk at ${plan.effectiveWeightKg} kg trend weight.`}
            </span>
            {plan.validation.errors.targetLossRatePctPerWeek && (
              <p role="alert" className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                {plan.validation.errors.targetLossRatePctPerWeek}
              </p>
            )}
          </div>

          {/* Protein Target g/kg of Goal Weight */}
          <div>
            <label htmlFor="profile-protein-mult" className="block text-xs font-medium mb-1">
              Protein Target (g/kg goal weight)
            </label>
            <input
              id="profile-protein-mult"
              type="number"
              step="0.1"
              min="1.8"
              max="2.2"
              value={proteinGoalInput}
              onChange={(e) => setProteinGoalInput(e.target.value)}
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px]"
            />
            <span className="block text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-1">
              1.8–2.2 g/kg goal weight (default 2.0), floored at ≥ 1.6 g/kg trend weight.
            </span>
            {plan.validation.errors.proteinPerKgGoal && (
              <p role="alert" className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                {plan.validation.errors.proteinPerKgGoal}
              </p>
            )}
          </div>
        </div>

        {/* Adaptive Check-In & Planned Maintenance Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          <div className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-3.5 space-y-1.5">
            <label htmlFor="weekly-checkin-mode" className="block text-xs font-semibold">
              Weekly Check-In Adjustments
            </label>
            <select
              id="weekly-checkin-mode"
              value={profile.weeklyCheckInMode}
              onChange={(e) =>
                updateProfile({ weeklyCheckInMode: e.target.value as 'ask' | 'auto' })
              }
              className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-2.5 py-2 text-xs min-h-[38px]"
            >
              <option value="ask">Ask me first (Recommended)</option>
              <option value="auto">Apply automatically</option>
            </select>
          </div>

          <div className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-3.5 space-y-2">
            <label className="flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer">
              <span>Planned maintenance weeks (every 10 wks)</span>
              <input
                type="checkbox"
                checked={profile.plannedMaintenanceWeeksEnabled}
                onChange={(e) =>
                  updateProfile({ plannedMaintenanceWeeksEnabled: e.target.checked })
                }
                className="h-4 w-4 rounded accent-[#2E6F5E]"
              />
            </label>
            {profile.plannedMaintenanceWeeksEnabled && (
              <button
                type="button"
                onClick={() =>
                  weeklyCheckIn.isMaintenanceWeekActive
                    ? endMaintenanceWeek()
                    : activateMaintenanceWeek()
                }
                className="w-full rounded-xl border border-[#2E6F5E]/40 bg-white dark:bg-[#171A21] px-2.5 py-1.5 text-[11px] font-semibold text-[#2E6F5E] dark:text-[#4BA38B]"
              >
                {weeklyCheckIn.isMaintenanceWeekActive
                  ? 'End Maintenance Week Early'
                  : 'Start Maintenance Week Now'}
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-3.5 flex items-center">
            <label className="flex items-center justify-between gap-2 w-full text-xs font-semibold cursor-pointer">
              <span>Note cycle / water-retention days on weigh-ins</span>
              <input
                type="checkbox"
                checked={Boolean(profile.cycleTrackingEnabled)}
                onChange={(e) => updateProfile({ cycleTrackingEnabled: e.target.checked })}
                className="h-4 w-4 rounded accent-[#2E6F5E]"
              />
            </label>
          </div>
        </div>

        {(plan.validation.warnings.length > 0 || plan.safetyFloorApplied) && (
          <div
            role="note"
            className="rounded-xl border border-amber-300/70 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/25 p-3.5 text-xs text-amber-900 dark:text-amber-200 space-y-1.5"
          >
            <div className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Adult Safety &amp; Guideline Notices
            </div>
            {plan.safetyFloorApplied && (
              <p>
                Calculated calorie target was clamped to the adult minimum safety floor ({plan.minSafeCalories} kcal/day) to protect resting metabolism and micronutrient adequacy.
              </p>
            )}
            {plan.validation.warnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={!plan.validation.valid}
            className="rounded-xl bg-[#2E6F5E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#24594B] min-h-[44px] disabled:opacity-50"
          >
            Save Personal Profile
          </button>

          {weightLogs.length > 0 && (
            <button
              type="button"
              onClick={handleUseTrendWeight}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-2.5 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[44px]"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#2E6F5E] dark:text-[#4BA38B]" />
              Sync EMA Trend Weight ({trendWeightInfo.trendWeightKg} kg)
            </button>
          )}
        </div>
      </form>

      {/* SECTION 1B: TRANSPARENCY CARD — HOW YOUR TARGETS ARE CALCULATED */}
      <section
        aria-label="How your targets are calculated"
        className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">How your targets are calculated</h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Plain-English breakdown of your trend weight, formula vs observed TDEE, and safety floors. Exercise &amp; step calories are already in TDEE (never added back).
            </p>
          </div>
          <span className="text-xs font-mono text-[#2E6F5E] dark:text-[#4BA38B] font-semibold">
            Next check-in: {weeklyCheckIn.nextCheckInDateIso}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3.5">
            <div className="text-[#6B7280] dark:text-[#9CA3AF]">Current Trend Weight</div>
            <div className="font-mono font-bold text-base mt-0.5">{plan.effectiveWeightKg} kg</div>
            <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              {trendWeightInfo.method === 'ema' ? 'EMA (α = 0.1)' : '7-day rolling fallback'}
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3.5">
            <div className="text-[#6B7280] dark:text-[#9CA3AF]">Formula TDEE</div>
            <div className="font-mono font-bold text-base mt-0.5">{plan.formulaTdee} kcal</div>
            <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              {plan.activeBmrFormula} ({plan.activeBmr}) × {plan.activityMultiplier}
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3.5">
            <div className="text-[#6B7280] dark:text-[#9CA3AF]">Observed TDEE</div>
            <div className="font-mono font-bold text-base mt-0.5">
              {plan.adaptiveTdee.isUnlocked && plan.adaptiveTdee.observedTdee !== null
                ? `${plan.adaptiveTdee.observedTdee} kcal`
                : 'Learning…'}
            </div>
            <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              {plan.adaptiveTdee.isUnlocked
                ? `${Math.round(plan.adaptiveTdee.observedBlendRatio * 100)}% weight (max ±100 kcal/wk)`
                : `${plan.adaptiveTdee.validFoodDays}/10 food days · ${plan.adaptiveTdee.weighInsCount}/6 weigh-ins`}
            </div>
          </div>

          <div className="rounded-xl bg-[#2E6F5E]/8 dark:bg-[#4BA38B]/15 border border-[#2E6F5E]/30 p-3.5">
            <div className="text-[#2E6F5E] dark:text-[#4BA38B] font-medium">Blended TDEE Used</div>
            <div className="font-mono font-bold text-base mt-0.5">{plan.tdee} kcal</div>
            <div className="text-[11px] text-[#525866] dark:text-[#A1A7B3] mt-0.5">
              Target {plan.recommendedCalories} kcal · Floor {plan.minSafeCalories} kcal
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: SCIENTIFIC CALCULATOR RESULTS (BMI, BMR, TDEE, TIMEFRAME) */}
      <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
              Scientific Health, Metabolic &amp; Nutrition Calculator
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              Evidence-based initial estimates derived from your profile — not medically verified clinical prescriptions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFormulas((prev) => !prev)}
            aria-expanded={showFormulas}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-medium hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
          >
            <Info className="w-3.5 h-3.5 text-[#2E6F5E] dark:text-[#4BA38B]" />
            Formulas &amp; Medical Disclaimer
            {showFormulas ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showFormulas && (
          <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-4 text-xs text-[#525866] dark:text-[#A1A7B3] space-y-2 leading-relaxed">
            <p>
              <strong>Estimates vs Medical Advice:</strong> All outputs below are statistical estimates based on validated population equations. Individual metabolism varies by genetics, sleep, stress, thyroid/hormone status, and training history. They do not replace personalised medical or dietetic care.
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>
                <strong>BMI:</strong> <code>weight (kg) ÷ height (m)²</code> evaluated against WHO adult categories.
              </li>
              <li>
                <strong>Mifflin–St Jeor BMR:</strong>{' '}
                <code>(10 × weight) + (6.25 × height cm) − (5 × age) {sexInput === 'male' ? '+ 5' : '− 161'}</code>.
              </li>
              <li>
                <strong>Katch–McArdle BMR (optional):</strong>{' '}
                <code>370 + 21.6 × Lean Body Mass (kg)</code> when optional body fat % is provided.
              </li>
              <li>
                <strong>TDEE &amp; Calorie Target:</strong>{' '}
                <code>BMR × Activity Multiplier</code> adjusted by <code>~7,700 kcal/kg</code> energy equivalence, bounded by adult floors (1,200 kcal female / 1,500 kcal male).
              </li>
              <li>
                <strong>Fibre &amp; Hydration:</strong> Fibre uses <code>14 g per 1,000 kcal</code> (min 25g female / 30g male). Hydration uses <code>~30 ml/kg + 50 ml per weekly training day</code>.
              </li>
            </ul>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* BMI Card + Scale Bar */}
          <div className="lg:col-span-5 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-4 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                  Body Mass Index (BMI)
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums mt-0.5">
                  {plan.bmi.bmi} <span className="text-xs font-normal text-[#6B7280]">kg/m²</span>
                </div>
              </div>
              <span className="rounded-lg bg-white dark:bg-[#171A21] border border-[#E6E3DD] dark:border-[#262A34] px-2.5 py-1 text-xs font-semibold text-[#18191B] dark:text-[#F3F4F6]">
                {plan.bmi.category}
              </span>
            </div>

            <BmiScaleBar bmi={plan.bmi.bmi} category={plan.bmi.category} />

            <div className="text-xs text-[#525866] dark:text-[#A1A7B3] space-y-1 leading-relaxed">
              <div>
                Reference normal BMI range (18.5–24.9) at {round1(draftProfile.heightCm || 153)} cm:{' '}
                <span className="font-mono font-semibold text-[#18191B] dark:text-[#F3F4F6]">
                  {plan.bmi.healthyRangeMinKg}–{plan.bmi.healthyRangeMaxKg} kg
                </span>
              </div>
              <p className="text-[11px]">{plan.bmi.explanation}</p>
            </div>
          </div>

          {/* Energy & Metabolism Metrics */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-4 space-y-1">
              <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                Mifflin–St Jeor BMR
              </div>
              <div className="text-xl font-bold font-mono tabular-nums">
                {plan.bmrMifflin.toLocaleString()} <span className="text-xs font-normal text-[#6B7280]">kcal/day</span>
              </div>
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                {plan.activeBmrFormula === 'Mifflin–St Jeor'
                  ? 'Active baseline for TDEE'
                  : 'Standard weight/height baseline'}
              </p>
            </div>

            <div className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-4 space-y-1">
              <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                Katch–McArdle BMR (Optional)
              </div>
              {plan.bmrKatchMcArdle ? (
                <>
                  <div className="text-xl font-bold font-mono tabular-nums text-[#2E6F5E] dark:text-[#4BA38B]">
                    {plan.bmrKatchMcArdle.bmr.toLocaleString()}{' '}
                    <span className="text-xs font-normal text-[#6B7280]">kcal/day</span>
                  </div>
                  <p className="text-[11px] text-[#525866] dark:text-[#A1A7B3] font-mono">
                    LBM {plan.bmrKatchMcArdle.leanBodyMassKg} kg · Fat {plan.bmrKatchMcArdle.fatMassKg} kg (Active for TDEE)
                  </p>
                </>
              ) : (
                <>
                  <div className="text-base font-semibold text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                    Not entered
                  </div>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                    Add optional Body Fat % above to estimate Lean Body Mass &amp; Katch–McArdle BMR.
                  </p>
                </>
              )}
            </div>

            <div className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-4 space-y-1">
              <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                Estimated TDEE (×{plan.activityMultiplier})
              </div>
              <div className="text-xl font-bold font-mono tabular-nums">
                {plan.tdee.toLocaleString()} <span className="text-xs font-normal text-[#6B7280]">kcal/day</span>
              </div>
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                Estimated maintenance expenditure ({plan.activeBmrFormula})
              </p>
            </div>

            <div className="rounded-xl border border-[#2E6F5E]/40 dark:border-[#4BA38B]/40 bg-[#2E6F5E]/5 dark:bg-[#4BA38B]/10 p-4 space-y-1">
              <div className="text-xs font-medium text-[#2E6F5E] dark:text-[#4BA38B]">
                Recommended Intake &amp; Energy Delta
              </div>
              <div className="text-xl font-bold font-mono tabular-nums">
                {plan.recommendedCalories.toLocaleString()}{' '}
                <span className="text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF]">kcal/day</span>
              </div>
              <p className="text-[11px] font-mono text-[#525866] dark:text-[#A1A7B3]">
                {plan.deficitOrSurplusKcal < 0
                  ? `${Math.abs(plan.deficitOrSurplusKcal)} kcal/day deficit`
                  : plan.deficitOrSurplusKcal > 0
                  ? `+${plan.deficitOrSurplusKcal} kcal/day surplus`
                  : '0 kcal (maintenance)'}
                {plan.safetyFloorApplied ? ` · Adult floor (${plan.minSafeCalories})` : ''}
              </p>
            </div>

            {/* Estimated Timeframe Approximation */}
            <div className="sm:col-span-2 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold">
                  Realistic Projection to Target Weight &amp; 6-Month Outlook
                </span>
                {plan.timeframe.optimisticDateIso && plan.timeframe.conservativeDateIso && (
                  <span className="text-xs font-mono font-semibold text-[#2E6F5E] dark:text-[#4BA38B]">
                    Est. {plan.timeframe.optimisticDateIso} – {plan.timeframe.conservativeDateIso}
                  </span>
                )}
              </div>
              <div className="text-sm font-medium">{plan.timeframe.summaryText}</div>
              <div className="text-xs font-mono text-[#525866] dark:text-[#A1A7B3]">
                6-Month Status: {plan.timeframe.sixMonthStatusLabel} · Projected 6-mo weight: {plan.timeframe.projectedWeightAt6MonthsKg} kg
              </div>
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] leading-relaxed">
                {plan.timeframe.approximationNote}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: MACRO DISTRIBUTION, FIBRE, HYDRATION & APPLY / MANUAL TARGETS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          {/* Recommended Breakdown + Apply One-Click */}
          <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold">
                  Recommended Macro, Fibre &amp; Hydration Plan
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Generated from your goal ({selectedGoalMeta?.label}), body size, and training frequency.
                </p>
              </div>
              <button
                type="button"
                onClick={handleApplyRecommendedTargets}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2E6F5E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#24594B] min-h-[44px] shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" />
                Apply Recommended Targets
              </button>
            </div>

            <MacroDistributionChart
              proteinG={plan.macros.proteinG}
              carbsG={plan.macros.carbsG}
              fatG={plan.macros.fatG}
              proteinPct={plan.macros.proteinPct}
              carbsPct={plan.macros.carbsPct}
              fatPct={plan.macros.fatPct}
              totalCalories={plan.recommendedCalories}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                    Recommended Daily Fibre
                  </div>
                  <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                    {plan.recommendedFibreG} g/day
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                    ~14 g per 1,000 kcal digestive target
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5 text-[#3A7CA5]" />
                    Estimated Daily Hydration
                  </div>
                  <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                    {plan.recommendedWaterMl.toLocaleString()} ml/day
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                    ~30 ml/kg + {Math.max(0, Math.round(draftProfile.weeklyTrainingDays || 0)) * 50} ml training allowance
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Editable Active / Manual Targets */}
          <form
            onSubmit={handleSaveManualTargets}
            className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold">Active Daily Tracker Targets (Editable)</h3>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Fine-tune any target manually. Applied immediately to Dashboard, Nutrition &amp; Water trackers.
                </p>
              </div>
              {targetsStatusMsg && (
                <span
                  role="status"
                  className="text-xs font-medium text-[#2E6F5E] dark:text-[#4BA38B]"
                >
                  {targetsStatusMsg}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="set-cal" className="block text-xs font-medium mb-1">
                  Daily Calories (kcal)
                </label>
                <input
                  id="set-cal"
                  type="number"
                  min={draftProfile.sex === 'male' ? 1500 : 1200}
                  step="25"
                  value={calInput}
                  onChange={(e) => setCalInput(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="set-pro" className="block text-xs font-medium mb-1">
                  Protein (g)
                </label>
                <input
                  id="set-pro"
                  type="number"
                  min="40"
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
                  min="20"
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
                  min="25"
                  value={fatInput}
                  onChange={(e) => setFatInput(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="set-fibre" className="block text-xs font-medium mb-1">
                  Fibre Target (g)
                </label>
                <input
                  id="set-fibre"
                  type="number"
                  min="15"
                  value={fibreInput}
                  onChange={(e) => setFibreInput(e.target.value)}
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
                  step="50"
                  value={waterInput}
                  onChange={(e) => setWaterInput(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] px-3.5 py-2.5 text-xs font-mono tabular-nums text-[#525866] dark:text-[#A1A7B3] flex flex-wrap items-center justify-between gap-2">
              <span>
                Manual macro energy: {activeManualMacros.totalMacroCalories} kcal
              </span>
              <span>
                P {activeManualMacros.proteinPct}% · C {activeManualMacros.carbsPct}% · F{' '}
                {activeManualMacros.fatPct}%
              </span>
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[#2E6F5E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#24594B] min-h-[44px]"
            >
              Save Manual Targets
            </button>
          </form>
        </div>

        {/* Right Column: Recap & Personalization, Appearance, Timer Preferences & Local JSON Backup */}
        <div className="lg:col-span-5 space-y-5">
          {/* Recap & Personalization Controls */}
          <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
                  Recap &amp; Personalization
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                  Configure your automated morning &amp; Monday reviews or replay past recaps anytime.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => openDailyRecap()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#18191B] dark:bg-white text-white dark:text-[#18191B] px-3.5 py-2.5 text-xs font-semibold hover:opacity-90 min-h-[44px]"
              >
                <Play className="w-3.5 h-3.5" />
                Replay Latest Daily
              </button>
              <button
                type="button"
                onClick={() => openWeeklyRecap()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3.5 py-2.5 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[44px]"
              >
                <CalendarRange className="w-3.5 h-3.5 text-[#2E6F5E] dark:text-[#4BA38B]" />
                Replay Weekly Review
              </button>
            </div>

            <div className="space-y-3 pt-1">
              <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
                <span>Daily morning recap</span>
                <input
                  type="checkbox"
                  checked={profile.dailyRecapEnabled}
                  onChange={(e) => updateProfile({ dailyRecapEnabled: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#2E6F5E]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
                <span>Weekly Monday recap</span>
                <input
                  type="checkbox"
                  checked={profile.weeklyRecapEnabled}
                  onChange={(e) => updateProfile({ weeklyRecapEnabled: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#2E6F5E]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
                <span>Auto-advance story slides</span>
                <input
                  type="checkbox"
                  checked={profile.recapAutoAdvance}
                  onChange={(e) => updateProfile({ recapAutoAdvance: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#2E6F5E]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-sm cursor-pointer">
                <span>Motivational reflections</span>
                <input
                  type="checkbox"
                  checked={profile.recapMotivationalEnabled}
                  onChange={(e) => updateProfile({ recapMotivationalEnabled: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#2E6F5E]"
                />
              </label>

              <div className="flex items-center justify-between gap-3 pt-1">
                <label htmlFor="recap-slide-duration" className="text-sm">
                  Story display duration
                </label>
                <select
                  id="recap-slide-duration"
                  value={profile.recapDurationSec}
                  onChange={(e) => updateProfile({ recapDurationSec: Number(e.target.value) })}
                  className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-1.5 text-xs font-mono"
                >
                  <option value={5}>5 sec</option>
                  <option value={7}>7 sec</option>
                  <option value={10}>10 sec</option>
                  <option value={15}>15 sec</option>
                </select>
              </div>
            </div>

            {/* Previous Recaps Browser */}
            <div className="pt-3 border-t border-[#E6E3DD] dark:border-[#262A34] space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#525866] dark:text-[#A1A7B3]">
                <History className="w-3.5 h-3.5" />
                Browse Previous Recaps
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                  Recent Completed Weeks (Mon–Sun)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {recentWeeklyRanges.slice(0, 4).map((wk) => (
                    <button
                      key={wk.weekStartIso}
                      type="button"
                      onClick={() => openWeeklyRecap(wk.weekStartIso)}
                      className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-1.5 text-[11px] font-mono hover:border-[#2E6F5E] dark:hover:border-[#4BA38B] transition-colors"
                    >
                      {wk.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                  Recent Daily Recaps
                </div>
                <div className="max-h-40 overflow-y-auto divide-y divide-[#E6E3DD] dark:divide-[#262A34] rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115]">
                  {recentDailyDates.map((dIso) => (
                    <button
                      key={dIso}
                      type="button"
                      onClick={() => openDailyRecap(dIso)}
                      className="w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-white dark:hover:bg-[#171A21] transition-colors min-h-[38px]"
                    >
                      <span className="font-medium">{formatReadableDate(dIso)}</span>
                      <span className="font-mono text-[11px] text-[#2E6F5E] dark:text-[#4BA38B]">
                        Open
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 space-y-4">
            <h3 className="text-base font-semibold">Appearance &amp; Workout Timer</h3>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                Appearance Mode
              </span>
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#EFECE6] dark:bg-[#0F1115] p-1">
                {(
                  [
                    { id: 'light', label: 'Light', Icon: Sun },
                    { id: 'dark', label: 'Dark', Icon: Moon },
                    { id: 'system', label: 'System', Icon: Monitor },
                  ] as { id: ThemeMode; label: string; Icon: React.ComponentType<{ className?: string }> }[]
                ).map(({ id, label, Icon }) => {
                  const active = profile.themeMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() =>
                        updateProfile({
                          themeMode: id,
                          darkMode: id === 'dark' ? true : id === 'light' ? false : profile.darkMode,
                        })
                      }
                      aria-pressed={active}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors min-h-[38px] ${
                        active
                          ? 'bg-white dark:bg-[#262A34] text-[#18191B] dark:text-white shadow-xs'
                          : 'text-[#6B7280] dark:text-[#9CA3AF]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center justify-between text-sm">
              <span>Rest timer audio chime</span>
              <input
                type="checkbox"
                checked={profile.timerSoundEnabled}
                onChange={(e) => updateProfile({ timerSoundEnabled: e.target.checked })}
                className="h-4 w-4 rounded accent-[#2E6F5E]"
              />
            </label>

            <label className="flex items-center justify-between text-sm">
              <span>Rest timer vibration</span>
              <input
                type="checkbox"
                checked={profile.timerVibrationEnabled}
                onChange={(e) => updateProfile({ timerVibrationEnabled: e.target.checked })}
                className="h-4 w-4 rounded accent-[#2E6F5E]"
              />
            </label>

            <div className="pt-2 border-t border-[#E6E3DD] dark:border-[#262A34] flex items-center justify-between gap-2">
              <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">iPhone Home Screen</span>
              <PWAInstallButton variant="full" />
            </div>
          </section>

          {/* AI Photo Meal Scan & On-Device Gemini API Key */}
          <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
                <h3 className="text-base font-semibold">AI Photo Meal Scan</h3>
              </div>
              <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                {geminiApiKey ? 'Key saved on device' : 'Not configured'}
              </span>
            </div>

            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] leading-relaxed">
              Forma runs privately on static hosting, so meal photo recognition uses your own free Gemini API key directly from this browser. Your key is stored only in this device&apos;s IndexedDB and is never included in JSON backups.{' '}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#2E6F5E] dark:text-[#4BA38B] hover:underline"
              >
                Get a key at Google AI Studio
                <ExternalLink className="w-3 h-3" />
              </a>
            </p>

            <form onSubmit={handleSaveGeminiKey} className="space-y-2.5">
              <label htmlFor="gemini-api-key-input" className="block text-xs font-medium">
                Gemini API key
              </label>
              <div className="flex flex-col gap-2.5">
                <div className="relative w-full">
                  <input
                    id="gemini-api-key-input"
                    type={showGeminiKey ? 'text' : 'password'}
                    autoComplete="off"
                    spellCheck={false}
                    value={geminiKeyInput}
                    onChange={(e) => {
                      setGeminiKeyInput(e.target.value);
                      setKeyTestStatus(null);
                    }}
                    placeholder="AIza..."
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] pl-3 pr-11 py-2.5 text-sm font-mono min-h-[44px]"
                  />
                  <button
                    type="button"
                    aria-label={showGeminiKey ? 'Hide Gemini API key' : 'Show Gemini API key'}
                    onClick={() => setShowGeminiKey((prev) => !prev)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-lg text-[#6B7280] hover:text-[#18191B] dark:hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center"
                  >
                    {showGeminiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    className="rounded-xl bg-[#2E6F5E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#24594B] min-h-[44px]"
                  >
                    Save Key
                  </button>
                  <button
                    type="button"
                    disabled={testingKey}
                    onClick={handleTestGeminiKey}
                    className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-2.5 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] disabled:opacity-50 min-h-[44px]"
                  >
                    {testingKey ? 'Testing…' : 'Test key'}
                  </button>
                  {geminiApiKey && (
                    <button
                      type="button"
                      onClick={async () => {
                        setGeminiKeyInput('');
                        await updateGeminiApiKey('');
                        setKeyTestStatus({ ok: true, message: 'Gemini API key cleared from this device.' });
                      }}
                      className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2.5 text-xs font-medium text-[#6B7280] hover:text-red-600 min-h-[44px]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {keyTestStatus && (
                <p
                  role="status"
                  className={`text-xs font-medium ${
                    keyTestStatus.ok
                      ? 'text-[#2E6F5E] dark:text-[#4BA38B]'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {keyTestStatus.message}
                </p>
              )}
            </form>

            <label className="flex items-start justify-between gap-3 pt-2 border-t border-[#E6E3DD] dark:border-[#262A34] text-sm cursor-pointer">
              <div>
                <div className="font-medium text-sm">Keep small thumbnail with scanned meal entries</div>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                  Off by default. Thumbnails stay on this device only and are excluded from JSON backups.
                </p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(profile.saveScanThumbnailWithEntry)}
                onChange={(e) => updateProfile({ saveScanThumbnailWithEntry: e.target.checked })}
                className="h-4 w-4 mt-1 rounded accent-[#2E6F5E] shrink-0"
              />
            </label>
          </section>

          <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold">Local IndexedDB Backup</h3>
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">App version: {__APP_BUILD__} UTC</p>
              {backupStatusMsg && (
                <span role="status" className="text-xs font-medium text-[#2E6F5E] dark:text-[#4BA38B]">
                  {backupStatusMsg}
                </span>
              )}
            </div>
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
          </section>


          {/* Protected Danger Zone — Separate from Backup actions with explicit confirmation */}
          <section className="rounded-3xl border-2 border-red-200 dark:border-red-900/60 bg-red-50/40 dark:bg-red-950/20 p-5 sm:p-6 space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-red-700 dark:text-red-400">
                  Danger Zone · Reset Application Data
                </h3>
                <p className="text-xs text-[#525866] dark:text-[#A1A7B3] mt-1 leading-relaxed">
                  Permanently clears all saved logs, custom workouts, weigh-ins, food entries, water records, and progress photos on this device to start fresh from Day 1. Export a JSON backup first if you want a copy.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConfirmFresh(true)}
              className="w-full min-h-[52px] rounded-2xl bg-red-600 hover:bg-red-700 active:scale-[0.99] text-white text-sm font-bold inline-flex items-center justify-center gap-2 px-5 py-3 shadow-sm transition-all"
            >
              <Trash2 className="w-4 h-4" />
              Erase All Info &amp; Reset App Data
            </button>
          </section>
        </div>
      </div>

      {/* Explicit Confirmation Dialog before erasing all device info */}
      {confirmFresh &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-[#0B0D10]/90 flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setConfirmFresh(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Confirm erase all information"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-white dark:bg-[#171A21] border-2 border-red-500/50 p-6 space-y-4 shadow-2xl my-auto"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-red-100 dark:bg-red-950/60 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-red-700 dark:text-red-400">
                      All Saved Information Will Be Erased
                    </h3>
                    <p className="text-xs text-[#525866] dark:text-[#A1A7B3] mt-1 leading-relaxed">
                      Are you sure you want to permanently delete all local data from this device? This action cannot be undone unless you have a JSON backup.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Cancel reset"
                  onClick={() => setConfirmFresh(false)}
                  className="p-2 rounded-full text-[#6B7280] hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ul className="rounded-2xl bg-red-50/70 dark:bg-red-950/30 border border-red-200/80 dark:border-red-900/50 p-3.5 text-xs text-red-900 dark:text-red-200 list-disc list-inside space-y-1">
                <li>All meal logs, saved meals &amp; food photos</li>
                <li>All water intake &amp; step/activity logs</li>
                <li>All daily weigh-ins, body measurements &amp; progress photos</li>
                <li>All workout sessions, PR history &amp; custom workouts</li>
              </ul>

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmFresh(false)}
                  className="flex-1 min-h-[48px] rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-2.5 text-sm font-semibold hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115]"
                >
                  Cancel &amp; Keep Data
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetToFreshDayOne();
                    setConfirmFresh(false);
                    setBackupStatusMsg(
                      `All info erased. Workspace reset to Day 1 starting at ${profile.startWeightKg} kg.`,
                    );
                  }}
                  className="flex-1 min-h-[48px] rounded-2xl bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 text-sm font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  Yes, Erase Everything
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
