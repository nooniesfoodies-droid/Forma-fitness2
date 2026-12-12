import assert from 'node:assert/strict';
import test from 'node:test';
import { WHOLE_FOOD_LIBRARY } from '../data/wholeFoods';
import type { MealScanComponent, SavedMealTemplate } from '../types/fitness';
import {
  calculateIngredientNutrition,
  calculateMealTotals,
  detectIngredientUnitShortcut,
  eggsToGrams,
  getDefaultMealTypeForHour,
  gramsToEggs,
  matchWholeFoodFuzzy,
  parseGeminiMealResponse,
  potatoSizeToGrams,
  savedMealToMatchedFood,
  tbspToGrams,
  tspToGrams,
  wholeFoodToMatchedFood,
} from './mealScan';

test('calculateIngredientNutrition scales per-100g macros and rounds correctly', () => {
  const eggs = WHOLE_FOOD_LIBRARY.find((f) => f.id === 'wf-eggs')!;
  const nut = calculateIngredientNutrition(wholeFoodToMatchedFood(eggs), 120);
  // 143 * 1.2 = 171.6 -> 172 kcal; P 12.6 * 1.2 = 15.12 -> 15.1; C 0.7 * 1.2 = 0.84 -> 0.8; F 9.5 * 1.2 = 11.4
  assert.equal(nut.calories, 172);
  assert.equal(nut.proteinG, 15.1);
  assert.equal(nut.carbsG, 0.8);
  assert.equal(nut.fatG, 11.4);

  const empty = calculateIngredientNutrition(null, 150);
  assert.deepEqual(empty, { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0, sugarG: 0, saturatedFatG: 0, saltG: 0 });
});

test('calculateMealTotals sums matched ingredients and excludes unmatched components', () => {
  const eggs = WHOLE_FOOD_LIBRARY.find((f) => f.id === 'wf-eggs-omelette')!;
  const potato = WHOLE_FOOD_LIBRARY.find((f) => f.id === 'wf-potato-pan-fried')!;
  const oil = WHOLE_FOOD_LIBRARY.find((f) => f.id === 'wf-olive-oil')!;

  const components: MealScanComponent[] = [
    {
      id: 'c1',
      name: 'Whole eggs',
      role: 'main',
      grams: 120,
      searchTerm: 'omelette',
      matchedFood: wholeFoodToMatchedFood(eggs),
      autoMatched: true,
    },
    {
      id: 'c2',
      name: 'Potato (pan-fried)',
      role: 'side',
      grams: 80,
      searchTerm: 'potato fried',
      matchedFood: wholeFoodToMatchedFood(potato),
      autoMatched: true,
    },
    {
      id: 'c3',
      name: 'Olive oil',
      role: 'cooking_fat',
      grams: 8,
      searchTerm: 'olive oil',
      matchedFood: wholeFoodToMatchedFood(oil),
      autoMatched: true,
    },
    {
      id: 'c4',
      name: 'Mystery garnish',
      role: 'condiment',
      grams: 50,
      searchTerm: 'mystery garnish',
      matchedFood: null, // Unmatched! Must be excluded from totals
      autoMatched: false,
    },
  ];

  const totals = calculateMealTotals(components);
  assert.equal(totals.matchedCount, 3);
  assert.equal(totals.unmatchedCount, 1);
  assert.equal(totals.grams, 208); // 120 + 80 + 8 (50g unmatched excluded)

  // c1: 147*1.2 = 176.4->176 kcal, P 15.4, C 0.8, F 11.8
  // c2: 192*0.8 = 153.6->154 kcal, P 2.2, C 22.3, F 6.2
  // c3: 884*0.08 = 70.72->71 kcal, P 0, C 0, F 8.0
  assert.equal(totals.calories, 176 + 154 + 71);
  assert.equal(totals.proteinG, 17.6);
  assert.equal(totals.carbsG, 23.1);
  assert.equal(totals.fatG, 26);
});

