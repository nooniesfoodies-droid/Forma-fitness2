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

export async function searchOpenFoodFacts(query: string): Promise<OpenFoodFactsProduct[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
    trimmed,
  )}&search_simple=1&action=process&json=1&page_size=12&fields=code,product_name,product_name_en,brands,serving_size,nutriments`;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  let res: Response;
  try {
    res = await fetch(url, { signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    throw new Error(`Open Food Facts returned ${res.status}`);
  }
  const data = (await res.json()) as { products?: Record<string, unknown>[] };
  const products = data.products ?? [];
  return products.map(mapOffProduct).filter((p): p is OpenFoodFactsProduct => p !== null);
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
