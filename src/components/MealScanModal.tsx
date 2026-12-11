import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  Minus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { WHOLE_FOOD_LIBRARY } from '../data/wholeFoods';
import type {
  MealBreakdown,
  MealScanComponent,
  MealScanMatchedFood,
  MealType,
  SavedMealTemplate,
} from '../types/fitness';
import { round1 } from '../utils/calculations';
import {
  COOKING_FAT_CHIPS,
  ZERO_CAL_NONE_FAT,
  calculateIngredientNutrition,
  calculateMealTotals,
  detectIngredientUnitShortcut,
  eggsToGrams,
  getGramStepForComponent,
  gramsToEggs,
  offProductToMatchedFood,
  potatoSizeToGrams,
  savedMealToMatchedFood,
  tbspToGrams,
  tspToGrams,
  wholeFoodToMatchedFood,
  type MealTotals,
} from '../utils/mealScan';
import { searchOpenFoodFacts, type OpenFoodFactsProduct } from '../utils/openFoodFacts';

const MEAL_TYPES: MealType[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

interface MealScanModalProps {
  initialBreakdown: MealBreakdown;
  initialMealType: MealType;
  previewPhotoUrl?: string;
  savedMeals: SavedMealTemplate[];
  isOnline: boolean;
  editingEntryId?: string;
  onClose: () => void;
  onLogMeal: (payload: {
    mealType: MealType;
    dishName: string;
    breakdown: MealBreakdown;
    totals: MealTotals;
    editingEntryId?: string;
  }) => void;
  onSaveTemplate: (payload: {
    mealType: MealType;
    dishName: string;
    breakdown: MealBreakdown;
    totals: MealTotals;
  }) => void;
}

type SearchTarget = { kind: 'replace'; componentId: string } | { kind: 'add' } | null;

export const MealScanModal: React.FC<MealScanModalProps> = ({
  initialBreakdown,
  initialMealType,
  previewPhotoUrl,
  savedMeals,
  isOnline,
  editingEntryId,
  onClose,
  onLogMeal,
  onSaveTemplate,
}) => {
  const [dishName, setDishName] = useState(initialBreakdown.dishName);
  const [mealType, setMealType] = useState<MealType>(initialMealType);
  const [components, setComponents] = useState<MealScanComponent[]>(
    initialBreakdown.components.length > 0 ? initialBreakdown.components : [],
  );

  // Unified search drawer state (used for both "Change" and "Add ingredient")
  const [searchTarget, setSearchTarget] = useState<SearchTarget>(
    initialBreakdown.components.length === 0 ? { kind: 'add' } : null,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [offResults, setOffResults] = useState<OpenFoodFactsProduct[]>([]);
  const [offLoading, setOffLoading] = useState(false);
  const [offError, setOffError] = useState<string | null>(null);
  const [templateSavedMsg, setTemplateSavedMsg] = useState(false);

  const totals = useMemo(() => calculateMealTotals(components), [components]);

  const filteredWholeFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return WHOLE_FOOD_LIBRARY.slice(0, 14);
    const tokens = q.replace(/[()/,.-]+/g, ' ').split(/\s+/).filter(Boolean);
    return WHOLE_FOOD_LIBRARY.filter((item) => {
      const hay = `${item.name} ${item.category}`.toLowerCase().replace(/[()/,.-]+/g, ' ');
      return tokens.every((tok) => hay.includes(tok));
    }).slice(0, 16);
  }, [searchQuery]);

  const filteredSavedMeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return savedMeals.slice(0, 6);
    const tokens = q.replace(/[()/,.-]+/g, ' ').split(/\s+/).filter(Boolean);
    return savedMeals
      .filter((m) => {
        const hay = m.name.toLowerCase().replace(/[()/,.-]+/g, ' ');
        return tokens.every((tok) => hay.includes(tok));
      })
      .slice(0, 8);
  }, [savedMeals, searchQuery]);

  const openSearchForReplace = (comp: MealScanComponent) => {
    setSearchTarget({ kind: 'replace', componentId: comp.id });
    setSearchQuery(comp.searchTerm || comp.name);
    setOffResults([]);
    setOffError(null);
  };

  const openSearchForAdd = () => {
    setSearchTarget({ kind: 'add' });
    setSearchQuery('');
    setOffResults([]);
    setOffError(null);
  };

  const handleSearchOff = async () => {
    const q = searchQuery.trim();
    if (!q || !isOnline) return;
    setOffLoading(true);
    setOffError(null);
    try {
      const results = await searchOpenFoodFacts(q);
      setOffResults(results.slice(0, 8));
      if (results.length === 0) {
        setOffError('No packaged matches on Open Food Facts.');
      }
    } catch {
      setOffError('Open Food Facts search failed right now.');
    } finally {
      setOffLoading(false);
    }
  };

  const applySelectedFood = (matched: MealScanMatchedFood, suggestedGrams = 100) => {
    if (!searchTarget) return;
    if (searchTarget.kind === 'replace') {
      setComponents((prev) =>
        prev.map((c) =>
          c.id === searchTarget.componentId
            ? {
                ...c,
                matchedFood: matched,
                autoMatched: false,
                grams: c.grams > 0 ? c.grams : suggestedGrams,
              }
            : c,
        ),
      );
    } else {
      const lower = matched.name.toLowerCase();
      const role = /\b(oil|butter|spray)\b/.test(lower) ? 'cooking_fat' : 'side';
      const newComp: MealScanComponent = {
        id: `comp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: matched.name,
        role,
        grams: suggestedGrams,
        searchTerm: matched.name,
        matchedFood: matched,
        autoMatched: false,
      };
      setComponents((prev) => [...prev, newComp]);
    }
    setSearchTarget(null);
    setSearchQuery('');
    setOffResults([]);
    setOffError(null);
  };

  const updateComponentGrams = (id: string, nextGrams: number) => {
    const safe = Number.isFinite(nextGrams) ? Math.max(0, Math.min(3000, round1(nextGrams))) : 0;
    setComponents((prev) => prev.map((c) => (c.id === id ? { ...c, grams: safe } : c)));
  };

  const removeComponent = (id: string) => {
    setComponents((prev) => prev.filter((c) => c.id !== id));
  };

  const handleCookingFatChip = (
    compId: string,
    chip: (typeof COOKING_FAT_CHIPS)[number],
  ) => {
    if (chip.wholeFoodId === null) {
      setComponents((prev) =>
        prev.map((c) =>
          c.id === compId
            ? { ...c, matchedFood: ZERO_CAL_NONE_FAT, grams: 0, autoMatched: false }
            : c,
        ),
      );
      return;
    }
    const wf = WHOLE_FOOD_LIBRARY.find((item) => item.id === chip.wholeFoodId);
    if (!wf) return;
    const matched = wholeFoodToMatchedFood(wf);
    setComponents((prev) =>
      prev.map((c) =>
        c.id === compId
          ? {
              ...c,
              matchedFood: matched,
              grams: c.grams > 0 ? c.grams : chip.defaultGrams,
              autoMatched: false,
            }
          : c,
      ),
    );
  };

  const currentBreakdown: MealBreakdown = {
    dishName: dishName.trim() || 'Scanned meal',
    confidence: initialBreakdown.confidence,
    questions: initialBreakdown.questions,
    components,
    isAiScan: initialBreakdown.isAiScan,
  };

  const canSubmit = dishName.trim().length > 0 && totals.matchedCount > 0;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-[#0B0D10]/75 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Review and edit meal breakdown"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-[92dvh] sm:h-auto sm:max-h-[90dvh] rounded-t-3xl sm:rounded-3xl bg-[#FAF9F7] dark:bg-[#0F1115] border border-[#E6E3DD] dark:border-[#262A34] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Header */}
        <header className="px-4 sm:px-6 py-4 bg-white dark:bg-[#171A21] border-b border-[#E6E3DD] dark:border-[#262A34] shrink-0 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {previewPhotoUrl && (
                <img
                  src={previewPhotoUrl}
                  alt="Scanned meal thumbnail"
                  className="w-12 h-12 rounded-xl object-cover border border-[#E6E3DD] dark:border-[#262A34] shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2E6F5E] dark:text-[#4BA38B] inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    {initialBreakdown.isAiScan ? 'Suggested meal' : 'Meal breakdown'}
                  </span>
                  {initialBreakdown.isAiScan && (
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        initialBreakdown.confidence === 'high'
                          ? 'border-[#2E6F5E]/30 bg-[#2E6F5E]/10 text-[#2E6F5E] dark:text-[#4BA38B]'
                          : initialBreakdown.confidence === 'medium'
                          ? 'border-[#C98A55]/40 bg-[#C98A55]/10 text-[#9B6334] dark:text-[#E0A97B]'
                          : 'border-red-400/40 bg-red-500/10 text-red-600 dark:text-red-400'
                      }`}
                    >
                      {initialBreakdown.confidence} confidence
                    </span>
                  )}
                </div>
                <input
                  id="meal-scan-dish-name"
                  type="text"
                  aria-label="Meal name"
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  placeholder="Enter dish name"
                  className="mt-1 w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-1.5 text-sm font-semibold min-h-[38px]"
                />
              </div>
            </div>

            <button
              type="button"
              aria-label="Close meal review"
              onClick={onClose}
              className="p-2.5 rounded-xl text-[#6B7280] hover:bg-[#EFECE6] dark:hover:bg-[#262A34] min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {initialBreakdown.questions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {initialBreakdown.questions.map((q, idx) => (
                <span
                  key={`${q}-${idx}`}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-[#EFECE6] dark:bg-[#222631] text-[#525866] dark:text-[#A1A7B3]"
                >
                  {q}
                </span>
              ))}
            </div>
          )}
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3">
          {components.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-5 text-center space-y-2">
              <p className="text-sm font-medium">No ingredients yet</p>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                Use &ldquo;Add ingredient&rdquo; below to build this meal from Whole Foods, Saved Meals, or Open Food Facts.
              </p>
            </div>
          )}

          {components.map((comp) => {
            const nut = calculateIngredientNutrition(comp.matchedFood, comp.grams);
            const shortcut = detectIngredientUnitShortcut(comp);
            const step = getGramStepForComponent(comp);
            const isCookingFat = comp.role === 'cooking_fat';
            const isSearchingThis =
              searchTarget?.kind === 'replace' && searchTarget.componentId === comp.id;

            return (
              <div
                key={comp.id}
                className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] p-4 space-y-3"
              >
                {/* Ingredient Title + Change/Remove */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[#6B7280] dark:text-[#9CA3AF]">
                        {comp.name}
                      </span>
                      {comp.matchedFood && comp.autoMatched && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#EFECE6] dark:bg-[#262A34] text-[#525866] dark:text-[#A1A7B3]">
                          auto-matched – check
                        </span>
                      )}
                      {!comp.matchedFood && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                          <AlertCircle className="w-3 h-3" />
                          Choose food
                        </span>
                      )}
                    </div>

                    <div className="text-sm font-semibold mt-0.5">
                      {comp.matchedFood ? comp.matchedFood.name : 'No food matched yet — tap Change'}
                    </div>

                    {comp.notes && (
                      <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                        {comp.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openSearchForReplace(comp)}
                      className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] min-h-[40px]"
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${comp.name}`}
                      onClick={() => removeComponent(comp.id)}
                      className="p-2 rounded-xl text-[#6B7280] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 min-h-[40px] min-w-[40px] flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Cooking Fat Quick-Pick Chips */}
                {isCookingFat && (
                  <div className="flex flex-wrap gap-1.5">
                    {COOKING_FAT_CHIPS.map((chip) => {
                      const isActive =
                        chip.wholeFoodId === null
                          ? comp.matchedFood?.id === ZERO_CAL_NONE_FAT.id || comp.grams === 0
                          : comp.matchedFood?.id === chip.wholeFoodId && comp.grams > 0;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => handleCookingFatChip(comp.id, chip)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-medium min-h-[36px] border transition-colors ${
                            isActive
                              ? 'border-[#2E6F5E] bg-[#2E6F5E]/10 text-[#2E6F5E] dark:border-[#4BA38B] dark:text-[#4BA38B]'
                              : 'border-[#E6E3DD] dark:border-[#262A34] hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115]'
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Amount Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Decrease grams for ${comp.name}`}
                      onClick={() => updateComponentGrams(comp.id, comp.grams - step)}
                      className="w-11 h-11 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] flex items-center justify-center hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115]"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <div className="relative">
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step={step === 1 ? '0.5' : '1'}
                        aria-label={`Grams for ${comp.name}`}
                        value={comp.grams}
                        onChange={(e) => updateComponentGrams(comp.id, Number(e.target.value))}
                        className="w-24 h-11 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] pl-3 pr-7 text-sm font-mono tabular-nums text-right"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#6B7280] pointer-events-none">
                        g
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label={`Increase grams for ${comp.name}`}
                      onClick={() => updateComponentGrams(comp.id, comp.grams + step)}
                      className="w-11 h-11 rounded-xl border border-[#E6E3DD] dark:border-[#262A34] flex items-center justify-center hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115]"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Live Ingredient Macros */}
                  <div className="text-xs font-mono tabular-nums text-[#525866] dark:text-[#A1A7B3]">
                    {comp.matchedFood ? (
                      <>
                        <span className="font-bold text-[#18191B] dark:text-white">
                          {nut.calories} kcal
                        </span>{' '}
                        · P {nut.proteinG}g · C {nut.carbsG}g · F {nut.fatG}g
                      </>
                    ) : (
                      <span>Excluded until matched</span>
                    )}
                  </div>
                </div>

                {/* Contextual Unit Shortcuts */}
                {shortcut === 'eggs' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mr-1">
                      ≈ {gramsToEggs(comp.grams)} eggs:
                    </span>
                    {[1, 2, 3, 4].map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => updateComponentGrams(comp.id, eggsToGrams(count))}
                        className="rounded-lg border border-[#E6E3DD] dark:border-[#262A34] px-2.5 py-1.5 text-xs font-medium hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115] min-h-[34px]"
                      >
                        {count} {count === 1 ? 'egg' : 'eggs'}
                      </button>
                    ))}
                  </div>
                )}

                {shortcut === 'fat_spoons' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mr-1">
                      Measure:
                    </span>
                    {[
                      { label: '½ tsp', grams: round1(tspToGrams(0.5)) },
                      { label: '1 tsp', grams: tspToGrams(1) },
                      { label: '2 tsp', grams: tspToGrams(2) },
                      { label: '1 tbsp', grams: tbspToGrams(1) },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => updateComponentGrams(comp.id, preset.grams)}
                        className="rounded-lg border border-[#E6E3DD] dark:border-[#262A34] px-2.5 py-1.5 text-xs font-medium hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115] min-h-[34px]"
                      >
                        {preset.label} ({preset.grams}g)
                      </button>
                    ))}
                  </div>
                )}

                {shortcut === 'potato' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mr-1">
                      Size:
                    </span>
                    {(
                      [
                        ['small', 'Small'],
                        ['medium', 'Medium'],
                        ['large', 'Large'],
                      ] as const
                    ).map(([sz, label]) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => updateComponentGrams(comp.id, potatoSizeToGrams(sz))}
                        className="rounded-lg border border-[#E6E3DD] dark:border-[#262A34] px-2.5 py-1.5 text-xs font-medium hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115] min-h-[34px]"
                      >
                        {label} ({potatoSizeToGrams(sz)}g)
                      </button>
                    ))}
                  </div>
                )}

                {/* Inline Search Bar when changing this component */}
                {isSearchingThis && (
                  <IngredientSearchPanel
                    title={`Replace "${comp.name}"`}
                    searchQuery={searchQuery}
                    onSearchQueryChange={setSearchQuery}
                    filteredWholeFoods={filteredWholeFoods}
                    filteredSavedMeals={filteredSavedMeals}
                    offResults={offResults}
                    offLoading={offLoading}
                    offError={offError}
                    isOnline={isOnline}
                    onTriggerOff={handleSearchOff}
                    onPickFood={(matched, g) => applySelectedFood(matched, g)}
                    onCancel={() => setSearchTarget(null)}
                  />
                )}
              </div>
            );
          })}

          {/* Add Ingredient Drawer / Trigger */}
          {searchTarget?.kind === 'add' ? (
            <div className="rounded-2xl border border-[#2E6F5E]/40 bg-white dark:bg-[#171A21] p-4">
              <IngredientSearchPanel
                title="Add ingredient"
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                filteredWholeFoods={filteredWholeFoods}
                filteredSavedMeals={filteredSavedMeals}
                offResults={offResults}
                offLoading={offLoading}
                offError={offError}
                isOnline={isOnline}
                onTriggerOff={handleSearchOff}
                onPickFood={(matched, g) => applySelectedFood(matched, g)}
                onCancel={() => setSearchTarget(null)}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={openSearchForAdd}
              className="w-full min-h-[48px] rounded-2xl border border-dashed border-[#2E6F5E]/50 dark:border-[#4BA38B]/50 text-[#2E6F5E] dark:text-[#4BA38B] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#2E6F5E]/5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add ingredient
            </button>
          )}
        </div>

        {/* Sticky Bottom Footer */}
        <footer className="px-4 sm:px-6 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-white dark:bg-[#171A21] border-t border-[#E6E3DD] dark:border-[#262A34] shrink-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#9CA3AF]">
                Total ({totals.grams} g)
                {totals.unmatchedCount > 0 && (
                  <span className="ml-2 text-amber-600 dark:text-amber-400 normal-case">
                    · {totals.unmatchedCount} unmatched excluded
                  </span>
                )}
              </div>
              <div className="text-base sm:text-lg font-bold font-mono tabular-nums">
                {totals.calories} kcal{' '}
                <span className="text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF]">
                  · P {totals.proteinG}g · C {totals.carbsG}g · F {totals.fatG}g
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="meal-scan-slot" className="sr-only">
                Meal slot
              </label>
              <select
                id="meal-scan-slot"
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealType)}
                className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] px-3 py-2 text-xs font-semibold min-h-[44px]"
              >
                {MEAL_TYPES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => {
                onSaveTemplate({
                  mealType,
                  dishName: dishName.trim(),
                  breakdown: currentBreakdown,
                  totals,
                });
                setTemplateSavedMsg(true);
                window.setTimeout(() => setTemplateSavedMsg(false), 2500);
              }}
              className="rounded-2xl border border-[#E6E3DD] dark:border-[#262A34] px-4 py-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] disabled:opacity-50 min-h-[48px]"
            >
              {templateSavedMsg ? (
                <>
                  <Check className="w-4 h-4 text-[#2E6F5E] dark:text-[#4BA38B]" />
                  Saved template
                </>
              ) : (
                <>
                  <BookmarkPlus className="w-4 h-4" />
                  Save as meal template
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!canSubmit}
              onClick={() =>
                onLogMeal({
                  mealType,
                  dishName: dishName.trim(),
                  breakdown: currentBreakdown,
                  totals,
                  editingEntryId,
                })
              }
              className="flex-1 rounded-2xl bg-[#2E6F5E] hover:bg-[#24594B] disabled:opacity-50 text-white text-sm font-semibold px-5 py-3 min-h-[48px] transition-colors"
            >
              {editingEntryId ? 'Save changes' : 'Log meal'}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
};

