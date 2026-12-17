import { analyzeMealPhotoWithGemini } from '../utils/geminiVision';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Barcode,
  Bookmark,
  CalendarDays,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  ExternalLink,
  Heart,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { MealScanModal } from '../components/MealScanModal';
import { NutritionCalendarBoard } from '../components/NutritionCalendarBoard';
import { useApp } from '../context/AppContext';
import { searchFoods, getAllSearchableFoods, FOOD_DATA_ATTRIBUTION } from '../utils/foodSearch';
import { WaterView } from './WaterView';
import type { FoodLogEntry, MealBreakdown, MealType } from '../types/fitness';
import {
  addDaysISO,
  barWidthPct,
  buildNutritionHistory,
  formatDateISO,
  round1,
  summarizeDailyNutrition,
} from '../utils/calculations';
import { compressImageFile } from '../utils/imageCompression';
import {
  buildEmptyManualMealBreakdown,
  getDefaultMealTypeForHour,
  type MealTotals,
} from '../utils/mealScan';
import {
  lookupOpenFoodFactsBarcode,
  searchOpenFoodFacts,
  type OpenFoodFactsProduct,
} from '../utils/openFoodFacts';

const MEAL_TYPES: MealType[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

type NutritionTab = 'log' | 'calendar' | 'add' | 'water' | 'favourites' | 'history';
type FoodCategoryFilter = 'All' | 'Drinks' | 'Fruit' | 'Vegetables' | 'Meat & Poultry' | 'Dairy' | 'Grains & Pasta' | 'Snacks';
const CATEGORY_FILTERS: FoodCategoryFilter[] = ['All', 'Drinks', 'Fruit', 'Vegetables', 'Meat & Poultry', 'Dairy', 'Grains & Pasta', 'Snacks'];
type AddMode = 'whole' | 'off' | 'manual';

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function formatLongDate(iso: string): string {
  return parseIso(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** "Today", "Yesterday" or a readable date, so it is always clear which day is on screen. */
function describeDate(iso: string, todayIso: string): string {
  if (iso === todayIso) return 'Today';
  if (iso === addDaysISO(todayIso, -1)) return 'Yesterday';
  if (iso === addDaysISO(todayIso, 1)) return 'Tomorrow';
  return formatLongDate(iso);
}

function remainingLabel(remaining: number): string {
  return remaining >= 0 ? `${remaining} g left` : `${Math.abs(round1(remaining))} g over`;
}

const OVER_TEXT = 'text-red-600 dark:text-red-400';
const OVER_BAR = 'bg-red-500 dark:bg-red-400';

export const NutritionView: React.FC<{ initialTab?: NutritionTab }> = ({ initialTab = 'log' }) => {
  const {
    data,
    selectedDate,
    setSelectedDate,
    addFoodEntry,
    updateFoodEntry,
    deleteFoodEntry,
    duplicateFoodEntry,
    saveMealTemplate,
    toggleFavouriteMeal,
    deleteSavedMeal,
    setActiveSection,
    updateProfile,
    geminiApiKey,
  } = useApp();

  const { profile, foodLogs, savedMeals } = data;

  const [tab, setTab] = useState<NutritionTab>(initialTab);
  const [expandedHistoryDate, setExpandedHistoryDate] = useState<string | null>(null);
  const [historyVisibleDays, setHistoryVisibleDays] = useState(30);
  const [categoryFilter, setCategoryFilter] = useState<FoodCategoryFilter>('All');
  const [addMode, setAddMode] = useState<AddMode>('whole');
  const [targetMealType, setTargetMealType] = useState<MealType>('Lunch');

  // Whole Food search
  const [wholeQuery, setWholeQuery] = useState('');

  // Open Food Facts search & barcode
  const [offQuery, setOffQuery] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [offResults, setOffResults] = useState<OpenFoodFactsProduct[]>([]);
  const [offLoading, setOffLoading] = useState(false);
  const [offError, setOffError] = useState<string | null>(null);

  // Shared editable review draft before saving (ensures all values are reviewable/editable!)
  const [draftName, setDraftName] = useState('');
  const [draftBrand, setDraftBrand] = useState('');
  const [draftGrams, setDraftGrams] = useState('100');
  const [draftCalPer100, setDraftCalPer100] = useState<number | null>(null);
  const [draftProPer100, setDraftProPer100] = useState<number | null>(null);
  const [draftCarbPer100, setDraftCarbPer100] = useState<number | null>(null);
  const [draftFatPer100, setDraftFatPer100] = useState<number | null>(null);
  const [draftFibrePer100, setDraftFibrePer100] = useState<number | null>(null);
  const [draftCalories, setDraftCalories] = useState('');
  const [draftProtein, setDraftProtein] = useState('');
  const [draftCarbs, setDraftCarbs] = useState('');
  const [draftFat, setDraftFat] = useState('');
  const [draftFibre, setDraftFibre] = useState('');
  // Extra nutrients: sugar, saturated fat and salt (per 100 g when known, plus the amounts for this portion)
  type More100 = { sugar?: number; satFat?: number; salt?: number };
  const [draftMore100, setDraftMore100] = useState<More100 | null>(null);
  const [draftSugar, setDraftSugar] = useState('');
  const [draftSatFat, setDraftSatFat] = useState('');
  const [draftSalt, setDraftSalt] = useState('');
  const [draftSource, setDraftSource] = useState<FoodLogEntry['source']>('manual');
  const [draftEstimated, setDraftEstimated] = useState(true);
  const [draftPhoto, setDraftPhoto] = useState<string | undefined>(undefined);
  const [draftPhotoInfo, setDraftPhotoInfo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Editing existing entry
  const [editingEntry, setEditingEntry] = useState<FoodLogEntry | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  // AI Photo Meal Scan state
  const scanFileInputRef = useRef<HTMLInputElement | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    true,
  );
  const [showMissingKeyModal, setShowMissingKeyModal] = useState(false);
  const [showPrivacyNoticeModal, setShowPrivacyNoticeModal] = useState(false);
  const [scanPhase, setScanPhase] = useState<'idle' | 'analysing' | 'error'>('idle');
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | undefined>(undefined);
  const [scanThumbnailUrl, setScanThumbnailUrl] = useState<string | undefined>(undefined);
  const [scanErrorDetail, setScanErrorDetail] = useState<string | null>(null);
  const [scanModalState, setScanModalState] = useState<{
    breakdown: MealBreakdown;
    mealType: MealType;
    previewPhotoUrl?: string;
    editingEntryId?: string;
  } | null>(null);

  // Unified search: online packaged-food results load beside the built-in database
  const [onlineHits, setOnlineHits] = useState<OpenFoodFactsProduct[]>([]);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineFailed, setOnlineFailed] = useState(false);
  useEffect(() => {
    const q = wholeQuery.trim();
    setOnlineFailed(false);
    if (q.length < 3 || addMode !== 'whole') {
      setOnlineHits([]);
      setOnlineLoading(false);
      return;
    }
    let cancelled = false;
    setOnlineLoading(true);
    const t = setTimeout(async () => {
      try {
        const items = await searchOpenFoodFacts(q);
        if (!cancelled) setOnlineHits(items.slice(0, 15));
      } catch {
        if (!cancelled) {
          setOnlineHits([]);
          setOnlineFailed(true);
        }
      } finally {
        if (!cancelled) setOnlineLoading(false);
      }
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [wholeQuery, addMode]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const dayFoods = useMemo(
    () => foodLogs.filter((f) => f.date === selectedDate),
    [foodLogs, selectedDate],
  );
  const summary = useMemo(
    () => summarizeDailyNutrition(dayFoods, profile),
    [dayFoods, profile],
  );
  // General health guidance: saturated fat under 10% of calories (9 kcal per g)
  const satFatLimitG = Math.max(1, Math.round((profile.calorieTarget * 0.1) / 9));

  const filteredWholeFoods = useMemo(() => {
    const q = wholeQuery.trim();
    let list = q
      ? searchFoods(q, 60)
      : getAllSearchableFoods().filter((f) => f.curated);
    if (categoryFilter !== 'All') {
      list = q
        ? list.filter((f) => f.category === categoryFilter || (categoryFilter === 'Drinks' && f.isDrink))
        : getAllSearchableFoods().filter((f) => f.category === categoryFilter || (categoryFilter === 'Drinks' && f.isDrink)).slice(0, 60);
    }
    return list;
  }, [wholeQuery, categoryFilter]);

  const reviewFormRef = useRef<HTMLFormElement | null>(null);
  const [justPicked, setJustPicked] = useState(false);

  const applyPer100Base = (params: {
    name: string;
    brand?: string;
    grams: number;
    cal100: number;
    pro100: number;
    carb100: number;
    fat100: number;
    fibre100?: number;
    more100?: { sugar?: number; satFat?: number; salt?: number };
    source: FoodLogEntry['source'];
    estimated: boolean;
  }) => {
    setDraftName(params.name);
    setDraftBrand(params.brand ?? '');
    setDraftGrams(String(params.grams));
    setDraftCalPer100(params.cal100);
    setDraftProPer100(params.pro100);
    setDraftCarbPer100(params.carb100);
    setDraftFatPer100(params.fat100);
    const factor = params.grams / 100;
    setDraftCalories(String(Math.round(params.cal100 * factor)));
    setDraftProtein(String(round1(params.pro100 * factor)));
    setDraftCarbs(String(round1(params.carb100 * factor)));
    setDraftFat(String(round1(params.fat100 * factor)));
    setDraftMore100(params.more100 ?? null);
    setDraftSugar(params.more100?.sugar != null ? String(round1(params.more100.sugar * factor)) : '');
    setDraftSatFat(params.more100?.satFat != null ? String(round1(params.more100.satFat * factor)) : '');
    setDraftSalt(params.more100?.salt != null ? String(Math.round(params.more100.salt * factor * 100) / 100) : '');
    setDraftFibrePer100(params.fibre100 ?? null);
    setDraftFibre(params.fibre100 != null ? String(round1(params.fibre100 * factor)) : '');
    setDraftSource(params.source);
    setDraftEstimated(params.estimated);
    setFormError(null);
    // Jump to the amount editor so it is obvious what happened to the picked food
    setJustPicked(true);
    setTimeout(() => {
      reviewFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    setTimeout(() => setJustPicked(false), 2200);
  };

  const handleGramsChange = (nextGramsStr: string) => {
    setDraftGrams(nextGramsStr);
    const g = Number(nextGramsStr);
    if (
      Number.isFinite(g) &&
      g > 0 &&
      draftCalPer100 !== null &&
      draftProPer100 !== null &&
      draftCarbPer100 !== null &&
      draftFatPer100 !== null
    ) {
      const f = g / 100;
      setDraftCalories(String(Math.round(draftCalPer100 * f)));
      setDraftProtein(String(round1(draftProPer100 * f)));
      setDraftCarbs(String(round1(draftCarbPer100 * f)));
      setDraftFat(String(round1(draftFatPer100 * f)));
      if (draftFibrePer100 !== null) setDraftFibre(String(round1(draftFibrePer100 * f)));
    }
    if (Number.isFinite(g) && g > 0 && draftMore100) {
      const f2 = g / 100;
      if (draftMore100.sugar != null) setDraftSugar(String(round1(draftMore100.sugar * f2)));
      if (draftMore100.satFat != null) setDraftSatFat(String(round1(draftMore100.satFat * f2)));
      if (draftMore100.salt != null) setDraftSalt(String(Math.round(draftMore100.salt * f2 * 100) / 100));
    }
  };

  const handleOffSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offQuery.trim()) return;
    setOffLoading(true);
    setOffError(null);
    try {
      const items = await searchOpenFoodFacts(offQuery);
      setOffResults(items);
      if (items.length === 0) {
        setOffError('No packaged items matched that search. Try a simpler name or manual entry.');
      }
    } catch {
      setOffError(
        'Open Food Facts could not be reached right now (you may be offline). Use the offline Whole Foods tab or Manual Entry.',
      );
    } finally {
      setOffLoading(false);
    }
  };

  const handleBarcodeLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;
    setOffLoading(true);
    setOffError(null);
    try {
      const product = await lookupOpenFoodFactsBarcode(barcodeInput);
      if (!product) {
        setOffError('Barcode not found in Open Food Facts. You can enter nutrition manually below.');
      } else {
        setOffResults([product]);
        applyPer100Base({
          name: product.name,
          brand: product.brand,
          grams: 100,
          cal100: product.caloriesPer100g,
          pro100: product.proteinPer100g,
          carb100: product.carbsPer100g,
          fat100: product.fatPer100g,
          fibre100: product.fibrePer100g,
          more100: { sugar: product.sugarPer100g, satFat: product.saturatedFatPer100g, salt: product.saltPer100g },
          source: 'open_food_facts',
          estimated: false,
        });
      }
    } catch (err) {
      setOffError(err instanceof Error ? err.message : 'Barcode lookup failed.');
    } finally {
      setOffLoading(false);
    }
  };

  const handleFoodPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 800, 0.72);
      setDraftPhoto(compressed.dataUrl);
      setDraftPhotoInfo(
        `Compressed locally: ${compressed.originalKb} KB → ${compressed.compressedKb} KB`,
      );
    } catch {
      setFormError('Could not process that image file.');
    } finally {
      inputEl.value = '';
    }
  };

  const triggerMealScanPicker = () => {
    if (!geminiApiKey.trim()) {
      setShowMissingKeyModal(true);
      return;
    }
    if (!profile.aiScanNoticeAccepted) {
      setShowPrivacyNoticeModal(true);
      return;
    }
    scanFileInputRef.current?.click();
  };

  const handleMealScanFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;

    try {
      const compressed = await compressImageFile(file, 1024, 0.8);
      setScanPreviewUrl(compressed.dataUrl);
      setScanErrorDetail(null);
      setScanPhase('analysing');

      let smallThumb: string | undefined;
      if (profile.saveScanThumbnailWithEntry) {
        try {
          const thumbRes = await compressImageFile(file, 320, 0.55);
          smallThumb = thumbRes.dataUrl;
        } catch {
          smallThumb = undefined;
        }
      }
      setScanThumbnailUrl(smallThumb);

      const outcome = await analyzeMealPhotoWithGemini(geminiApiKey, compressed.dataUrl);
      if (!outcome.ok) {
        setScanErrorDetail(outcome.error);
        setScanPhase('error');
        return;
      }

      setScanPhase('idle');
      setScanModalState({
        breakdown: outcome.breakdown,
        mealType: getDefaultMealTypeForHour(),
        previewPhotoUrl: compressed.dataUrl,
      });
    } catch {
      setScanErrorDetail('Could not read or compress that image.');
      setScanPhase('error');
    } finally {
      inputEl.value = '';
    }
  };

  const handleConfirmMealScanLog = (payload: {
    mealType: MealType;
    dishName: string;
    breakdown: MealBreakdown;
    totals: MealTotals;
    editingEntryId?: string;
  }) => {
    if (payload.editingEntryId) {
      updateFoodEntry(payload.editingEntryId, {
        mealType: payload.mealType,
        name: payload.dishName,
        grams: payload.totals.grams,
        calories: payload.totals.calories,
        proteinG: payload.totals.proteinG,
        carbsG: payload.totals.carbsG,
        fatG: payload.totals.fatG,
        fibreG: payload.totals.fibreG,
        sugarG: payload.totals.sugarG,
        saturatedFatG: payload.totals.saturatedFatG,
        saltG: payload.totals.saltG,
        isEstimated: true,
        mealBreakdown: payload.breakdown,
      });
    } else {
      const keepThumb = Boolean(profile.saveScanThumbnailWithEntry && scanThumbnailUrl);
      addFoodEntry({
        date: selectedDate,
        mealType: payload.mealType,
        name: payload.dishName,
        grams: payload.totals.grams,
        calories: payload.totals.calories,
        proteinG: payload.totals.proteinG,
        carbsG: payload.totals.carbsG,
        fatG: payload.totals.fatG,
        fibreG: payload.totals.fibreG,
        sugarG: payload.totals.sugarG,
        saturatedFatG: payload.totals.saturatedFatG,
        saltG: payload.totals.saltG,
        source: 'whole_food_db',
        isEstimated: true,
        photoDataUrl: keepThumb ? scanThumbnailUrl : undefined,
        isScanThumbnail: keepThumb,
        mealBreakdown: payload.breakdown,
      });
    }
    setScanModalState(null);
    setScanPreviewUrl(undefined);
    setScanThumbnailUrl(undefined);
    setTab('log');
  };

  const handleSaveScanAsTemplate = (payload: {
    mealType: MealType;
    dishName: string;
    breakdown: MealBreakdown;
    totals: MealTotals;
  }) => {
    saveMealTemplate({
      name: payload.dishName,
      defaultMealType: payload.mealType,
      grams: payload.totals.grams,
      calories: payload.totals.calories,
      proteinG: payload.totals.proteinG,
      carbsG: payload.totals.carbsG,
      fatG: payload.totals.fatG,
      fibreG: payload.totals.fibreG,
      sugarG: payload.totals.sugarG,
      saturatedFatG: payload.totals.saturatedFatG,
      saltG: payload.totals.saltG,
      isFavourite: true,
      notes: `${payload.breakdown.components.length} ingredients`,
      mealBreakdown: payload.breakdown,
    });
  };

  const handleSaveFoodDraft = (e: React.FormEvent, alsoSaveTemplate = false) => {
    e.preventDefault();
    const cleanName = draftName.trim();
    const grams = Number(draftGrams);
    const calories = Number(draftCalories);
    const proteinG = Number(draftProtein || 0);
    const carbsG = Number(draftCarbs || 0);
    const fatG = Number(draftFat || 0);
    const fibreG = Math.max(0, Number(draftFibre || 0) || 0);
    const sugarG = Math.max(0, Number(draftSugar || 0) || 0);
    const saturatedFatG = Math.max(0, Number(draftSatFat || 0) || 0);
    const saltG = Math.max(0, Number(draftSalt || 0) || 0);

    if (!cleanName) {
      setFormError('Enter a food or meal name before saving.');
      return;
    }
    if (!Number.isFinite(grams) || grams <= 0) {
      setFormError('Enter a valid portion size in grams.');
      return;
    }
    if (!Number.isFinite(calories) || calories < 0) {
      setFormError('Enter a valid calorie number.');
      return;
    }

    addFoodEntry({
      date: selectedDate,
      mealType: targetMealType,
      name: cleanName,
      brand: draftBrand || undefined,
      grams: Math.round(grams),
      calories: Math.round(calories),
      proteinG: round1(proteinG),
      carbsG: round1(carbsG),
      fatG: round1(fatG),
      fibreG: round1(fibreG),
      sugarG: round1(sugarG),
      saturatedFatG: round1(saturatedFatG),
      saltG: Math.round(saltG * 100) / 100,
      source: draftSource,
      isEstimated: draftEstimated,
      photoDataUrl: draftPhoto,
    });

    if (alsoSaveTemplate) {
      saveMealTemplate({
        name: cleanName,
        defaultMealType: targetMealType,
        grams: Math.round(grams),
        calories: Math.round(calories),
        proteinG: round1(proteinG),
        carbsG: round1(carbsG),
        fatG: round1(fatG),
        fibreG: round1(fibreG),
        sugarG: round1(sugarG),
        saturatedFatG: round1(saturatedFatG),
        saltG: Math.round(saltG * 100) / 100,
        isFavourite: true,
      });
    }

    // Reset draft and return to Daily Log
    setDraftName('');
    setDraftBrand('');
    setDraftGrams('100');
    setDraftCalPer100(null);
    setDraftProPer100(null);
    setDraftCarbPer100(null);
    setDraftFatPer100(null);
    setDraftFibrePer100(null);
    setDraftFibre('');
    setDraftMore100(null);
    setDraftSugar('');
    setDraftSatFat('');
    setDraftSalt('');
    setDraftCalories('');
    setDraftProtein('');
    setDraftCarbs('');
    setDraftFat('');
    setDraftSource('manual');
    setDraftEstimated(true);
    setDraftPhoto(undefined);
    setDraftPhotoInfo(null);
    setFormError(null);
    setTab('log');
  };

  const historyDays = useMemo(() => buildNutritionHistory(foodLogs, profile), [foodLogs, profile]);

  const todayIso = formatDateISO();
  const isToday = selectedDate === todayIso;
  const selectedDateLabel = useMemo(
    () => describeDate(selectedDate, todayIso),
    [selectedDate, todayIso],
  );

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex max-w-full overflow-x-auto rounded-xl bg-[#EFECE6] dark:bg-[#171A21] p-1 border border-[#E6E3DD] dark:border-[#262A34]">
          {(
            [
              ['log', 'Daily Log'],
              ['calendar', 'Calendar'],
              ['add', 'Add Food'],
              ['water', 'Hydration'],
              ['favourites', 'Saved & Favourites'],
              ['history', 'History'],
            ] as [NutritionTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] ${
                tab === id
                  ? 'bg-white dark:bg-[#262A34] text-[#18191B] dark:text-white shadow-xs'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#18191B] dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={scanFileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleMealScanFileChange}
            aria-label="Scan meal photo input"
            className="sr-only"
          />
          <button
            type="button"
            onClick={triggerMealScanPicker}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2E6F5E]/40 dark:border-[#4BA38B]/40 bg-white dark:bg-[#171A21] px-3.5 py-2.5 text-xs font-semibold text-[#2E6F5E] dark:text-[#4BA38B] hover:bg-[#2E6F5E]/5 disabled:opacity-55 disabled:cursor-not-allowed transition-colors min-h-[42px]"
          >
            <Camera className="w-4 h-4" />
            Scan meal with camera
          </button>

          <button
            type="button"
            onClick={() => setTab('add')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2E6F5E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#24594B] transition-colors min-h-[42px]"
          >
            <Plus className="w-4 h-4" />
            Log Food
          </button>
        </div>
      </div>

      {/* The Calendar tab has its own day and week boards, so skip the day bar there. */}
      {tab !== 'calendar' && (
        <>
      {/* Day navigator: always shows which day is on screen and makes past days one tap away */}
      <section
        aria-label="Choose day"
        className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous day"
            onClick={() => setSelectedDate(addDaysISO(selectedDate, -1))}
            className="rounded-lg border border-[#E6E3DD] dark:border-[#262A34] min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="px-2 text-center min-w-[9.5rem]" aria-live="polite">
            <div className="text-sm font-semibold">{selectedDateLabel}</div>
            {selectedDateLabel !== formatLongDate(selectedDate) && (
              <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                {formatLongDate(selectedDate)}
              </div>
            )}
          </div>
          <button
            type="button"
            aria-label="Next day"
            disabled={selectedDate >= todayIso}
            onClick={() => setSelectedDate(addDaysISO(selectedDate, 1))}
            className="rounded-lg border border-[#E6E3DD] dark:border-[#262A34] min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="nutrition-day-picker" className="sr-only">
            Jump to date
          </label>
          <div className="relative">
            <CalendarDays className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
            <input
              id="nutrition-day-picker"
              type="date"
              value={selectedDate}
              max={todayIso}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="rounded-lg border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] pl-8 pr-2 py-2 text-xs font-mono tabular-nums min-h-[40px]"
            />
          </div>
          {!isToday && (
            <button
              type="button"
              onClick={() => setSelectedDate(todayIso)}
              className="rounded-lg bg-[#2E6F5E]/10 dark:bg-[#4BA38B]/15 text-[#2E6F5E] dark:text-[#4BA38B] px-3 py-2 text-xs font-semibold min-h-[40px] hover:bg-[#2E6F5E]/20"
            >
              Back to today
            </button>
          )}
        </div>
      </section>

        </>
      )}

      {/* Daily Summary Strip (log + history) */}
      {(tab === 'log' || tab === 'history') && (
      <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          <span>
            Target ({profile.calorieTarget} kcal · Fibre {profile.fibreTargetG} g) is an evidence-based estimate. Sugar (50 g), saturated fat (under 10% of calories) and salt (5 g) show general health limits, not targets. Activity &amp; step calories are already included in your TDEE and are not added back onto food targets.
          </span>
          <button
            type="button"
            onClick={() => setActiveSection('settings')}
            className="font-semibold text-[#2E6F5E] dark:text-[#4BA38B] hover:underline"
          >
            Edit Calorie &amp; Macro Targets
          </button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Calories',
              consumed: `${summary.consumed.calories} kcal`,
              remaining:
                summary.remaining.calories >= 0
                  ? `${summary.remaining.calories} left`
                  : `${Math.abs(summary.remaining.calories)} kcal over`,
              pct: summary.percentCalories,
              bar: 'bg-[#2E6F5E] dark:bg-[#4BA38B]',
            },
            {
              title: 'Protein',
              consumed: `${summary.consumed.proteinG} g`,
              remaining: remainingLabel(summary.remaining.proteinG),
              pct: summary.percentProtein,
              bar: 'bg-[#2E6F5E] dark:bg-[#4BA38B]',
            },
            {
              title: 'Carbohydrates',
              consumed: `${summary.consumed.carbsG} g`,
              remaining: remainingLabel(summary.remaining.carbsG),
              pct: summary.percentCarbs,
              bar: 'bg-[#C98A55]',
            },
            {
              title: 'Fat',
              consumed: `${summary.consumed.fatG} g`,
              remaining: remainingLabel(summary.remaining.fatG),
              pct: summary.percentFat,
              bar: 'bg-[#7A6B8E]',
            },
            {
              title: 'Fibre',
              consumed: `${summary.fibreG} g`,
              remaining:
                summary.fibreG >= summary.fibreTargetG
                  ? 'target reached'
                  : `${round1(summary.fibreTargetG - summary.fibreG)} g to go`,
              pct: summary.fibreTargetG > 0 ? Math.round((summary.fibreG / summary.fibreTargetG) * 100) : 0,
              bar: 'bg-[#8AA14B]',
              overIsBad: false,
            },
            {
              title: 'Sugar',
              consumed: `${summary.sugarG} g`,
              remaining: summary.sugarG <= 50 ? `${round1(50 - summary.sugarG)} g under 50` : `${round1(summary.sugarG - 50)} g over 50`,
              pct: Math.round((summary.sugarG / 50) * 100),
              bar: summary.sugarG > 50 ? 'bg-[#C0564B]' : 'bg-[#D9A441]',
            },
            {
              title: 'Saturated fat',
              consumed: `${summary.saturatedFatG} g`,
              remaining: summary.saturatedFatG <= satFatLimitG ? `${round1(satFatLimitG - summary.saturatedFatG)} g under ${satFatLimitG}` : `${round1(summary.saturatedFatG - satFatLimitG)} g over ${satFatLimitG}`,
              pct: satFatLimitG > 0 ? Math.round((summary.saturatedFatG / satFatLimitG) * 100) : 0,
              bar: summary.saturatedFatG > satFatLimitG ? 'bg-[#C0564B]' : 'bg-[#B5736B]',
            },
            {
              title: 'Salt',
              consumed: `${summary.saltG} g`,
              remaining: summary.saltG <= 5 ? `${round1(5 - summary.saltG)} g under 5` : `${round1(summary.saltG - 5)} g over 5`,
              pct: Math.round((summary.saltG / 5) * 100),
              bar: summary.saltG > 5 ? 'bg-[#C0564B]' : 'bg-[#6C8FA8]',
            },
          ].map((stat) => {
            const isOver = stat.pct > 100 && stat.overIsBad !== false;
            return (
              <div key={stat.title} className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                    {stat.title}
                  </span>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      isOver ? `${OVER_TEXT} font-semibold` : 'text-[#6B7280] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {stat.remaining}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-lg font-bold font-mono tabular-nums">{stat.consumed}</span>
                  <span
                    className={`text-sm font-bold font-mono tabular-nums ${
                      isOver ? OVER_TEXT : 'text-[#525866] dark:text-[#A1A7B3]'
                    }`}
                  >
                    {stat.pct}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`${stat.title}: ${stat.pct}% of daily target${isOver ? ' (over)' : ''}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={barWidthPct(stat.pct)}
                  className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#262A34] overflow-hidden"
                >
                  <div
                    className={`h-full rounded-full ${isOver && stat.overIsBad === undefined ? OVER_BAR : stat.bar}`}
                    style={{ width: `${barWidthPct(stat.pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
      )}

      {/* TAB 1: DAILY LOG BY MEAL */}
      {tab === 'log' && (
        <div className="space-y-4">
          {MEAL_TYPES.map((mealType) => {
            const entries = dayFoods.filter((f) => f.mealType === mealType);
            const mealKcal = Math.round(entries.reduce((s, e) => s + e.calories, 0));
            const mealPro = round1(entries.reduce((s, e) => s + e.proteinG, 0));
            const mealCarb = round1(entries.reduce((s, e) => s + e.carbsG, 0));
            const mealFat = round1(entries.reduce((s, e) => s + e.fatG, 0));
            const mealFibre = round1(entries.reduce((s, e) => s + (e.fibreG ?? 0), 0));
            const mealSugar = round1(entries.reduce((s, e) => s + (e.sugarG ?? 0), 0));
            const mealSat = round1(entries.reduce((s, e) => s + (e.saturatedFatG ?? 0), 0));
            const mealSalt = Math.round(entries.reduce((s, e) => s + (e.saltG ?? 0), 0) * 100) / 100;

            return (
              <section
                key={mealType}
                className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] overflow-hidden"
              >
                <div className="px-5 py-3.5 border-b border-[#E6E3DD] dark:border-[#262A34] flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold">{mealType}</h3>
                    <p className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                      {mealKcal} kcal · P {mealPro}g · C {mealCarb}g · F {mealFat}g · Fibre {mealFibre}g
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                      Sugar {mealSugar}g · Sat. fat {mealSat}g · Salt {mealSalt}g
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTargetMealType(mealType);
                      setTab('add');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E6E3DD] dark:border-[#262A34] px-3 py-1.5 text-xs font-medium hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[36px]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>

                {entries.length === 0 ? (
                  <p className="px-5 py-4 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    Nothing logged for {mealType.toLowerCase()} on {selectedDate}.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
                    {entries.map((item) => (
                      <div
                        key={item.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          {item.photoDataUrl && (
                            <img
                              src={item.photoDataUrl}
                              alt={item.name}
                              className="w-12 h-12 rounded-lg object-cover shrink-0 border border-[#E6E3DD] dark:border-[#262A34]"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="text-sm font-medium truncate">
                              {item.name}
                              {item.brand ? ` (${item.brand})` : ''}
                            </div>
                            <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] font-mono tabular-nums mt-0.5">
                              {item.grams} g · {item.calories} kcal · P {item.proteinG}g · C{' '}
                              {item.carbsG}g · F {item.fatG}g
                              {item.fibreG ? ` · Fibre ${item.fibreG}g` : ''}
                              {item.sugarG != null ? ` · Sugar ${item.sugarG}g` : ''}
                              {item.saturatedFatG != null ? ` · Sat ${item.saturatedFatG}g` : ''}
                              {item.saltG != null ? ` · Salt ${item.saltG}g` : ''}
                              {item.isEstimated ? ' · Est.' : ''}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            aria-label={`Save ${item.name} to favourites`}
                            onClick={() =>
                              saveMealTemplate({
                                name: item.name,
                                defaultMealType: item.mealType,
                                grams: item.grams,
                                calories: item.calories,
                                proteinG: item.proteinG,
                                carbsG: item.carbsG,
                                fatG: item.fatG,
                                fibreG: item.fibreG,
                                sugarG: item.sugarG,
                                saturatedFatG: item.saturatedFatG,
                                saltG: item.saltG,
                                isFavourite: true,
                              })
                            }
                            className="p-2 rounded-lg text-[#6B7280] hover:text-[#2E6F5E] hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[38px] min-w-[38px] flex items-center justify-center"
                          >
                            <Bookmark className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Duplicate ${item.name}`}
                            onClick={() => duplicateFoodEntry(item)}
                            className="p-2 rounded-lg text-[#6B7280] hover:text-[#18191B] dark:hover:text-white hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[38px] min-w-[38px] flex items-center justify-center"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Edit ${item.name}`}
                            onClick={() => {
                              if (item.mealBreakdown) {
                                setScanModalState({
                                  breakdown: item.mealBreakdown,
                                  mealType: item.mealType,
                                  previewPhotoUrl: item.photoDataUrl,
                                  editingEntryId: item.id,
                                });
                              } else {
                                setEditError(null);
                                setEditingEntry(item);
                              }
                            }}
                            className="p-2 rounded-lg text-[#6B7280] hover:text-[#18191B] dark:hover:text-white hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[38px] min-w-[38px] flex items-center justify-center"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${item.name}`}
                            onClick={() => deleteFoodEntry(item.id)}
                            className="p-2 rounded-lg text-[#6B7280] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 min-h-[38px] min-w-[38px] flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {tab === 'water' && <WaterView />}

      {/* TAB 2: ADD FOOD (Whole Foods, Open Food Facts, Manual + Photo) */}
      {tab === 'add' && (
        <div className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-4 py-3 text-xs font-mono tabular-nums text-[#525866] dark:text-[#A1A7B3] flex flex-wrap gap-x-4 gap-y-1">
          <span className="font-sans font-semibold text-[#18191B] dark:text-white">Today so far</span>
          <span>{summary.consumed.calories}/{profile.calorieTarget} kcal</span>
          <span>P {summary.consumed.proteinG}/{profile.proteinTargetG}g</span>
          <span>C {summary.consumed.carbsG}/{profile.carbsTargetG}g</span>
          <span>F {summary.consumed.fatG}/{profile.fatTargetG}g</span>
          <span>Fibre {summary.fibreG}/{summary.fibreTargetG}g</span>
          <span>Sugar {summary.sugarG}g</span>
          <span>Sat. fat {summary.saturatedFatG}g</span>
          <span>Salt {summary.saltG}g</span>
        </div>
      )}

      {tab === 'add' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Source Picker */}
          <div className="lg:col-span-7 rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex flex-wrap max-w-full rounded-xl bg-[#EFECE6] dark:bg-[#0F1115] p-1 gap-0.5">
                {(
                  [
                    ['whole', 'Search all foods'],
                    ['off', 'Barcode'],
                    ['manual', 'Manual'],
                  ] as [AddMode, string][]
                ).map(([m, lbl]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setAddMode(m);
                      if (m === 'manual') {
                        setDraftCalPer100(null);
                        setDraftProPer100(null);
                        setDraftCarbPer100(null);
                        setDraftFatPer100(null);
                        setDraftFibrePer100(null);
                        setDraftMore100(null);
                        setDraftSource('manual');
                        setDraftEstimated(true);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      addMode === m
                        ? 'bg-white dark:bg-[#262A34] text-[#18191B] dark:text-white shadow-xs'
                        : 'text-[#6B7280] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

            </div>

            {addMode === 'whole' && (
              <div className="space-y-3">
                <label htmlFor="whole-food-search" className="sr-only">
                  Search whole foods
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" />
                  <input
                    id="whole-food-search"
                    type="text"
                    value={wholeQuery}
                    onChange={(e) => setWholeQuery(e.target.value)}
                    placeholder="Search any food or drink: juice, latte, chicken, rice…"
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] pl-9 pr-3 py-2.5 text-sm"
                  />
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {CATEGORY_FILTERS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCategoryFilter(c)}
                      className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium border min-h-[34px] ${
                        categoryFilter === c
                          ? 'bg-[#2E6F5E] border-[#2E6F5E] text-white'
                          : 'border-[#E6E3DD] dark:border-[#262A34] text-[#525866] dark:text-[#A1A7B3]'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                {filteredWholeFoods.length === 0 && (
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] py-2">
                    Nothing found in the built-in database for “{wholeQuery}”.{onlineLoading ? ' Checking online products…' : ''}
                  </p>
                )}
                <div className="max-h-96 overflow-y-auto divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
                  {filteredWholeFoods.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        applyPer100Base({
                          name: item.name,
                          grams: item.commonServingG,
                          cal100: item.caloriesPer100g,
                          pro100: item.proteinPer100g,
                          carb100: item.carbsPer100g,
                          fat100: item.fatPer100g,
                          fibre100: item.fibrePer100g,
                          more100: { sugar: item.sugarPer100g, satFat: item.saturatedFatPer100g, salt: item.saltPer100g },
                          source: 'whole_food_db',
                          estimated: false,
                        })
                      }
                      className="w-full text-left py-3 px-2 hover:bg-[#FAF9F7] dark:hover:bg-[#1F242E] transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{item.name}</div>
                        <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                          {item.category} · {item.commonServingLabel}
                          {item.fibrePer100g != null ? ` · Fibre ${item.fibrePer100g}g/100g` : ''}
                        </div>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-[#525866] dark:text-[#A1A7B3] whitespace-nowrap">
                        {item.caloriesPer100g} kcal / 100g
                      </span>
                    </button>
                  ))}
                </div>
                {wholeQuery.trim().length >= 3 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280] dark:text-[#9CA3AF]">
                      Packaged products (online){onlineLoading ? ' · searching…' : ''}
                    </div>
                    {onlineFailed && (
                      <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        Online products couldn&apos;t be reached just now. Built-in results above still work.
                      </p>
                    )}
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
                      {onlineHits.map((p, idx) => (
                        <button
                          key={`${p.barcode}-${idx}`}
                          type="button"
                          onClick={() =>
                            applyPer100Base({
                              name: p.name,
                              brand: p.brand,
                              grams: 100,
                              cal100: p.caloriesPer100g,
                              pro100: p.proteinPer100g,
                              carb100: p.carbsPer100g,
                              fat100: p.fatPer100g,
                              fibre100: p.fibrePer100g,
                              more100: { sugar: p.sugarPer100g, satFat: p.saturatedFatPer100g, salt: p.saltPer100g },
                              source: 'open_food_facts',
                              estimated: false,
                            })
                          }
                          className="w-full text-left py-3 px-2 hover:bg-[#FAF9F7] dark:hover:bg-[#1F242E] flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium truncate">{p.name}</div>
                            <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] truncate">
                              {p.brand} · P {p.proteinPer100g}g · C {p.carbsPer100g}g · F {p.fatPer100g}g{p.fibrePer100g != null ? ` · Fibre ${p.fibrePer100g}g` : ''} per 100g
                            </div>
                          </div>
                          <span className="text-xs font-mono tabular-nums whitespace-nowrap">{p.caloriesPer100g} kcal</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <p className="text-[10px] text-[#9CA3AF]">{FOOD_DATA_ATTRIBUTION}</p>
              </div>
            )}

            {addMode === 'off' && (
              <div className="space-y-4">
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Searches the free, community-powered Open Food Facts database. Review and edit the portion before saving.
                </p>

                <form onSubmit={handleOffSearch} className="flex gap-2">
                  <label htmlFor="off-search-input" className="sr-only">
                    Search packaged food name
                  </label>
                  <input
                    id="off-search-input"
                    type="text"
                    value={offQuery}
                    onChange={(e) => setOffQuery(e.target.value)}
                    placeholder="Search packaged food (e.g. Skyr, protein bar, oat milk)…"
                    className="flex-1 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={offLoading}
                    className="rounded-xl bg-[#2E6F5E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#24594B] disabled:opacity-50 min-h-[42px]"
                  >
                    {offLoading ? 'Searching…' : 'Search'}
                  </button>
                </form>

                <form onSubmit={handleBarcodeLookup} className="flex gap-2">
                  <label htmlFor="barcode-input" className="sr-only">
                    Barcode EAN or UPC
                  </label>
                  <div className="relative flex-1">
                    <Barcode className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" />
                    <input
                      id="barcode-input"
                      type="text"
                      inputMode="numeric"
                      value={barcodeInput}
                      onChange={(e) => setBarcodeInput(e.target.value)}
                      placeholder="Enter EAN / UPC barcode (e.g. 3017620422003)"
                      className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] pl-9 pr-3 py-2.5 text-sm font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={offLoading}
                    className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-2.5 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[42px]"
                  >
                    Lookup
                  </button>
                </form>

                {offError && (
                  <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 rounded-xl p-3">
                    {offError}
                  </p>
                )}

                <div className="max-h-72 overflow-y-auto divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
                  {offResults.map((p, idx) => (
                    <button
                      key={`${p.barcode}-${idx}`}
                      type="button"
                      onClick={() =>
                        applyPer100Base({
                          name: p.name,
                          brand: p.brand,
                          grams: 100,
                          cal100: p.caloriesPer100g,
                          pro100: p.proteinPer100g,
                          carb100: p.carbsPer100g,
                          fat100: p.fatPer100g,
                          fibre100: p.fibrePer100g,
                          more100: { sugar: p.sugarPer100g, satFat: p.saturatedFatPer100g, salt: p.saltPer100g },
                          source: 'open_food_facts',
                          estimated: false,
                        })
                      }
                      className="w-full text-left py-3 px-2 hover:bg-[#FAF9F7] dark:hover:bg-[#1F242E] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{p.name}</div>
                        <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                          {p.brand} · P {p.proteinPer100g}g · C {p.carbsPer100g}g · F {p.fatPer100g}g{p.fibrePer100g != null ? ` · Fibre ${p.fibrePer100g}g` : ''} per 100g
                        </div>
                      </div>
                      <span className="text-xs font-mono tabular-nums whitespace-nowrap">
                        {p.caloriesPer100g} kcal
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {addMode === 'manual' && (
              <div className="space-y-3 text-sm text-[#525866] dark:text-[#A1A7B3]">
                <p>
                  Enter any homemade meal or restaurant dish directly on the right. You can attach a compressed meal photo for your visual food diary—photos are not automatically analysed, and all nutrition numbers remain manual and editable.
                </p>
              </div>
            )}
          </div>

          {/* Right Review & Save Form */}
          <form
            ref={reviewFormRef}
            onSubmit={(e) => handleSaveFoodDraft(e, false)}
            className={`lg:col-span-5 scroll-mt-20 rounded-3xl border bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] p-5 space-y-4 transition-colors duration-500 ${
              justPicked ? 'border-[#2E6F5E] ring-2 ring-[#2E6F5E]/30' : 'border-[#E6E3DD] dark:border-[#262A34]'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Review &amp; Save Entry</h3>
              <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {draftSource === 'open_food_facts'
                  ? 'Open Food Facts'
                  : draftSource === 'whole_food_db'
                  ? 'Reference DB'
                  : 'Manual Entry'}
              </span>
            </div>

            <div>
              <label htmlFor="meal-slot-select" className="block text-xs font-medium mb-1">
                Meal
              </label>
              <select
                id="meal-slot-select"
                value={targetMealType}
                onChange={(e) => setTargetMealType(e.target.value as MealType)}
                className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2.5 text-sm"
              >
                {MEAL_TYPES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="food-name-input" className="block text-xs font-medium mb-1">
                Food / Meal Description
              </label>
              <input
                id="food-name-input"
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="e.g. Grilled Salmon & Sweet Potato"
                className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="food-grams-input" className="block text-xs font-medium mb-1">
                  Portion (grams)
                </label>
                <input
                  id="food-grams-input"
                  type="number"
                  min="1"
                  step="1"
                  value={draftGrams}
                  onChange={(e) => handleGramsChange(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2.5 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="food-kcal-input" className="block text-xs font-medium mb-1">
                  Calories (kcal)
                </label>
                <input
                  id="food-kcal-input"
                  type="number"
                  min="0"
                  step="1"
                  value={draftCalories}
                  onChange={(e) => setDraftCalories(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2.5 text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label htmlFor="food-pro-input" className="block text-xs font-medium mb-1">
                  Protein (g)
                </label>
                <input
                  id="food-pro-input"
                  type="number"
                  min="0"
                  step="0.1"
                  value={draftProtein}
                  onChange={(e) => setDraftProtein(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="food-carb-input" className="block text-xs font-medium mb-1">
                  Carbs (g)
                </label>
                <input
                  id="food-carb-input"
                  type="number"
                  min="0"
                  step="0.1"
                  value={draftCarbs}
                  onChange={(e) => setDraftCarbs(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="food-fat-input" className="block text-xs font-medium mb-1">
                  Fat (g)
                </label>
                <input
                  id="food-fat-input"
                  type="number"
                  min="0"
                  step="0.1"
                  value={draftFat}
                  onChange={(e) => setDraftFat(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="food-fibre-input" className="block text-xs font-medium mb-1">
                  Fibre (g)
                </label>
                <input
                  id="food-fibre-input"
                  type="number"
                  min="0"
                  step="0.1"
                  value={draftFibre}
                  onChange={(e) => setDraftFibre(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="food-sugar-input" className="block text-xs font-medium mb-1">Sugar (g)</label>
                <input id="food-sugar-input" type="number" min="0" step="0.1" value={draftSugar}
                  onChange={(e) => setDraftSugar(e.target.value)} placeholder="0"
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono tabular-nums" />
              </div>
              <div>
                <label htmlFor="food-satfat-input" className="block text-xs font-medium mb-1">Sat. fat (g)</label>
                <input id="food-satfat-input" type="number" min="0" step="0.1" value={draftSatFat}
                  onChange={(e) => setDraftSatFat(e.target.value)} placeholder="0"
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono tabular-nums" />
              </div>
              <div>
                <label htmlFor="food-salt-input" className="block text-xs font-medium mb-1">Salt (g)</label>
                <input id="food-salt-input" type="number" min="0" step="0.01" value={draftSalt}
                  onChange={(e) => setDraftSalt(e.target.value)} placeholder="0"
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono tabular-nums" />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#525866] dark:text-[#A1A7B3]">
              <input
                type="checkbox"
                checked={draftEstimated}
                onChange={(e) => setDraftEstimated(e.target.checked)}
                className="rounded border-[#E6E3DD]"
              />
              Mark nutrition as estimated (recommended for homemade/unweighed portions)
            </label>

            {/* Optional Compressed Food Photo */}
            <div className="space-y-2">
              <label
                htmlFor="food-photo-upload"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3.5 py-2 text-xs font-medium cursor-pointer hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E]"
              >
                <Camera className="w-4 h-4" />
                {draftPhoto ? 'Change Meal Photo' : 'Attach Meal Photo (Compressed Locally)'}
              </label>
              <input
                id="food-photo-upload"
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFoodPhotoChange}
                className="sr-only"
              />
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                Stored locally for your visual diary only — photographs are not automatically analysed for calories or macros.
              </p>
              {draftPhotoInfo && (
                <p className="text-[11px] font-mono text-[#2E6F5E] dark:text-[#4BA38B]">
                  {draftPhotoInfo}
                </p>
              )}
              {draftPhoto && (
                <img
                  src={draftPhoto}
                  alt="Meal attachment preview"
                  className="w-24 h-24 rounded-xl object-cover border border-[#E6E3DD] dark:border-[#262A34]"
                />
              )}
            </div>

            {formError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {formError}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#2E6F5E] py-3 text-sm font-semibold text-white hover:bg-[#24594B] transition-colors min-h-[44px]"
              >
                Add to {targetMealType}
              </button>
              <button
                type="button"
                onClick={(e) => handleSaveFoodDraft(e, true)}
                className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-3 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[44px]"
              >
                Add &amp; Save Favourite
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: SAVED & FAVOURITES */}
      {tab === 'favourites' && (
        <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
          {savedMeals.length === 0 ? (
            <p className="p-6 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              No saved meals yet. Bookmark any logged meal to reuse it with one tap.
            </p>
          ) : (
            savedMeals.map((tpl) => (
              <div
                key={tpl.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{tpl.name}</div>
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] font-mono tabular-nums mt-0.5">
                    {tpl.defaultMealType} · {tpl.grams}g · {tpl.calories} kcal · P {tpl.proteinG}g · C{' '}
                    {tpl.carbsG}g · F {tpl.fatG}g{tpl.fibreG ? ` · Fibre ${tpl.fibreG}g` : ''}
                  </div>
                  {tpl.notes && (
                    <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">{tpl.notes}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label={`Toggle favourite ${tpl.name}`}
                    onClick={() => toggleFavouriteMeal(tpl.id)}
                    className={`p-2 rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center ${
                      tpl.isFavourite ? 'text-[#C98A55]' : 'text-[#6B7280]'
                    }`}
                  >
                    <Heart className="w-4 h-4" fill={tpl.isFavourite ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addFoodEntry({
                        date: selectedDate,
                        mealType: tpl.defaultMealType,
                        name: tpl.name,
                        grams: tpl.grams,
                        calories: tpl.calories,
                        proteinG: tpl.proteinG,
                        carbsG: tpl.carbsG,
                        fatG: tpl.fatG,
                        fibreG: tpl.fibreG,
                        sugarG: tpl.sugarG,
                        saturatedFatG: tpl.saturatedFatG,
                        saltG: tpl.saltG,
                        source: 'saved_meal',
                        isEstimated: Boolean(tpl.mealBreakdown?.isAiScan),
                        mealBreakdown: tpl.mealBreakdown,
                      });
                      setTab('log');
                    }}
                    className="rounded-xl bg-[#2E6F5E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#24594B] min-h-[40px]"
                  >
                    Log Today
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete saved meal ${tpl.name}`}
                    onClick={() => deleteSavedMeal(tpl.id)}
                    className="p-2 rounded-lg text-[#6B7280] hover:text-red-600 min-h-[40px] min-w-[40px] flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB: CALENDAR — month view, a board per day and a weekly board */}
      {tab === 'calendar' && <NutritionCalendarBoard onOpenDailyLog={() => setTab('log')} />}

      {/* TAB 4: HISTORY — one row per day (date + macro readings); tap a date to see that day's meals */}
      {tab === 'history' && (
        <section className="rounded-3xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] shadow-[0_2px_12px_-4px_rgba(24,25,27,0.04)] overflow-hidden">
          {historyDays.length === 0 ? (
            <p className="p-6 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              Each day you log food will appear here with its calories and macros.
            </p>
          ) : (
            <>
              <div className="px-4 sm:px-5 py-3 border-b border-[#E6E3DD] dark:border-[#262A34] flex items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                <span>Tap a day to see what you ate. Percentages are against your daily targets.</span>
                <span className="font-mono tabular-nums whitespace-nowrap">{historyDays.length} days</span>
              </div>
              <ul className="divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
                {historyDays.slice(0, historyVisibleDays).map((day) => {
                  const open = expandedHistoryDate === day.date;
                  const panelId = `history-day-${day.date}`;
                  const { summary } = day;
                  const cells = [
                    { key: 'kcal', label: 'kcal', value: `${summary.consumed.calories}`, pct: summary.percentCalories },
                    { key: 'p', label: 'Protein', value: `${Math.round(summary.consumed.proteinG)}g`, pct: summary.percentProtein },
                    { key: 'c', label: 'Carbs', value: `${Math.round(summary.consumed.carbsG)}g`, pct: summary.percentCarbs },
                    { key: 'f', label: 'Fat', value: `${Math.round(summary.consumed.fatG)}g`, pct: summary.percentFat },
                  ];
                  return (
                    <li key={day.date}>
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={panelId}
                        onClick={() => setExpandedHistoryDate(open ? null : day.date)}
                        className="w-full text-left px-4 sm:px-5 py-3.5 flex items-center gap-3 hover:bg-[#FAF9F7] dark:hover:bg-[#1F242E] transition-colors"
                      >
                        <div className="w-24 sm:w-32 shrink-0">
                          <div className="text-sm font-semibold">{describeDate(day.date, todayIso)}</div>
                          <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                            {describeDate(day.date, todayIso) === formatLongDate(day.date)
                              ? `${day.entries.length} item${day.entries.length === 1 ? '' : 's'}`
                              : `${formatLongDate(day.date)} · ${day.entries.length} item${day.entries.length === 1 ? '' : 's'}`}
                          </div>
                        </div>
                        <div className="flex-1 grid grid-cols-4 gap-2 min-w-0">
                          {cells.map((c) => (
                            <div key={c.key} className="min-w-0">
                              <div className="text-[10px] uppercase tracking-wide text-[#6B7280] dark:text-[#9CA3AF] truncate">
                                {c.label}
                              </div>
                              <div className="text-sm font-bold font-mono tabular-nums whitespace-nowrap">{c.value}</div>
                              <div
                                className={`text-[11px] font-mono tabular-nums ${
                                  c.pct > 100
                                    ? `${OVER_TEXT} font-semibold`
                                    : 'text-[#6B7280] dark:text-[#9CA3AF]'
                                }`}
                              >
                                {c.pct}%{c.pct > 100 ? ' over' : ''}
                              </div>
                            </div>
                          ))}
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 text-[#6B7280] transition-transform ${open ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </button>

                      {open && (
                        <div
                          id={panelId}
                          className="px-4 sm:px-5 pb-4 pt-1 space-y-3 bg-[#FAF9F7]/60 dark:bg-[#0F1115]/40"
                        >
                          {MEAL_TYPES.map((mealType) => {
                            const meals = day.entries.filter((e) => e.mealType === mealType);
                            if (meals.length === 0) return null;
                            const mealKcal = Math.round(meals.reduce((sum, e) => sum + e.calories, 0));
                            return (
                              <div key={mealType}>
                                <div className="flex items-baseline justify-between text-xs font-semibold mb-1">
                                  <span>{mealType}</span>
                                  <span className="font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                                    {mealKcal} kcal
                                  </span>
                                </div>
                                <div className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
                                  {meals.map((item) => (
                                    <div key={item.id} className="px-3 py-2.5 flex items-center justify-between gap-3">
                                      <div className="min-w-0">
                                        <div className="text-sm font-medium truncate">{item.name}</div>
                                        <div className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                                          {item.grams}g · {item.calories} kcal · P {item.proteinG} · C {item.carbsG} · F {item.fatG}
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        aria-label={`Log ${item.name} again on ${describeDate(selectedDate, todayIso)}`}
                                        onClick={() => {
                                          duplicateFoodEntry(item, item.mealType, selectedDate);
                                          setTab('log');
                                        }}
                                        className="rounded-lg border border-[#E6E3DD] dark:border-[#262A34] px-3 py-1.5 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[36px] shrink-0"
                                      >
                                        Log again
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDate(day.date);
                              setTab('log');
                            }}
                            className="text-xs font-semibold text-[#2E6F5E] dark:text-[#4BA38B] hover:underline min-h-[36px]"
                          >
                            Open this day in the Daily Log to edit
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              {historyDays.length > historyVisibleDays && (
                <div className="p-3 border-t border-[#E6E3DD] dark:border-[#262A34] text-center">
                  <button
                    type="button"
                    onClick={() => setHistoryVisibleDays((n) => n + 30)}
                    className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-2 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[40px]"
                  >
                    Show older days ({historyDays.length - historyVisibleDays} more)
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Edit Existing Food Modal */}
      {editingEntry && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edit meal entry"
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#171A21] border border-[#E6E3DD] dark:border-[#262A34] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Edit Food Entry</h3>
              <button
                type="button"
                aria-label="Close edit dialog"
                onClick={() => setEditingEntry(null)}
                className="p-2 rounded-lg text-[#6B7280]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label htmlFor="edit-food-meal" className="block text-xs font-medium mb-1">
                  Meal
                </label>
                <select
                  id="edit-food-meal"
                  value={editingEntry.mealType}
                  onChange={(e) =>
                    setEditingEntry({ ...editingEntry, mealType: e.target.value as MealType })
                  }
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm"
                >
                  {MEAL_TYPES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="edit-food-name" className="block text-xs font-medium mb-1">
                  Name
                </label>
                <input
                  id="edit-food-name"
                  type="text"
                  value={editingEntry.name}
                  onChange={(e) => setEditingEntry({ ...editingEntry, name: e.target.value })}
                  className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-food-grams" className="block text-xs font-medium mb-1">
                    Grams
                  </label>
                  <input
                    id="edit-food-grams"
                    type="number"
                    min="1"
                    value={editingEntry.grams}
                    onChange={(e) =>
                      setEditingEntry({ ...editingEntry, grams: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="edit-food-kcal" className="block text-xs font-medium mb-1">
                    Calories
                  </label>
                  <input
                    id="edit-food-kcal"
                    type="number"
                    min="0"
                    value={editingEntry.calories}
                    onChange={(e) =>
                      setEditingEntry({ ...editingEntry, calories: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label htmlFor="edit-food-p" className="block text-xs font-medium mb-1">
                    Protein (g)
                  </label>
                  <input
                    id="edit-food-p"
                    type="number"
                    min="0"
                    step="0.1"
                    value={editingEntry.proteinG}
                    onChange={(e) =>
                      setEditingEntry({ ...editingEntry, proteinG: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="edit-food-c" className="block text-xs font-medium mb-1">
                    Carbs (g)
                  </label>
                  <input
                    id="edit-food-c"
                    type="number"
                    min="0"
                    step="0.1"
                    value={editingEntry.carbsG}
                    onChange={(e) =>
                      setEditingEntry({ ...editingEntry, carbsG: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="edit-food-f" className="block text-xs font-medium mb-1">
                    Fat (g)
                  </label>
                  <input
                    id="edit-food-f"
                    type="number"
                    min="0"
                    step="0.1"
                    value={editingEntry.fatG}
                    onChange={(e) =>
                      setEditingEntry({ ...editingEntry, fatG: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="edit-food-fibre" className="block text-xs font-medium mb-1">
                    Fibre (g)
                  </label>
                  <input
                    id="edit-food-fibre"
                    type="number"
                    min="0"
                    step="0.1"
                    value={editingEntry.fibreG ?? 0}
                    onChange={(e) =>
                      setEditingEntry({ ...editingEntry, fibreG: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="edit-food-sugar" className="block text-xs font-medium mb-1">Sugar (g)</label>
                  <input id="edit-food-sugar" type="number" min="0" step="0.1" value={editingEntry.sugarG ?? 0}
                    onChange={(e) => setEditingEntry({ ...editingEntry, sugarG: Number(e.target.value) || 0 })}
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono" />
                </div>
                <div>
                  <label htmlFor="edit-food-satfat" className="block text-xs font-medium mb-1">Sat. fat (g)</label>
                  <input id="edit-food-satfat" type="number" min="0" step="0.1" value={editingEntry.saturatedFatG ?? 0}
                    onChange={(e) => setEditingEntry({ ...editingEntry, saturatedFatG: Number(e.target.value) || 0 })}
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono" />
                </div>
                <div>
                  <label htmlFor="edit-food-salt" className="block text-xs font-medium mb-1">Salt (g)</label>
                  <input id="edit-food-salt" type="number" min="0" step="0.01" value={editingEntry.saltG ?? 0}
                    onChange={(e) => setEditingEntry({ ...editingEntry, saltG: Number(e.target.value) || 0 })}
                    className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-2.5 py-2 text-sm font-mono" />
                </div>
              </div>
            </div>
            {editError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {editError}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const cleanName = editingEntry.name.trim();
                  if (!cleanName) {
                    setEditError('Enter a food or meal name.');
                    return;
                  }
                  if (!Number.isFinite(editingEntry.grams) || editingEntry.grams <= 0) {
                    setEditError('Portion grams must be greater than 0.');
                    return;
                  }
                  if (!Number.isFinite(editingEntry.calories) || editingEntry.calories < 0) {
                    setEditError('Calories must be 0 or greater.');
                    return;
                  }
                  updateFoodEntry(editingEntry.id, {
                    ...editingEntry,
                    name: cleanName,
                    grams: Math.round(editingEntry.grams),
                    calories: Math.round(editingEntry.calories),
                    proteinG: round1(Math.max(0, editingEntry.proteinG)),
                    carbsG: round1(Math.max(0, editingEntry.carbsG)),
                    fatG: round1(Math.max(0, editingEntry.fatG)),
                    fibreG: round1(Math.max(0, editingEntry.fibreG ?? 0)),
                    sugarG: round1(Math.max(0, editingEntry.sugarG ?? 0)),
                    saturatedFatG: round1(Math.max(0, editingEntry.saturatedFatG ?? 0)),
                    saltG: Math.round(Math.max(0, editingEntry.saltG ?? 0) * 100) / 100,
                  });
                  setEditError(null);
                  setEditingEntry(null);
                }}
                className="flex-1 rounded-xl bg-[#2E6F5E] py-2.5 text-sm font-semibold text-white hover:bg-[#24594B]"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Missing Gemini API Key Explanation Modal */}
      {showMissingKeyModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
            onClick={() => setShowMissingKeyModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Gemini API key required"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-white dark:bg-[#171A21] border border-[#E6E3DD] dark:border-[#262A34] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#2E6F5E] dark:text-[#4BA38B]" />
                  <h3 className="text-base font-semibold">Set up AI Photo Meal Scan</h3>
                </div>
                <button
                  type="button"
                  aria-label="Close API key prompt"
                  onClick={() => setShowMissingKeyModal(false)}
                  className="p-2 rounded-lg text-[#6B7280] hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-[#525866] dark:text-[#A1A7B3] leading-relaxed">
                Forma has no backend server, so meal photo recognition sends photos directly from your browser using your own free Gemini API key stored only on this device.
              </p>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E6F5E] dark:text-[#4BA38B] hover:underline"
              >
                Create a free key at Google AI Studio
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowMissingKeyModal(false);
                    setScanModalState({
                      breakdown: buildEmptyManualMealBreakdown(),
                      mealType: getDefaultMealTypeForHour(),
                    });
                  }}
                  className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-3 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[44px]"
                >
                  Build meal manually
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMissingKeyModal(false);
                    setActiveSection('settings');
                  }}
                  className="flex-1 rounded-2xl bg-[#2E6F5E] hover:bg-[#24594B] text-white px-4 py-3 text-xs font-semibold min-h-[44px]"
                >
                  Open Settings
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* One-Time Privacy Notice Before First Scan */}
      {showPrivacyNoticeModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
            onClick={() => setShowPrivacyNoticeModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Meal photo privacy notice"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-white dark:bg-[#171A21] border border-[#E6E3DD] dark:border-[#262A34] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-semibold">Before your first meal scan</h3>
                <button
                  type="button"
                  aria-label="Cancel scan"
                  onClick={() => setShowPrivacyNoticeModal(false)}
                  className="p-2 rounded-lg text-[#6B7280]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-[#525866] dark:text-[#A1A7B3] leading-relaxed">
                Your photo is sent to Google Gemini to recognise the food. Estimates may be off — always check the amounts.
              </p>
              <div className="flex flex-col-reverse sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => setShowPrivacyNoticeModal(false)}
                  className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-3 text-xs font-semibold min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateProfile({ aiScanNoticeAccepted: true });
                    setShowPrivacyNoticeModal(false);
                    scanFileInputRef.current?.click();
                  }}
                  className="flex-1 rounded-2xl bg-[#2E6F5E] hover:bg-[#24594B] text-white px-4 py-3 text-xs font-semibold min-h-[44px]"
                >
                  Continue to Camera / Photo
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Analysing / Error Overlay */}
      {scanPhase !== 'idle' &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
            <div
              role="dialog"
              aria-modal="true"
              aria-label={scanPhase === 'analysing' ? 'Analysing meal photo' : 'Meal scan error'}
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#171A21] border border-[#E6E3DD] dark:border-[#262A34] p-6 space-y-4 text-center shadow-2xl"
            >
              {scanPreviewUrl && (
                <img
                  src={scanPreviewUrl}
                  alt="Captured meal"
                  className="w-full h-44 rounded-2xl object-cover border border-[#E6E3DD] dark:border-[#262A34]"
                />
              )}

              {scanPhase === 'analysing' ? (
                <div className="space-y-2 py-2">
                  <Loader2 className="w-7 h-7 animate-spin text-[#2E6F5E] dark:text-[#4BA38B] mx-auto" />
                  <p className="text-sm font-semibold">Analysing your meal…</p>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    Identifying ingredients and portions so you can review them.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <p className="text-base font-semibold">Couldn&apos;t recognise this meal</p>
                    {scanErrorDetail && (
                      <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                        {scanErrorDetail}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setScanPhase('idle');
                        scanFileInputRef.current?.click();
                      }}
                      className="w-full rounded-2xl bg-[#2E6F5E] hover:bg-[#24594B] text-white py-3 text-xs font-semibold min-h-[44px]"
                    >
                      Try again
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setScanPhase('idle');
                        setScanModalState({
                          breakdown: buildEmptyManualMealBreakdown(),
                          mealType: getDefaultMealTypeForHour(),
                          previewPhotoUrl: scanPreviewUrl,
                        });
                      }}
                      className="w-full rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] py-3 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[44px]"
                    >
                      Add ingredients manually
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setScanPhase('idle');
                        setScanPreviewUrl(undefined);
                      }}
                      className="w-full py-2 text-xs text-[#6B7280] hover:text-[#18191B] dark:hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}

      {/* Review & Edit Meal Breakdown Screen */}
      {scanModalState && (
        <MealScanModal
          initialBreakdown={scanModalState.breakdown}
          initialMealType={scanModalState.mealType}
          previewPhotoUrl={scanModalState.previewPhotoUrl}
          savedMeals={savedMeals}
          isOnline={isOnline}
          editingEntryId={scanModalState.editingEntryId}
          onClose={() => {
            setScanModalState(null);
            setScanPreviewUrl(undefined);
            setScanThumbnailUrl(undefined);
          }}
          onLogMeal={handleConfirmMealScanLog}
          onSaveTemplate={handleSaveScanAsTemplate}
        />
      )}
    </div>
  );
};
