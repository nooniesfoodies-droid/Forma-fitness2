export interface OpenFoodFactsProduct {
  barcode: string;
  name: string;
  brand: string;
  servingSizeLabel?: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
}

/**
 * Why a lookup failed. Callers show a different message for each, so the app only
 * says "you are offline" when the device really has no connection.
 */
export type OffErrorKind =
  | 'offline' // the browser reports no connection AND the request failed
  | 'timeout' // no answer in time (slow or flaky connection)
  | 'rate_limited' // Open Food Facts asked us to slow down (HTTP 429/503)
  | 'server' // Open Food Facts had a problem (HTTP 5xx)
  | 'network' // request failed although the device looks online (blocked, VPN, DNS, CORS…)
  | 'bad_barcode'
  | 'bad_response';

export class OffError extends Error {
  readonly kind: OffErrorKind;
  constructor(kind: OffErrorKind, message: string) {
    super(message);
    this.name = 'OffError';
    this.kind = kind;
  }
}

export function describeOffError(err: unknown): string {
  if (err instanceof OffError) return err.message;
  return 'Open Food Facts search failed. Try again, or use the offline food list or manual entry.';
}

const SEARCH_FIELDS = 'code,product_name,product_name_en,brands,serving_size,nutriments';
const REQUEST_TIMEOUT_MS = 9000;
const SEARCH_CACHE_TTL_MS = 10 * 60 * 1000;
const SEARCH_CACHE_MAX = 40;

function parseNum(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : 0;
}

function brandOf(raw: unknown): string {
  const first = Array.isArray(raw) ? raw[0] : String(raw ?? '').split(',')[0];
  return String(first ?? '').trim() || 'Packaged Food';
}

export function mapOffProduct(raw: Record<string, unknown>): OpenFoodFactsProduct | null {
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
    brand: brandOf(raw.brands),
    servingSizeLabel: raw.serving_size ? String(raw.serving_size) : undefined,
    caloriesPer100g: Math.round(kcal100),
    proteinPer100g: protein100,
    carbsPer100g: carbs100,
    fatPer100g: fat100,
  };
}

function deviceLooksOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

/** fetch() with a timeout, turning every failure into an OffError with an honest reason. */
async function fetchJson(url: string, timeoutMs = REQUEST_TIMEOUT_MS): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
  } catch (err) {
    if (controller.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      throw new OffError(
        'timeout',
        'Open Food Facts took too long to answer. Check your signal and try again.',
      );
    }
    if (deviceLooksOffline()) {
      throw new OffError(
        'offline',
        'No internet connection. Use the offline food list, or try again when you are back online.',
      );
    }
    throw new OffError(
      'network',
      'Could not reach Open Food Facts, although your device appears to be online. This is usually a brief outage, a VPN/ad-blocker, or a weak signal. Try again in a moment.',
    );
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 429 || res.status === 503) {
    throw new OffError(
      'rate_limited',
      'Open Food Facts is busy or limiting searches right now. Wait a few seconds and try again.',
    );
  }
  if (res.status >= 500) {
    throw new OffError('server', `Open Food Facts is having problems (error ${res.status}). Try again shortly.`);
  }
  if (!res.ok) {
    throw new OffError('bad_response', `Open Food Facts returned an unexpected answer (${res.status}).`);
  }
  try {
    return await res.json();
  } catch {
    throw new OffError('bad_response', 'Open Food Facts sent an answer the app could not read.');
  }
}