interface IngredientSearchPanelProps {
  title: string;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  filteredWholeFoods: typeof WHOLE_FOOD_LIBRARY;
  filteredSavedMeals: SavedMealTemplate[];
  offResults: OpenFoodFactsProduct[];
  offLoading: boolean;
  offError: string | null;
  isOnline: boolean;
  onTriggerOff: () => void;
  onPickFood: (food: MealScanMatchedFood, defaultGrams: number) => void;
  onCancel: () => void;
}

const IngredientSearchPanel: React.FC<IngredientSearchPanelProps> = ({
  title,
  searchQuery,
  onSearchQueryChange,
  filteredWholeFoods,
  filteredSavedMeals,
  offResults,
  offLoading,
  offError,
  isOnline,
  onTriggerOff,
  onPickFood,
  onCancel,
}) => {
  return (
    <div className="pt-2 border-t border-[#E6E3DD] dark:border-[#262A34] space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold">{title}</span>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-medium text-[#6B7280] hover:text-[#18191B] dark:hover:text-white px-2 py-1"
        >
          Close
        </button>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Search Whole Foods, Saved Meals, or Open Food Facts…"
            className="w-full rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-[#FAF9F7] dark:bg-[#0F1115] pl-9 pr-3 py-2 text-xs min-h-[42px]"
          />
        </div>
        <button
          type="button"
          disabled={!isOnline || !searchQuery.trim() || offLoading}
          onClick={onTriggerOff}
          className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] px-3 py-2 text-xs font-semibold hover:bg-[#F5F3EF] dark:hover:bg-[#1F242E] disabled:opacity-50 min-h-[42px] whitespace-nowrap"
        >
          {offLoading ? 'Searching…' : isOnline ? 'Search OFF' : 'Offline'}
        </button>
      </div>

      <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
        {/* 1. Whole Foods */}
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#9CA3AF] mb-1">
            Whole Foods (Offline)
          </div>
          {filteredWholeFoods.length === 0 ? (
            <p className="text-xs text-[#6B7280] py-1">No Whole Foods match &ldquo;{searchQuery}&rdquo;.</p>
          ) : (
            <div className="divide-y divide-[#E6E3DD] dark:divide-[#262A34] rounded-xl border border-[#E6E3DD] dark:border-[#262A34] overflow-hidden">
              {filteredWholeFoods.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onPickFood(wholeFoodToMatchedFood(item), item.commonServingG)}
                  className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115] text-xs min-h-[40px]"
                >
                  <span className="font-medium truncate">{item.name}</span>
                  <span className="font-mono tabular-nums text-[#6B7280] shrink-0">
                    {item.caloriesPer100g} kcal/100g
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 2. Saved Meals */}
        {filteredSavedMeals.length > 0 && (
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#9CA3AF] mb-1">
              Saved Meals
            </div>
            <div className="divide-y divide-[#E6E3DD] dark:divide-[#262A34] rounded-xl border border-[#E6E3DD] dark:border-[#262A34] overflow-hidden">
              {filteredSavedMeals.map((tpl) => {
                const matched = savedMealToMatchedFood(tpl);
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onPickFood(matched, tpl.grams || 100)}
                    className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115] text-xs min-h-[40px]"
                  >
                    <span className="font-medium truncate">{tpl.name}</span>
                    <span className="font-mono tabular-nums text-[#6B7280] shrink-0">
                      {matched.caloriesPer100g} kcal/100g
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Open Food Facts */}
        {(offResults.length > 0 || offError) && (
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#9CA3AF] mb-1">
              Open Food Facts
            </div>
            {offError && <p className="text-xs text-[#6B7280]">{offError}</p>}
            {offResults.length > 0 && (
              <div className="divide-y divide-[#E6E3DD] dark:divide-[#262A34] rounded-xl border border-[#E6E3DD] dark:border-[#262A34] overflow-hidden">
                {offResults.map((p, i) => (
                  <button
                    key={`${p.barcode}-${i}`}
                    type="button"
                    onClick={() => onPickFood(offProductToMatchedFood(p), 100)}
                    className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-[#FAF9F7] dark:hover:bg-[#0F1115] text-xs min-h-[40px]"
                  >
                    <span className="font-medium truncate">
                      {p.name} ({p.brand})
                    </span>
                    <span className="font-mono tabular-nums text-[#6B7280] shrink-0">
                      {p.caloriesPer100g} kcal/100g
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
