import { WHOLE_FOOD_LIBRARY } from '../data/wholeFoods';
import type {
  MealBreakdown,
  MealScanComponent,
  MealScanComponentRole,
  MealScanConfidence,
  MealScanMatchedFood,
  MealType,
  SavedMealTemplate,
  WholeFoodItem,
} from '../types/fitness';
import { round1 } from './calculations';
import type { OpenFoodFactsProduct } from './openFoodFacts';

export const EGG_GRAMS = 50;
export const TSP_GRAMS = 4.5;
export const TBSP_GRAMS = 13.5;

export const POTATO_SIZE_GRAMS = {
  small: 100,
  medium: 150,
  large: 220,
} as const;

export type PotatoSize = keyof typeof POTATO_SIZE_GRAMS;

export interface GeminiMealComponentRaw {
  name: string;
  role: MealScanComponentRole;
  estimatedGrams: number;
  searchTerm: string;
  notes?: string;
}

export interface GeminiMealScanRawResult {
  dishName: string;
  confidence: MealScanConfidence;
  components: GeminiMealComponentRaw[];
  questions: string[];
}

export type ParseGeminiMealOutcome =
  | { ok: true; result: GeminiMealScanRawResult }
  | { ok: false; error: string };

export interface IngredientNutrition {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  sugarG: number;
  saturatedFatG: number;
  saltG: number;
}

export interface MealTotals {
  grams: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  sugarG: number;
  saturatedFatG: number;
  saltG: number;
  matchedCount: number;
  unmatchedCount: number;
}

export const COOKING_FAT_CHIPS: ReadonlyArray<{
  id: string;
  label: string;
  wholeFoodId: string | null;
  defaultGrams: number;
}> = [
  { id: 'olive', label: 'Olive oil', wholeFoodId: 'wf-olive-oil', defaultGrams: 8 },
  { id: 'butter', label: 'Butter', wholeFoodId: 'wf-butter', defaultGrams: 8 },
  { id: 'rapeseed', label: 'Rapeseed/vegetable oil', wholeFoodId: 'wf-rapeseed-oil', defaultGrams: 8 },
  { id: 'spray', label: 'Spray oil', wholeFoodId: 'wf-spray-oil', defaultGrams: 2 },
  { id: 'none', label: 'None', wholeFoodId: null, defaultGrams: 0 },
];

export const ZERO_CAL_NONE_FAT: MealScanMatchedFood = {
  id: 'wf-none-fat',
  name: 'No added cooking fat',
  source: 'manual',
  caloriesPer100g: 0,
  proteinPer100g: 0,
  carbsPer100g: 0,
  fatPer100g: 0,
};

export function getDefaultMealTypeForHour(hour: number = new Date().getHours()): MealType {
  if (hour < 11) return 'Breakfast';
  if (hour < 15) return 'Lunch';
  if (hour < 18) return 'Snacks';
  return 'Dinner';
}

export function eggsToGrams(eggsCount: number): number {
  if (!Number.isFinite(eggsCount) || eggsCount <= 0) return 0;
  return Math.round(eggsCount * EGG_GRAMS);
}

export function gramsToEggs(grams: number): number {
  if (!Number.isFinite(grams) || grams <= 0) return 0;
  return round1(grams / EGG_GRAMS);
}

export function tspToGrams(tspCount: number): number {
  if (!Number.isFinite(tspCount) || tspCount <= 0) return 0;
  return round1(tspCount * TSP_GRAMS);
}

export function tbspToGrams(tbspCount: number): number {
  if (!Number.isFinite(tbspCount) || tbspCount <= 0) return 0;
  return round1(tbspCount * TBSP_GRAMS);
}

export function potatoSizeToGrams(size: PotatoSize): number {
  return POTATO_SIZE_GRAMS[size];
}

