import type { WholeFoodCategory, WholeFoodItem } from '../types/fitness';

/**
 * Compact on-disk shape of the generated food database (see scripts/build-food-db.mjs).
 * One row per food: [name, category, kcal/100g, protein/100g, carbs/100g, fat/100g, serving g, serving label].
 */
export type FoodDbRow = [
  name: string,
  category: string,
  kcal: number,
  protein: number,
  carbs: number,
  fat: number,
  servingG: number,
  servingLabel: string,
];

export interface GeneratedFoodDb {
  source: string;
  generated: string;
  foods: FoodDbRow[];
}

export const FOOD_CATEGORIES: WholeFoodCategory[] = [
  'Protein',
  'Dairy',
  'Carbs & Grains',
  'Produce',
  'Fats & Nuts',
  'Drinks',
  'Sweets & Snacks',
  'Meals & Sauces',
  'Other',
];

const CATEGORY_SET = new Set<string>(FOOD_CATEGORIES);

export interface IndexedFood {
  item: WholeFoodItem;
  /** Lower-cased, accent-free, punctuation-free name. */
  norm: string;
  words: string[];
  curated: boolean;
}

export interface FoodIndex {
  entries: IndexedFood[];
  curatedCount: number;
}

export function normalizeText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Expands a query word into itself plus simple singular forms ("eggs" -> "egg"). */
function variants(token: string): string[] {
  const out = [token];
  if (token.length > 3 && token.endsWith('ies')) out.push(`${token.slice(0, -3)}y`);
  if (token.length > 3 && token.endsWith('es')) out.push(token.slice(0, -2));
  if (token.length > 2 && token.endsWith('s')) out.push(token.slice(0, -1));
  return out;
}

export function rowToFood(row: FoodDbRow, index: number): WholeFoodItem {
  const [name, category, kcal, protein, carbs, fat, servingG, servingLabel] = row;
  const grams = servingG > 0 ? servingG : 100;
  return {
    id: `db-${index}`,
    name,
    category: (CATEGORY_SET.has(category) ? category : 'Other') as WholeFoodCategory,
    caloriesPer100g: kcal,
    proteinPer100g: protein,
    carbsPer100g: carbs,
    fatPer100g: fat,
    commonServingG: grams,
    commonServingLabel: servingLabel || `${grams}g`,
  };
}

export function buildFoodIndex(curated: WholeFoodItem[], generated: WholeFoodItem[] = []): FoodIndex {
  const seen = new Set<string>();
  const entries: IndexedFood[] = [];
  const add = (item: WholeFoodItem, isCurated: boolean) => {
    const norm = normalizeText(item.name);
    if (!norm) return;
    // The curated list wins when a generated food has exactly the same name.
    if (seen.has(norm)) return;
    seen.add(norm);
    entries.push({ item, norm, words: norm.split(' '), curated: isCurated });
  };
  curated.forEach((item) => add(item, true));
  generated.forEach((item) => add(item, false));
  return { entries, curatedCount: curated.length };
}

export interface FoodSearchOptions {
  category?: WholeFoodCategory | 'All';
  limit?: number;
}

export interface FoodSearchResult {
  items: WholeFoodItem[];
  /** How many foods matched before the limit was applied. */
  total: number;
}

function scoreEntry(entry: IndexedFood, queryTokens: string[], normQuery: string): number {
  let score = 0;
  for (const token of queryTokens) {
    let best = 0;
    for (const v of variants(token)) {
      if (entry.words.includes(v)) best = Math.max(best, 4);
      else if (entry.words.some((w) => w.startsWith(v))) best = Math.max(best, 3);
      else if (v.length >= 3 && entry.norm.includes(v)) best = Math.max(best, 1);
    }
    if (best === 0) return 0; // every word has to match
    score += best;
  }
  if (entry.norm === normQuery) score += 20;
  else if (entry.norm.startsWith(normQuery)) score += 8;
  else if (entry.norm.includes(normQuery)) score += 4;
  if (entry.words[0] === queryTokens[0]) score += 2;
  if (entry.curated) score += 3;
  // Prefer short, plain names ("Apples, raw") over long variants.
  score -= Math.min(entry.norm.length, 120) * 0.02;
  return score;
}

export function searchFoods(
  index: FoodIndex,
  query: string,
  options: FoodSearchOptions = {},
): FoodSearchResult {
  const limit = options.limit ?? 60;
  const category = options.category && options.category !== 'All' ? options.category : null;
  const pool = category ? index.entries.filter((e) => e.item.category === category) : index.entries;

  const normQuery = normalizeText(query);
  if (!normQuery) {
    // No query: show the curated favourites, or everything in the chosen category (alphabetical).
    const base = category ? pool : pool.filter((e) => e.curated);
    const sorted = category
      ? [...base].sort(
          (a, b) =>
            Number(b.curated) - Number(a.curated) || a.item.name.localeCompare(b.item.name),
        )
      : base;
    return { items: sorted.slice(0, limit).map((e) => e.item), total: sorted.length };
  }

  const tokens = normQuery.split(' ');
  const scored: { entry: IndexedFood; score: number }[] = [];
  for (const entry of pool) {
    const score = scoreEntry(entry, tokens, normQuery);
    if (score > 0) scored.push({ entry, score });
  }
  scored.sort((a, b) => b.score - a.score || a.entry.item.name.localeCompare(b.entry.item.name));
  return {
    items: scored.slice(0, limit).map((s) => s.entry.item),
    total: scored.length,
  };
}
