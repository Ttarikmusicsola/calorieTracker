import { ApiError } from '@/api/httpClient';
import { fetchOpenFoodFactsByBarcode } from '@/api/openFoodFacts';
import { searchUsdaFoods } from '@/api/usda';
import { getFoodByBarcode, upsertFoodFromApi } from '@/db/foodRepo';
import { isCacheFresh } from '@/services/nutritionCalc';
import { FoodItem, FoodLookupResult, NewFoodInput } from '@/types/models';

export interface LookupDeps {
  getLocalByBarcode?: (barcode: string) => Promise<FoodItem | null>;
  saveToLocal?: (input: NewFoodInput) => Promise<FoodItem>;
  fetchFromOpenFoodFacts?: typeof fetchOpenFoodFactsByBarcode;
  now?: () => Date;
  cacheMaxAgeDays?: number;
}

/**
 * Orkestrira iskanje po črtni kodi:
 * 1. Najprej preveri SQLite bazo (če zapis ni starejši od 30 dni, ne kliče API-ja).
 * 2. Če zapisa ni ali je zastarel, kliče Open Food Facts API in shrani v SQLite.
 * 3. Pri napaki povezave ali strežnika uporabi morebiten starejši lokalni zapis ali ponudi ročni vnos.
 */
export async function lookupFoodByBarcode(
  barcode: string,
  deps: LookupDeps = {}
): Promise<FoodLookupResult> {
  const cleanBarcode = barcode.trim();
  const getLocal = deps.getLocalByBarcode ?? getFoodByBarcode;
  const saveLocal = deps.saveToLocal ?? upsertFoodFromApi;
  const fetchApi = deps.fetchFromOpenFoodFacts ?? fetchOpenFoodFactsByBarcode;
  const now = deps.now ? deps.now() : new Date();
  const maxAgeDays = deps.cacheMaxAgeDays ?? 30;

  const existing = await getLocal(cleanBarcode);

  // Ročni zapisi ali sveži API zapisi (<= 30 dni) se uporabijo neposredno brez klica API
  if (
    existing &&
    (existing.vir === 'rocno' || isCacheFresh(existing.datum_shranjevanja, now, maxAgeDays))
  ) {
    return { status: 'found_local', food: existing, stale: false };
  }

  try {
    const apiResult = await fetchApi(cleanBarcode);
    const saved = await saveLocal({
      ...apiResult.food,
      datum_shranjevanja: now.toISOString(),
    });
    return {
      status: 'found_api',
      food: saved,
      missingFields: apiResult.missingFields,
    };
  } catch (err: unknown) {
    if (err instanceof ApiError && err.kind === 'not_found') {
      return {
        status: 'not_found',
        barcode: cleanBarcode,
        message: 'Črtne kode ni v bazi Open Food Facts. Izdelek lahko vneseš ročno.',
      };
    }

    // Če ni interneta ali strežnik vrne napako, a imamo starejši lokalni zapis, ga vseeno uporabimo
    if (existing) {
      return { status: 'found_local', food: existing, stale: true };
    }

    if (err instanceof ApiError && err.kind === 'server') {
      return {
        status: 'server_error',
        barcode: cleanBarcode,
        message:
          'Strežnik Open Food Facts trenutno ne odgovarja (poskusili smo znova). Uporabi ročni vnos.',
      };
    }

    return {
      status: 'offline_error',
      barcode: cleanBarcode,
      message: 'Brez internetne povezave in izdelka ni v lokalni bazi. Uporabi ročni vnos.',
    };
  }
}

export async function searchUsdaBasicFoods(query: string): Promise<NewFoodInput[]> {
  return searchUsdaFoods(query);
}

export async function cacheUsdaFoodSelection(food: NewFoodInput): Promise<FoodItem> {
  return upsertFoodFromApi({
    ...food,
    datum_shranjevanja: new Date().toISOString(),
  });
}
