import { describe, expect, test } from 'bun:test';
import { getAllSearchableFoods, searchFoods } from './foodSearch';

describe('food search', () => {
  test('database is large and includes drinks', () => {
    const all = getAllSearchableFoods();
    expect(all.length).toBeGreaterThan(5000);
    expect(all.filter((f) => f.isDrink).length).toBeGreaterThan(300);
  });

  test.each([
    ['orange juice', /orange juice/i],
    ['apple juice', /apple juice/i],
    ['latte', /latte/i],
    ['beer', /beer/i],
    ['oat milk', /oat milk/i],
    ['coke', /cola/i],
  ])('finds %s', (q, re) => {
    const r = searchFoods(q, 3);
    expect(r.length).toBeGreaterThan(0);
    expect(re.test(r[0].name)).toBe(true);
  });

  test('plural and spelling variants work', () => {
    expect(searchFoods('bananas', 3).some((f) => /banana/i.test(f.name))).toBe(true);
    expect(searchFoods('yoghurt', 3).some((f) => /yogurt/i.test(f.name))).toBe(true);
  });

  test('gibberish returns nothing', () => {
    expect(searchFoods('zzqxjk', 5)).toEqual([]);
  });
});