export function detectIngredientUnitShortcut(
  component: Pick<MealScanComponent, 'name' | 'searchTerm' | 'role' | 'matchedFood'>,
): 'eggs' | 'fat_spoons' | 'potato' | null {
  const hay = `${component.name} ${component.searchTerm} ${component.matchedFood?.name ?? ''}`.toLowerCase();

  if (component.role === 'cooking_fat' || /\b(oil|butter|ghee|margarine|lard)\b/.test(hay)) {
    return 'fat_spoons';
  }
  if (/\begg(s)?\b|\bomelette\b|\bomelet\b/.test(hay) && !/\begg\s*white(s)?\b/.test(hay)) {
    return 'eggs';
  }
  if (/\bpotato(es)?\b/.test(hay) && !/\bsweet\s*potato\b/.test(hay)) {
    return 'potato';
  }
  return null;
}

export function getGramStepForComponent(
  component: Pick<MealScanComponent, 'role' | 'name' | 'searchTerm' | 'matchedFood'>,
): number {
  const shortcut = detectIngredientUnitShortcut(component);
  if (component.role === 'cooking_fat' || shortcut === 'fat_spoons') {
    return 1;
  }
  return 5;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function wholeFoodToMatchedFood(
  item: Pick<WholeFoodItem, 'id' | 'name' | 'caloriesPer100g' | 'proteinPer100g' | 'carbsPer100g' | 'fatPer100g'> & {
    fibrePer100g?: number;
    sugarPer100g?: number;
    saturatedFatPer100g?: number;
    saltPer100g?: number;
  },
): MealScanMatchedFood {
  return {
    id: item.id,
    name: item.name,
    source: 'whole_food_db',
    caloriesPer100g: item.caloriesPer100g,
    proteinPer100g: item.proteinPer100g,
    carbsPer100g: item.carbsPer100g,
    fatPer100g: item.fatPer100g,
    fibrePer100g: item.fibrePer100g,
    sugarPer100g: item.sugarPer100g,
    saturatedFatPer100g: item.saturatedFatPer100g,
    saltPer100g: item.saltPer100g,
  };
}

export function offProductToMatchedFood(product: OpenFoodFactsProduct): MealScanMatchedFood {
  const displayName = product.brand ? `${product.name} (${product.brand})` : product.name;
  return {
    id: `off-${product.barcode || product.name.toLowerCase().replace(/\s+/g, '-')}`,
    name: displayName,
    source: 'open_food_facts',
    caloriesPer100g: product.caloriesPer100g,
    proteinPer100g: product.proteinPer100g,
    carbsPer100g: product.carbsPer100g,
    fatPer100g: product.fatPer100g,
    fibrePer100g: product.fibrePer100g,
    sugarPer100g: product.sugarPer100g,
    saturatedFatPer100g: product.saturatedFatPer100g,
    saltPer100g: product.saltPer100g,
  };
}

export function savedMealToMatchedFood(tpl: SavedMealTemplate): MealScanMatchedFood {
  const safeGrams = tpl.grams > 0 ? tpl.grams : 100;
  const factor = 100 / safeGrams;
  return {
    id: `saved-${tpl.id}`,
    name: tpl.name,
    source: 'saved_meal',
    caloriesPer100g: Math.round(tpl.calories * factor),
    proteinPer100g: round1(tpl.proteinG * factor),
    carbsPer100g: round1(tpl.carbsG * factor),
    fatPer100g: round1(tpl.fatG * factor),
    fibrePer100g: tpl.fibreG != null ? round1(tpl.fibreG * factor) : undefined,
    sugarPer100g: tpl.sugarG != null ? round1(tpl.sugarG * factor) : undefined,
    saturatedFatPer100g: tpl.saturatedFatG != null ? round1(tpl.saturatedFatG * factor) : undefined,
    saltPer100g: tpl.saltG != null ? round2(tpl.saltG * factor) : undefined,
  };
}

export function calculateIngredientNutrition(
  matchedFood: MealScanMatchedFood | null,
  grams: number,
): IngredientNutrition {
  if (!matchedFood || !Number.isFinite(grams) || grams <= 0) {
    return { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0, sugarG: 0, saturatedFatG: 0, saltG: 0 };
  }
  const factor = grams / 100;
  return {
    calories: Math.round(matchedFood.caloriesPer100g * factor),
    proteinG: round1(matchedFood.proteinPer100g * factor),
    carbsG: round1(matchedFood.carbsPer100g * factor),
    fatG: round1(matchedFood.fatPer100g * factor),
    fibreG: round1((matchedFood.fibrePer100g ?? 0) * factor),
    sugarG: round1((matchedFood.sugarPer100g ?? 0) * factor),
    saturatedFatG: round1((matchedFood.saturatedFatPer100g ?? 0) * factor),
    saltG: round2((matchedFood.saltPer100g ?? 0) * factor),
  };
}

export function calculateMealTotals(components: MealScanComponent[]): MealTotals {
  let gramsSum = 0;
  let caloriesSum = 0;
  let proteinSum = 0;
  let carbsSum = 0;
  let fatSum = 0;
  let fibreSum = 0;
  let sugarSum = 0;
  let satFatSum = 0;
  let saltSum = 0;
  let matchedCount = 0;
  let unmatchedCount = 0;

  for (const comp of components) {
    if (!comp.matchedFood) {
      unmatchedCount += 1;
      continue;
    }
    matchedCount += 1;
    const safeGrams = Number.isFinite(comp.grams) && comp.grams > 0 ? comp.grams : 0;
    const nut = calculateIngredientNutrition(comp.matchedFood, safeGrams);
    gramsSum += safeGrams;
    caloriesSum += nut.calories;
    proteinSum += nut.proteinG;
    carbsSum += nut.carbsG;
    fatSum += nut.fatG;
    fibreSum += nut.fibreG;
    sugarSum += nut.sugarG;
    satFatSum += nut.saturatedFatG;
    saltSum += nut.saltG;
  }

  return {
    grams: Math.round(gramsSum),
    calories: Math.round(caloriesSum),
    proteinG: round1(proteinSum),
    carbsG: round1(carbsSum),
    fatG: round1(fatSum),
    fibreG: round1(fibreSum),
    sugarG: round1(sugarSum),
    saturatedFatG: round1(satFatSum),
    saltG: round2(saltSum),
    matchedCount,
    unmatchedCount,
  };
}

function normalizeTextTokens(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/[()/,.-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];

  const stopWords = new Set(['cooked', 'fresh', 'raw', 'plain', 'in', 'with', 'style', 'no', 'added', 'and', 'or', 'of']);
  const singularize = (tok: string): string => {
    if (tok === 'potatoes') return 'potato';
    if (tok === 'blueberries') return 'blueberry';
    if (tok === 'strawberries') return 'strawberry';
    if (tok === 'eggs') return 'egg';
    if (tok === 'almonds') return 'almond';
    if (tok === 'lentils') return 'lentil';
    if (tok === 'chickpeas') return 'chickpea';
    if (tok === 'oats') return 'oat';
    if (tok === 'berries') return 'berry';
    if (tok === 'fries') return 'fried';
    if (tok.length > 4 && tok.endsWith('s') && !tok.endsWith('ss')) {
      return tok.slice(0, -1);
    }
    return tok;
  };

  return cleaned
    .split(' ')
    .map(singularize)
    .filter((tok) => tok.length > 0 && !stopWords.has(tok));
}

const WHOLE_FOOD_SYNONYMS: ReadonlyArray<{ pattern: RegExp; targetId: string }> = [
  { pattern: /\b(omelette|omelet|scrambled egg|fried egg)\b/i, targetId: 'wf-eggs-omelette' },
  { pattern: /\begg\s*white\b/i, targetId: 'wf-egg-whites' },
  { pattern: /\b(whole egg|egg whole|boiled egg|poached egg|eggs?)\b/i, targetId: 'wf-eggs' },
  { pattern: /\bsweet\s*potato\b/i, targetId: 'wf-sweet-potato' },
  { pattern: /\b(pan[- ]?fried|fried|sauteed|sautéed|roasted)\s+potato(es)?\b|\bpotato(es)?\s*\(?(pan[- ]?fried|fried|roasted)\)?\b/i, targetId: 'wf-potato-pan-fried' },
  { pattern: /\b(boiled|steamed|mashed)?\s*potato(es)?\b/i, targetId: 'wf-potato-boiled' },
  { pattern: /\bolive\s*oil\b|\bevoo\b/i, targetId: 'wf-olive-oil' },
  { pattern: /\bspray\s*oil\b|\bcooking\s*spray\b|\bfrylight\b/i, targetId: 'wf-spray-oil' },
  { pattern: /\b(rapeseed|canola|vegetable|sunflower|cooking)\s*oil\b/i, targetId: 'wf-rapeseed-oil' },
  { pattern: /\bbutter\b/i, targetId: 'wf-butter' },
  { pattern: /\bbasmati\b/i, targetId: 'wf-basmati-cooked' },
  { pattern: /\b(white\s*rice|jasmine\s*rice|steamed\s*rice|rice)\b/i, targetId: 'wf-white-rice-cooked' },
  { pattern: /\b(pasta|spaghetti|penne|fusilli|macaroni|tagliatelle)\b/i, targetId: 'wf-pasta-cooked' },
  { pattern: /\bcheddar\b/i, targetId: 'wf-cheddar' },
  { pattern: /\bham\b/i, targetId: 'wf-ham' },
  { pattern: /\bchicken\b/i, targetId: 'wf-chicken-breast' },
  { pattern: /\bsalmon\b/i, targetId: 'wf-salmon' },
  { pattern: /\bturkey\b/i, targetId: 'wf-turkey-mince' },
  { pattern: /\btuna\b/i, targetId: 'wf-tuna' },
  { pattern: /\btofu\b/i, targetId: 'wf-tofu' },
  { pattern: /\b(whey|protein powder)\b/i, targetId: 'wf-whey' },
  { pattern: /\bgreek\s*yogh?urt\b/i, targetId: 'wf-greek-yogurt' },
  { pattern: /\bcottage\s*cheese\b/i, targetId: 'wf-cottage-cheese' },
  { pattern: /\bskyr\b/i, targetId: 'wf-skyr' },
  { pattern: /\bmilk\b/i, targetId: 'wf-milk-semi' },
  { pattern: /\b(rolled\s*)?oats?\b|\bporridge\b|\boatmeal\b/i, targetId: 'wf-oats' },
  { pattern: /\bquinoa\b/i, targetId: 'wf-quinoa-cooked' },
  { pattern: /\b(sourdough|bread|toast)\b/i, targetId: 'wf-sourdough' },
  { pattern: /\blentils?\b/i, targetId: 'wf-lentils-cooked' },
  { pattern: /\bchickpeas?\b/i, targetId: 'wf-chickpeas' },
  { pattern: /\bbanana\b/i, targetId: 'wf-banana' },
  { pattern: /\bblueberr(y|ies)\b/i, targetId: 'wf-blueberries' },
  { pattern: /\bstrawberr(y|ies)\b/i, targetId: 'wf-strawberries' },
  { pattern: /\bapple\b/i, targetId: 'wf-apple' },
  { pattern: /\bbroccoli\b/i, targetId: 'wf-broccoli' },
  { pattern: /\bspinach\b/i, targetId: 'wf-spinach' },
  { pattern: /\bavocado\b/i, targetId: 'wf-avocado' },
  { pattern: /\bpeanut\s*butter\b/i, targetId: 'wf-peanut-butter' },
  { pattern: /\balmonds?\b/i, targetId: 'wf-almonds' },
  { pattern: /\bchia\b/i, targetId: 'wf-chia' },
];

export function matchWholeFoodFuzzy(
  query: string,
  library: WholeFoodItem[] = WHOLE_FOOD_LIBRARY,
): WholeFoodItem | null {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();

  // 1. Direct exact full name or core name (before parentheses) match
  const exact = library.find(
    (item) =>
      item.name.toLowerCase() === lower ||
      item.name.replace(/\([^)]*\)/g, '').trim().toLowerCase() === lower,
  );
  if (exact) return exact;

  // 2. Curated synonym rules for culinary / Gemini phrases (e.g., "potato fried", "omelette eggs", "butter")
  for (const rule of WHOLE_FOOD_SYNONYMS) {
    if (rule.pattern.test(trimmed)) {
      const target = library.find((item) => item.id === rule.targetId);
      // Only return immediately if query doesn't include extra differentiating tokens like "peanut" for "butter"
      if (target) {
        if (target.id === 'wf-butter' && /\bpeanut\b/i.test(trimmed)) {
          continue;
        }
        return target;
      }
    }
  }

  // 3. Token overlap scoring across library
  const queryTokens = normalizeTextTokens(trimmed);
  let bestItem: WholeFoodItem | null = null;
  let bestScore = 0;

  for (const item of library) {
    const itemLower = item.name.toLowerCase();
    const itemTokens = normalizeTextTokens(item.name);
    if (itemTokens.length === 0) continue;

    let score = 0;
    if (itemLower.includes(lower) && lower.length >= 4) {
      score += 1.5;
    }

    let matchedQueryTokens = 0;
    for (const qt of queryTokens) {
      if (itemTokens.includes(qt)) {
        matchedQueryTokens += 1;
        score += 1;
      } else if (itemTokens.some((it) => it.startsWith(qt) || qt.startsWith(it))) {
        matchedQueryTokens += 0.6;
        score += 0.55;
      }
    }

    const coverage = queryTokens.length > 0 ? matchedQueryTokens / queryTokens.length : 0;
    const specificity = itemTokens.length > 0 ? matchedQueryTokens / itemTokens.length : 0;
    const total = score + coverage * 0.8 + specificity * 0.4;

    if (matchedQueryTokens >= 1 && total > bestScore) {
      bestScore = total;
      bestItem = item;
    }
  }

  return bestScore >= 1.45 ? bestItem : null;
}

