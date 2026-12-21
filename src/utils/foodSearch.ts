import { WHOLE_FOOD_LIBRARY } from '../data/wholeFoods';
import { COMMON_FOODS } from '../data/brandedFoods';
import foodDatabase from '../data/foodDatabase.json';
import type { WholeFoodItem } from '../types/fitness';

/**
 * Searchable food item: the curated whole-foods library plus a large generic
 * database (~6,500 foods and drinks, mostly USDA FoodData Central SR Legacy).
 */
export interface SearchableFood extends Omit<WholeFoodItem, 'category'> {
  category: string;
  curated: boolean;
  isDrink: boolean;
}

export const FOOD_DATA_ATTRIBUTION =
  'Food data: USDA FoodData Central (SR Legacy, public domain) and the TempoLife food dataset (tempolife.app, CC-BY-4.0).';

const DRINK_CATEGORY = 'Drinks';

interface DefaultServing {
  grams: number;
  label: string;
}

const DEFAULT_SERVINGS: Record<string, DefaultServing> = {
  Drinks: { grams: 250, label: '1 glass (250 ml)' },
  Soups: { grams: 250, label: '1 bowl (250 g)' },
  'Fats & Oils': { grams: 10, label: '1 tbsp (10 g)' },
  'Sauces & Condiments': { grams: 15, label: '1 tbsp (15 g)' },
  'Spices & Herbs': { grams: 2, label: '1 tsp (2 g)' },
  'Nuts & Seeds': { grams: 30, label: '1 handful (30 g)' },
  Eggs: { grams: 50, label: '1 egg (50 g)' },
  'Bread & Bakery': { grams: 40, label: '1 slice / piece (40 g)' },
};

function servingFor(category: string): DefaultServing {
  return DEFAULT_SERVINGS[category] ?? { grams: 100, label: '100 g' };
}

type RawFoodRow = [string, number, number, number, number, number, number | null, number | null, number | null, number | null];
const raw = foodDatabase as { categories: string[]; foods: RawFoodRow[] };

let cachedAll: SearchableFood[] | null = null;

export function getAllSearchableFoods(): SearchableFood[] {
  if (cachedAll) return cachedAll;
  const curated: SearchableFood[] = WHOLE_FOOD_LIBRARY.map((item) => ({
    ...item,
    curated: true,
    isDrink: /\b(milk|juice|water|tea|coffee|smoothie)\b/i.test(item.name),
  }));
  const common: SearchableFood[] = COMMON_FOODS.map((item) => ({
    ...item,
    curated: true,
    isDrink: !!item.isDrink,
  }));
  const generic: SearchableFood[] = raw.foods.map(([name, catIdx, kcal, p, c, f, fib, sug, sat, salt], idx) => {
    const category = raw.categories[catIdx] ?? 'Other';
    const serving = servingFor(category);
    return {
      id: `fdb-${idx}`,
      name,
      category,
      caloriesPer100g: kcal,
      proteinPer100g: p,
      carbsPer100g: c,
      fatPer100g: f,
      fibrePer100g: fib ?? undefined,
      sugarPer100g: sug ?? undefined,
      saturatedFatPer100g: sat ?? undefined,
      saltPer100g: salt ?? undefined,
      commonServingG: serving.grams,
      commonServingLabel: serving.label,
      curated: false,
      isDrink: category === DRINK_CATEGORY || /^(alcoholic beverage|carbonated)/i.test(name),
    };
  });
  cachedAll = [...curated, ...common, ...generic];
  return cachedAll;
}

export function normalizeFoodText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();
}