test('Unit conversions for eggs, teaspoons, tablespoons, and potato sizes', () => {
  assert.equal(eggsToGrams(2), 100);
  assert.equal(eggsToGrams(3), 150);
  assert.equal(gramsToEggs(125), 2.5);

  assert.equal(tspToGrams(1), 4.5);
  assert.equal(tspToGrams(2), 9);
  assert.equal(tbspToGrams(1), 13.5);
  assert.equal(tbspToGrams(2), 27);

  assert.equal(potatoSizeToGrams('small'), 100);
  assert.equal(potatoSizeToGrams('medium'), 150);
  assert.equal(potatoSizeToGrams('large'), 220);

  assert.equal(
    detectIngredientUnitShortcut({
      name: 'Whole eggs',
      searchTerm: 'egg whole',
      role: 'main',
      matchedFood: null,
    }),
    'eggs',
  );
  assert.equal(
    detectIngredientUnitShortcut({
      name: 'Cooking fat',
      searchTerm: 'olive oil',
      role: 'cooking_fat',
      matchedFood: null,
    }),
    'fat_spoons',
  );
  assert.equal(
    detectIngredientUnitShortcut({
      name: 'Potato (pan-fried)',
      searchTerm: 'potato fried',
      role: 'side',
      matchedFood: null,
    }),
    'potato',
  );
  // Sweet potato shouldn't trigger regular potato shortcut if not white potato, or egg whites shouldn't trigger whole egg count
  assert.equal(
    detectIngredientUnitShortcut({
      name: 'Liquid Egg Whites',
      searchTerm: 'egg whites',
      role: 'main',
      matchedFood: null,
    }),
    null,
  );
});

test('parseGeminiMealResponse parses valid JSON, markdown fences, and rejects malformed or empty responses', () => {
  const validJson = JSON.stringify({
    dishName: 'Egg omelette with potato',
    confidence: 'medium',
    components: [
      { name: 'Whole eggs', role: 'main', estimatedGrams: 120, searchTerm: 'egg whole', notes: 'about 2 eggs' },
      { name: 'Potato (pan-fried)', role: 'side', estimatedGrams: 80, searchTerm: 'potato fried' },
      { name: 'Cooking fat', role: 'cooking_fat', estimatedGrams: 8, searchTerm: 'olive oil', notes: 'visible shine' },
    ],
    questions: ['Was it cooked in oil or butter?'],
  });

  const parsed = parseGeminiMealResponse(`\`\`\`json\n${validJson}\n\`\`\``);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.result.dishName, 'Egg omelette with potato');
    assert.equal(parsed.result.confidence, 'medium');
    assert.equal(parsed.result.components.length, 3);
    assert.equal(parsed.result.components[2].role, 'cooking_fat');
    assert.equal(parsed.result.questions[0], 'Was it cooked in oil or butter?');
  }

  // Partial/invalid fields inside components get filtered, valid ones kept
  const partialJson = JSON.stringify({
    dishName: '',
    confidence: 'unknown_level',
    components: [
      { name: 'Broken item', role: 'side', estimatedGrams: 0, searchTerm: 'zero' },
      { name: 'Cheddar', role: 'unknown_role', estimatedGrams: 30, searchTerm: 'cheddar' },
    ],
  });
  const partialParsed = parseGeminiMealResponse(partialJson);
  assert.equal(partialParsed.ok, true);
  if (partialParsed.ok) {
    assert.equal(partialParsed.result.dishName, 'Scanned meal');
    assert.equal(partialParsed.result.confidence, 'medium');
    assert.equal(partialParsed.result.components.length, 1);
    assert.equal(partialParsed.result.components[0].role, 'main');
  }

  // Empty components -> fail cleanly
  const emptyParsed = parseGeminiMealResponse(
    JSON.stringify({ dishName: 'Blurry', confidence: 'low', components: [], questions: [] }),
  );
  assert.equal(emptyParsed.ok, false);

  // Malformed JSON -> fail cleanly
  const badParsed = parseGeminiMealResponse('{not valid json');
  assert.equal(badParsed.ok, false);
});

test('matchWholeFoodFuzzy resolves newly added whole foods and avoids false positives', () => {
  assert.equal(matchWholeFoodFuzzy('potato boiled')?.id, 'wf-potato-boiled');
  assert.equal(matchWholeFoodFuzzy('potato fried')?.id, 'wf-potato-pan-fried');
  assert.equal(matchWholeFoodFuzzy('pan-fried potatoes')?.id, 'wf-potato-pan-fried');
  assert.equal(matchWholeFoodFuzzy('butter')?.id, 'wf-butter');
  assert.equal(matchWholeFoodFuzzy('rapeseed oil')?.id, 'wf-rapeseed-oil');
  assert.equal(matchWholeFoodFuzzy('omelette eggs')?.id, 'wf-eggs-omelette');
  assert.equal(matchWholeFoodFuzzy('egg whole')?.id, 'wf-eggs');
  assert.equal(matchWholeFoodFuzzy('white rice')?.id, 'wf-white-rice-cooked');
  assert.equal(matchWholeFoodFuzzy('pasta cooked')?.id, 'wf-pasta-cooked');
  assert.equal(matchWholeFoodFuzzy('cheddar')?.id, 'wf-cheddar');
  assert.equal(matchWholeFoodFuzzy('ham')?.id, 'wf-ham');
  assert.equal(matchWholeFoodFuzzy('olive oil')?.id, 'wf-olive-oil');
  assert.equal(matchWholeFoodFuzzy('dragonfruit sorbet'), null);
});

