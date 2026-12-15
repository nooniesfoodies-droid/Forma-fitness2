import assert from 'node:assert/strict';
import test from 'node:test';
import { WHOLE_FOOD_LIBRARY } from '../data/wholeFoods';
import {
  buildFoodIndex,
  normalizeText,
  rowToFood,
  searchFoods,
  type FoodDbRow,
} from './foodSearch';

const rows: FoodDbRow[] = [
  ['Egg, whole, cooked, hard-boiled', 'Protein', 155, 12.6, 1.1, 10.6, 50, '1 large (50g)'],
  ['Egg, whole, raw, fresh', 'Protein', 143, 12.6, 0.7, 9.5, 50, '1 large (50g)'],
  ['Apples, raw, with skin', 'Produce', 52, 0.3, 13.8, 0.2, 182, '1 medium (182g)'],
  ['Cheese, parmesan, grated', 'Dairy', 431, 38.5, 4.1, 28.6, 5, '1 tbsp (5g)'],
  ['Crème fraîche', 'Dairy', 292, 2.2, 2.8, 30, 0, ''],
  ['Mystery food', 'Not a category', 100, 1, 1, 1, 0, ''],
];

const index = buildFoodIndex(WHOLE_FOOD_LIBRARY, rows.map(rowToFood));

test('normalizeText strips accents, punctuation and case', () => {
  assert.equal(normalizeText('  Crème-Fraîche (30%) '), 'creme fraiche 30');
});

test('rowToFood applies fallbacks for serving and unknown categories', () => {
  const creme = rowToFood(rows[4], 4);
  assert.equal(creme.commonServingG, 100);
  assert.equal(creme.commonServingLabel, '100g');
  assert.equal(rowToFood(rows[5], 5).category, 'Other');
});

test('index contains the curated list plus the generated foods', () => {
  assert.equal(index.curatedCount, WHOLE_FOOD_LIBRARY.length);
  assert.equal(index.entries.length, WHOLE_FOOD_LIBRARY.length + rows.length);
});

test('empty query returns only the curated favourites', () => {
  const res = searchFoods(index, '', { limit: 500 });
  assert.equal(res.total, WHOLE_FOOD_LIBRARY.length);
});

test('empty query with a category lists that whole category', () => {
  const res = searchFoods(index, '', { category: 'Dairy', limit: 500 });
  assert.ok(res.items.some((i) => i.name.startsWith('Cheese, parmesan')));
  assert.ok(res.items.every((i) => i.category === 'Dairy'));
});

test('plural and word-order variants still match', () => {
  const res = searchFoods(index, 'boiled eggs');
  const names = res.items.map((i) => i.name);
  assert.equal(names[0], 'Whole Eggs (boiled/poached)'); // curated entry ranks first
  assert.ok(names.includes('Egg, whole, cooked, hard-boiled')); // "eggs" -> "egg", "hard-boiled" -> "boiled"
  assert.ok(!names.includes('Egg, whole, raw, fresh')); // no "boiled" in this one
});

test('accent-insensitive search finds accented foods', () => {
  const res = searchFoods(index, 'creme fraiche');
  assert.equal(res.items[0].name, 'Crème fraîche');
});

test('every query word must match', () => {
  assert.equal(searchFoods(index, 'apple banana').total, 0);
});

test('curated entries outrank generated ones for similar names', () => {
  const res = searchFoods(index, 'apple');
  assert.equal(res.items[0].id, 'wf-apple');
  assert.ok(res.items.some((i) => i.name === 'Apples, raw, with skin'));
});

test('category filter and limit are honoured, total ignores the limit', () => {
  const res = searchFoods(index, 'egg', { category: 'Protein', limit: 1 });
  assert.equal(res.items.length, 1);
  assert.ok(res.total >= 2);
});

test('duplicate names collapse to the curated one', () => {
  const dup = buildFoodIndex(WHOLE_FOOD_LIBRARY, [
    rowToFood(['Apple', 'Produce', 1, 1, 1, 1, 100, ''], 0),
  ]);
  assert.equal(dup.entries.length, WHOLE_FOOD_LIBRARY.length);
});