// Everyday words people type that the reference database spells differently.
const SYNONYMS: Record<string, string> = {
  oj: 'orange juice',
  coke: 'cola',
  soda: 'carbonated',
  fizzy: 'carbonated',
  fries: 'french fried',
  chips: 'chips',
  crisps: 'potato chips',
  yoghurt: 'yogurt',
  aubergine: 'eggplant',
  courgette: 'zucchini',
  mince: 'ground',
  porridge: 'oat',
  prawns: 'shrimp',
  prawn: 'shrimp',
  capsicum: 'peppers',
  coriander: 'cilantro',
  rocket: 'arugula',
  beetroot: 'beets',
  wholemeal: 'whole wheat',
  biscuit: 'cookies',
  biscuits: 'cookies',
  espresso: 'coffee espresso',
  dragonfruit: 'dragon fruit',
  pitaya: 'dragon fruit',
  litchi: 'lychee',
  clementine: 'mandarin',
  satsuma: 'mandarin',
  maltesers: 'chocolate',
  cola: 'cola',
};

function expandQuery(query: string): string[] {
  const words = normalizeFoodText(query).split(' ').filter(Boolean);
  const out: string[] = [];
  for (const w of words) {
    const syn = SYNONYMS[w];
    if (syn) out.push(...syn.split(' '));
    else out.push(w);
  }
  return out;
}

function stem(word: string): string {
  if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.length > 3 && word.endsWith('es') && /(sh|ch|x|s|o)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

function tokenMatches(token: string, words: string[]): boolean {
  const t = stem(token);
  return words.some((w) => w.startsWith(t) || stem(w) === t);
}

const DRINK_WORDS = /\b(juice|drink|milk|tea|coffee|latte|smoothie|soda|cola|beer|wine|water|lemonade|shake|kefir|cocoa)\b/;

export function scoreFood(food: SearchableFood, tokens: string[], rawQuery: string): number {
  const nameNorm = normalizeFoodText(food.name);
  const words = nameNorm.split(' ');
  if (!tokens.every((t) => tokenMatches(t, words))) return -1;

  let score = 100;
  if (food.curated) score += 60;
  const phrase = tokens.join(' ');
  if (nameNorm === phrase) score += 80;
  if (nameNorm.startsWith(phrase + ' ')) score += 40;
  else if (` ${nameNorm} `.includes(` ${phrase} `)) score += 20;
  if (tokenMatches(tokens[0], [words[0]])) score += 15;
  // Prefer short, generic names over long branded / restaurant ones
  score -= Math.min(30, words.length * 1.5);
  if (/[A-Z]{3,}/.test(food.name.replace(/^[A-Z][a-z]/, '')) && !/[A-Z]{3,}/.test(rawQuery)) score -= 12;
  if (/\braw\b/.test(nameNorm)) score += 3;
  // Whole-word hits beat prefix hits ("beer" should not rank "beerwurst" first)
  for (const t of tokens) {
    const st = stem(t);
    if (words.some((w) => w === t || stem(w) === st)) score += 12;
  }
  // Powders, concentrates and dry mixes are rarely what people mean
  const unusual = /\b(powder|concentrate|undiluted|dry mix|unprepared|dehydrated|freeze dried)\b/;
  if (unusual.test(nameNorm) && !unusual.test(phrase)) score -= 20;
  if (DRINK_WORDS.test(phrase)) {
    if (food.isDrink) score += 25;
    if (/\b(brewed|ready to drink|prepared with water)\b/.test(nameNorm)) score += 8;
  }
  return score;
}

export function searchFoods(query: string, limit = 40): SearchableFood[] {
  const tokens = expandQuery(query);
  if (tokens.length === 0) return [];
  const scored: { food: SearchableFood; score: number }[] = [];
  for (const food of getAllSearchableFoods()) {
    if (!tokens.every((t) => t.length > 0)) continue;
    const s = scoreFood(food, tokens, query);
    if (s !== -1) scored.push({ food, score: s });
  }
  scored.sort((a, b) => b.score - a.score || a.food.name.length - b.food.name.length);
  return scored.slice(0, limit).map((s) => s.food);
}

/** Best single match for an AI-recognised ingredient (used by the photo scan). */
export function bestGenericFoodMatch(query: string): SearchableFood | null {
  const results = searchFoods(query, 1);
  return results[0] ?? null;
}