/** Retry once for failures that are usually momentary. */
async function fetchJsonWithRetry(url: string): Promise<unknown> {
  try {
    return await fetchJson(url);
  } catch (err) {
    if (err instanceof OffError && (err.kind === 'timeout' || err.kind === 'network' || err.kind === 'server')) {
      await new Promise((r) => setTimeout(r, 700));
      return fetchJson(url);
    }
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Text search
// ---------------------------------------------------------------------------

const searchCache = new Map<string, { at: number; items: OpenFoodFactsProduct[] }>();

function cacheKey(query: string, pageSize: number): string {
  return `${pageSize}:${query.trim().toLowerCase().replace(/\s+/g, ' ')}`;
}

function readCache(key: string): OpenFoodFactsProduct[] | null {
  const hit = searchCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > SEARCH_CACHE_TTL_MS) {
    searchCache.delete(key);
    return null;
  }
  return hit.items;
}

function writeCache(key: string, items: OpenFoodFactsProduct[]): void {
  if (searchCache.size >= SEARCH_CACHE_MAX) {
    const oldest = searchCache.keys().next().value;
    if (oldest !== undefined) searchCache.delete(oldest);
  }
  searchCache.set(key, { at: Date.now(), items });
}

function dedupe(items: OpenFoodFactsProduct[]): OpenFoodFactsProduct[] {
  const seen = new Set<string>();
  return items.filter((p) => {
    const key = p.barcode || `${p.name}|${p.brand}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Newer full-text search service (search.openfoodfacts.org). Fast, and not rate-limited as tightly. */
async function searchViaSearchALicious(query: string, pageSize: number): Promise<OpenFoodFactsProduct[]> {
  const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(
    query,
  )}&page_size=${pageSize}&fields=${SEARCH_FIELDS}`;
  const data = (await fetchJsonWithRetry(url)) as { hits?: Record<string, unknown>[] };
  if (!Array.isArray(data?.hits)) {
    throw new OffError('bad_response', 'Open Food Facts sent an answer the app could not read.');
  }
  return data.hits.map(mapOffProduct).filter((p): p is OpenFoodFactsProduct => p !== null);
}

/** Original search endpoint. Slower and limited to roughly 10 searches/minute, so it is the fallback. */
async function searchViaLegacy(query: string, pageSize: number): Promise<OpenFoodFactsProduct[]> {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
    query,
  )}&search_simple=1&action=process&json=1&page_size=${pageSize}&fields=${SEARCH_FIELDS}`;
  const data = (await fetchJsonWithRetry(url)) as { products?: Record<string, unknown>[] };
  const products = data?.products ?? [];
  return products.map(mapOffProduct).filter((p): p is OpenFoodFactsProduct => p !== null);
}

export async function searchOpenFoodFacts(query: string, pageSize = 20): Promise<OpenFoodFactsProduct[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const key = cacheKey(trimmed, pageSize);
  const cached = readCache(key);
  if (cached) return cached;

  let items: OpenFoodFactsProduct[];
  let primaryError: unknown = null;
  try {
    items = await searchViaSearchALicious(trimmed, pageSize);
  } catch (err) {
    primaryError = err;
    items = [];
  }

  // Use the second service when the first one failed OR found nothing usable.
  if (primaryError || items.length === 0) {
    try {
      items = dedupe([...items, ...(await searchViaLegacy(trimmed, pageSize))]);
    } catch (fallbackErr) {
      if (items.length === 0) {
        // Both failed: report the more informative of the two errors.
        throw primaryError instanceof OffError && primaryError.kind === 'offline' ? primaryError : fallbackErr;
      }
    }
  }

  writeCache(key, items);
  return items;
}

// ---------------------------------------------------------------------------
// Barcode
// ---------------------------------------------------------------------------

export async function lookupOpenFoodFactsBarcode(
  barcode: string,
): Promise<OpenFoodFactsProduct | null> {
  const clean = barcode.replace(/[\s-]+/g, '');
  if (!/^\d{6,14}$/.test(clean)) {
    throw new OffError('bad_barcode', 'Enter a valid 6–14 digit barcode (EAN/UPC).');
  }
  const url = `https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=${SEARCH_FIELDS}`;
  const data = (await fetchJsonWithRetry(url)) as { status?: number; product?: Record<string, unknown> };
  if (data.status !== 1 || !data.product) {
    return null;
  }
  return mapOffProduct({ ...data.product, code: clean });
}
