export interface OpenFoodFactsProduct {
  barcode: string;
  name: string;
  brand: string;
  servingSizeLabel?: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fibrePer100g?: number;
  sugarPer100g?: number;
  saturatedFatPer100g?: number;
  saltPer100g?: number;
}

function parseNum(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : 0;
}

function mapOffProduct(raw: Record<string, unknown>): OpenFoodFactsProduct | null {
  const nutriments = (raw.nutriments ?? {}) as Record<string, unknown>;
  const name = String(raw.product_name || raw.product_name_en || '').trim();
  if (!name) return null;

  const kcal100 =
    parseNum(nutriments['energy-kcal_100g']) ||
    (nutriments['energy_100g'] ? Math.round(parseNum(nutriments['energy_100g']) / 4.184) : 0);

  const protein100 = parseNum(nutriments['proteins_100g']);
  const carbs100 = parseNum(nutriments['carbohydrates_100g']);
  const fat100 = parseNum(nutriments['fat_100g']);

  if (kcal100 === 0 && protein100 === 0 && carbs100 === 0 && fat100 === 0) {
    return null;
  }

  return {
    barcode: String(raw.code || raw._id || ''),
    name,
    brand: String(raw.brands || '').split(',')[0].trim() || 'Packaged Food',
    servingSizeLabel: raw.serving_size ? String(raw.serving_size) : undefined,
    caloriesPer100g: Math.round(kcal100),
    proteinPer100g: protein100,
    carbsPer100g: carbs100,
    fatPer100g: fat100,
    fibrePer100g: nutriments['fiber_100g'] != null ? parseNum(nutriments['fiber_100g']) : undefined,
    sugarPer100g: nutriments['sugars_100g'] != null ? parseNum(nutriments['sugars_100g']) : undefined,
    saturatedFatPer100g:
      nutriments['saturated-fat_100g'] != null ? parseNum(nutriments['saturated-fat_100g']) : undefined,
    saltPer100g: nutriments['salt_100g'] != null ? Math.round(Number(nutriments['salt_100g']) * 100) / 100 : undefined,
  };
}

const OFF_FIELDS = 'code,product_name,product_name_en,brands,serving_size,nutriments';

async function fetchJson(url: string, timeoutMs: number): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Open Food Facts returned ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Search packaged foods. Tries the fast Open Food Facts search service first and falls
 * back to the classic search, so a hiccup on one of them does not look like "offline".
 */
export async function searchOpenFoodFacts(query: string): Promise<OpenFoodFactsProduct[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const q = encodeURIComponent(trimmed);
  const attempts: Array<() => Promise<Record<string, unknown>[]>> = [
    async () => {
      const data = (await fetchJson(
        `https://search.openfoodfacts.org/search?q=${q}&page_size=20&fields=${OFF_FIELDS}`,
        8000,
      )) as { hits?: Record<string, unknown>[] };
      return data.hits ?? [];
    },
    async () => {
      const data = (await fetchJson(
        `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=20&fields=${OFF_FIELDS}`,
        10000,
      )) as { products?: Record<string, unknown>[] };
      return data.products ?? [];
    },
  ];

  let lastError: unknown = null;
  for (const attempt of attempts) {
    try {
      const raw = await attempt();
      const mapped = raw.map(mapOffProduct).filter((p): p is OpenFoodFactsProduct => p !== null);
      if (mapped.length > 0) return mapped;
      lastError = null; // reachable but nothing found: still try the other service
    } catch (err) {
      lastError = err;
    }
  }
  if (lastError) throw lastError instanceof Error ? lastError : new Error('Open Food Facts is unreachable');
  return [];
}

export async function lookupOpenFoodFactsBarcode(
  barcode: string,
): Promise<OpenFoodFactsProduct | null> {
  const clean = barcode.replace(/\s+/g, '');
  if (!/^\d{6,14}$/.test(clean)) {
    throw new Error('Enter a valid 6–14 digit barcode (EAN/UPC).');
  }
  const url = `https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=code,product_name,product_name_en,brands,serving_size,nutriments`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Open Food Facts returned ${res.status}`);
  }
  const data = (await res.json()) as { status?: number; product?: Record<string, unknown> };
  if (data.status !== 1 || !data.product) {
    return null;
  }
  return mapOffProduct({ ...data.product, code: clean });
}
