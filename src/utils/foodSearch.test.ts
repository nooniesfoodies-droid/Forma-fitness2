import assert from 'node:assert/strict';
import test from 'node:test';
import { getAllSearchableFoods, searchFoods } from './foodSearch';

test('database is large and includes drinks', () => {
  const all = getAllSearchableFoods();
  assert.ok(all.length > 5000);
  assert.ok(all.filter((f) => f.isDrink).length > 300);
});

const cases: [string, RegExp][] = [
  ['orange juice', /orange juice/i],
  ['apple juice', /apple juice/i],
  ['latte', /latte/i],
  ['beer', /beer/i],
  ['oat milk', /oat milk/i],
  ['coke', /cola/i],
];
for (const [q, re] of cases) {
  test(`finds ${q}`, () => {
    const r = searchFoods(q, 3);
    assert.ok(r.length > 0);
    assert.ok(re.test(r[0].name));
  });
}

test('plural and spelling variants work', () => {
  assert.ok(searchFoods('bananas', 3).some((f) => /banana/i.test(f.name)));
  assert.ok(searchFoods('yoghurt', 3).some((f) => /yogurt/i.test(f.name)));
});

test('gibberish returns nothing', () => {
  assert.deepEqual(searchFoods('zzqxjk', 5), []);
});

test('fibre data is carried for generic and curated foods', () => {
  const lentils = searchFoods('lentils', 20).find((f) => (f.fibrePer100g ?? 0) > 3);
  assert.ok(lentils, 'a lentil entry should have fibre');
  const oats = getAllSearchableFoods().find((f) => f.id === 'wf-oats');
  assert.equal(oats?.fibrePer100g, 10.1);
});