const VALID_ROLES = new Set<MealScanComponentRole>([
  'main',
  'side',
  'cooking_fat',
  'condiment',
  'drink',
]);

function normalizeConfidence(val: unknown): MealScanConfidence {
  if (val === 'high' || val === 'medium' || val === 'low') return val;
  return 'medium';
}

function normalizeRole(val: unknown): MealScanComponentRole {
  if (typeof val === 'string' && VALID_ROLES.has(val as MealScanComponentRole)) {
    return val as MealScanComponentRole;
  }
  return 'main';
}

export function stripJsonMarkdownFences(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

export function parseGeminiMealResponse(rawText: string): ParseGeminiMealOutcome {
  if (!rawText || typeof rawText !== 'string') {
    return { ok: false, error: "Couldn't recognise this meal" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonMarkdownFences(rawText));
  } catch {
    return { ok: false, error: "Couldn't recognise this meal" };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: "Couldn't recognise this meal" };
  }

  const obj = parsed as Record<string, unknown>;
  const rawDishName = typeof obj.dishName === 'string' ? obj.dishName.trim() : '';
  const dishName = rawDishName || 'Scanned meal';
  const confidence = normalizeConfidence(obj.confidence);

  const rawComponents = Array.isArray(obj.components) ? obj.components : [];
  const components: GeminiMealComponentRaw[] = [];

  for (const item of rawComponents) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const name = typeof rec.name === 'string' ? rec.name.trim() : '';
    const estRaw = Number(rec.estimatedGrams);
    if (!name || !Number.isFinite(estRaw) || estRaw <= 0) continue;

    const estimatedGrams = Math.min(3000, round1(estRaw));
    const searchTerm =
      typeof rec.searchTerm === 'string' && rec.searchTerm.trim()
        ? rec.searchTerm.trim()
        : name;
    const notes =
      typeof rec.notes === 'string' && rec.notes.trim() ? rec.notes.trim() : undefined;

    components.push({
      name,
      role: normalizeRole(rec.role),
      estimatedGrams,
      searchTerm,
      notes,
    });
  }

  if (components.length === 0) {
    return { ok: false, error: "Couldn't recognise this meal" };
  }

  const questions = Array.isArray(obj.questions)
    ? obj.questions
        .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
        .map((q) => q.trim())
        .slice(0, 4)
    : [];

  return {
    ok: true,
    result: {
      dishName,
      confidence,
      components,
      questions,
    },
  };
}

export function buildEmptyManualMealBreakdown(): MealBreakdown {
  return {
    dishName: 'Custom meal',
    confidence: 'medium',
    questions: [],
    components: [],
    isAiScan: false,
  };
}