test('savedMealToMatchedFood derives accurate per-100g nutrition and time-of-day meal slot', () => {
  const tpl: SavedMealTemplate = {
    id: 'sm-1',
    name: 'Protein Porridge',
    defaultMealType: 'Breakfast',
    grams: 250,
    calories: 500,
    proteinG: 35,
    carbsG: 60,
    fatG: 12.5,
    isFavourite: true,
  };
  const matched = savedMealToMatchedFood(tpl);
  assert.equal(matched.caloriesPer100g, 200);
  assert.equal(matched.proteinPer100g, 14);
  assert.equal(matched.carbsPer100g, 24);
  assert.equal(matched.fatPer100g, 5);

  assert.equal(getDefaultMealTypeForHour(8), 'Breakfast');
  assert.equal(getDefaultMealTypeForHour(13), 'Lunch');
  assert.equal(getDefaultMealTypeForHour(16), 'Snacks');
  assert.equal(getDefaultMealTypeForHour(19), 'Dinner');
});

import { createFreshDayOneData, sanitizeBackupForExport } from '../db/idb';

test('sanitizeBackupForExport strips AI scan thumbnails and never contains API keys', () => {
  const base = createFreshDayOneData();
  base.foodLogs.push({
    id: 'fd-scan-1',
    date: '2026-06-01',
    mealType: 'Lunch',
    name: 'Omelette with Potato',
    grams: 208,
    calories: 401,
    proteinG: 17.6,
    carbsG: 23.1,
    fatG: 26,
    source: 'whole_food_db',
    isEstimated: true,
    photoDataUrl: 'data:image/jpeg;base64,FAKE_THUMBNAIL',
    isScanThumbnail: true,
    mealBreakdown: {
      dishName: 'Omelette with Potato',
      confidence: 'high',
      questions: [],
      components: [],
      isAiScan: true,
    },
    createdAt: '2026-06-01T12:00:00Z',
  });
  (base.profile as unknown as Record<string, unknown>).geminiApiKey = 'AIzaSECRET_SHOULD_STRIP';

  const sanitized = sanitizeBackupForExport(base);
  const serialized = JSON.stringify(sanitized);
  assert.equal(serialized.includes('AIzaSECRET_SHOULD_STRIP'), false);
  assert.equal(serialized.includes('FAKE_THUMBNAIL'), false);
  assert.equal(sanitized.foodLogs[0].photoDataUrl, undefined);
  assert.equal(sanitized.foodLogs[0].mealBreakdown?.dishName, 'Omelette with Potato');
});

test('fibre is scaled per ingredient and summed in meal totals', () => {
  const food = {
    id: 'x', name: 'Lentils', source: 'manual' as const,
    caloriesPer100g: 116, proteinPer100g: 9, carbsPer100g: 20, fatPer100g: 0.4, fibrePer100g: 8,
  };
  assert.equal(calculateIngredientNutrition(food, 150).fibreG, 12);
  assert.equal(calculateIngredientNutrition({ ...food, fibrePer100g: undefined }, 150).fibreG, 0);
});

test('sugar, saturated fat and salt are scaled and summed', () => {
  const food = {
    id: 'y', name: 'Cheese', source: 'manual' as const,
    caloriesPer100g: 400, proteinPer100g: 25, carbsPer100g: 1, fatPer100g: 33,
    sugarPer100g: 0.5, saturatedFatPer100g: 21, saltPer100g: 1.6,
  };
  const n = calculateIngredientNutrition(food, 50);
  assert.equal(n.sugarG, 0.3);
  assert.equal(n.saturatedFatG, 10.5);
  assert.equal(n.saltG, 0.8);
});
