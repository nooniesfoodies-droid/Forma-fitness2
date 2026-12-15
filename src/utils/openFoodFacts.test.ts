import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import {
  OffError,
  lookupOpenFoodFactsBarcode,
  mapOffProduct,
  searchOpenFoodFacts,
} from './openFoodFacts';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const hit = (code: string, name: string) => ({
  code,
  product_name: name,
  brands: ['Acme', 'Other'],
  nutriments: { 'energy-kcal_100g': 100, proteins_100g: 5, carbohydrates_100g: 10, fat_100g: 2 },
});

test('mapOffProduct handles brands as an array or a comma string', () => {
  assert.equal(mapOffProduct(hit('1', 'A'))?.brand, 'Acme');
  assert.equal(mapOffProduct({ ...hit('1', 'A'), brands: 'Foo, Bar' })?.brand, 'Foo');
  assert.equal(mapOffProduct({ ...hit('1', 'A'), brands: undefined })?.brand, 'Packaged Food');
});

test('mapOffProduct drops products with no name or no nutrition', () => {
  assert.equal(mapOffProduct({ code: '1', nutriments: {} }), null);
  assert.equal(mapOffProduct({ code: '1', product_name: 'X', nutriments: {} }), null);
});

test('search uses the newer service first', async () => {
  const urls: string[] = [];
  globalThis.fetch = (async (url: string) => {
    urls.push(String(url));
    return json({ hits: [hit('111', 'Skyr plain')] });
  }) as typeof fetch;
  const res = await searchOpenFoodFacts('skyr unique-1');
  assert.equal(res.length, 1);
  assert.equal(urls.length, 1);
  assert.match(urls[0], /search\.openfoodfacts\.org/);
});

test('search falls back to the legacy endpoint when the first service fails', async () => {
  globalThis.fetch = (async (url: string) => {
    if (String(url).includes('search.openfoodfacts.org')) return json({}, 502);
    return json({ products: [hit('222', 'Oat milk')] });
  }) as typeof fetch;
  const res = await searchOpenFoodFacts('oat milk unique-2');
  assert.equal(res[0].name, 'Oat milk');
});

test('search falls back when the first service finds nothing', async () => {
  globalThis.fetch = (async (url: string) => {
    if (String(url).includes('search.openfoodfacts.org')) return json({ hits: [] });
    return json({ products: [hit('333', 'Protein bar')] });
  }) as typeof fetch;
  const res = await searchOpenFoodFacts('protein bar unique-3');
  assert.equal(res[0].name, 'Protein bar');
});

test('repeat searches are served from the cache', async () => {
  let calls = 0;
  globalThis.fetch = (async () => {
    calls += 1;
    return json({ hits: [hit('444', 'Cached')] });
  }) as typeof fetch;
  await searchOpenFoodFacts('Cached Thing unique-4');
  await searchOpenFoodFacts('  cached   thing UNIQUE-4 ');
  assert.equal(calls, 1);
});

test('rate limiting is reported as rate_limited, never as offline', async () => {
  globalThis.fetch = (async () => json({}, 429)) as typeof fetch;
  await assert.rejects(searchOpenFoodFacts('busy unique-5'), (e: unknown) => {
    assert.ok(e instanceof OffError);
    assert.equal(e.kind, 'rate_limited');
    return true;
  });
});

test('a failed request on a device that reports online is "network", not "offline"', async () => {
  globalThis.fetch = (async () => {
    throw new TypeError('Failed to fetch');
  }) as typeof fetch;
  await assert.rejects(searchOpenFoodFacts('blocked unique-6'), (e: unknown) => {
    assert.ok(e instanceof OffError);
    assert.equal(e.kind, 'network');
    assert.doesNotMatch(e.message, /offline/i);
    return true;
  });
});

test('barcode lookup validates the code and maps results', async () => {
  await assert.rejects(lookupOpenFoodFactsBarcode('12'), (e: unknown) => {
    assert.ok(e instanceof OffError);
    assert.equal(e.kind, 'bad_barcode');
    return true;
  });
  globalThis.fetch = (async (url: string) => {
    assert.match(String(url), /3017620422003/);
    return json({ status: 1, product: hit('x', 'Spread') });
  }) as typeof fetch;
  const p = await lookupOpenFoodFactsBarcode('3017 6204-22003');
  assert.equal(p?.barcode, '3017620422003');
  globalThis.fetch = (async () => json({ status: 0 })) as typeof fetch;
  assert.equal(await lookupOpenFoodFactsBarcode('3017620422003'), null);
});
