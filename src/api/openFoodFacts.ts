import { ApiError, fetchJsonWithRetry, HttpRequestOptions } from '@/api/httpClient';
import { round1 } from '@/services/nutritionCalc';
import { NewFoodInput } from '@/types/models';

export interface OpenFoodFactsResponse {
  status?: number;
  code?: string;
  product?: {
    product_name?: string;
    product_name_sl?: string;
    product_name_en?: string;
    brands?: string;
    nutriments?: Record<string, unknown>;
  };
}

export interface ParsedOpenFoodFactsResult {
  food: NewFoodInput;
  missingFields: string[];
}

function toNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val.replace(',', '.'));
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function parseMicroMg(nutriments: Record<string, unknown>, baseKey: string): number | null {
  const raw = toNumber(nutriments[`${baseKey}_100g`]);
  if (raw === null || raw < 0) return null;
  const unit = String(nutriments[`${baseKey}_unit`] ?? '').toLowerCase();
  // Open Food Facts pogosto vrača vitamin-c / iron / calcium v gramih na 100 g
  if (unit === 'g') {
    return round1(raw * 1000);
  }
  if (unit === 'µg' || unit === 'ug' || unit === 'mcg') {
    return round1(raw / 1000);
  }
  return round1(raw);
}

/**
 * Čista funkcija za varno normalizacijo izdelka iz Open Food Facts.
 * Strogo ločuje kcal in kJ (če kcal manjka, pretvori kJ / 4.184) ter prepreči sesutje pri praznih poljih.
 */
export function parseOpenFoodFactsProduct(
  barcode: string,
  payload: OpenFoodFactsResponse
): ParsedOpenFoodFactsResult | null {
  if (!payload || payload.status === 0 || !payload.product) {
    return null;
  }

  const product = payload.product;
  const nutriments = product.nutriments ?? {};
  const missingFields: string[] = [];

  const naziv =
    (product.product_name_sl || product.product_name || product.product_name_en || '').trim() ||
    `Izdelek ${barcode}`;
  if (!product.product_name_sl && !product.product_name && !product.product_name_en) {
    missingFields.push('naziv');
  }

  // Varna pretvorba energije: najprej energy-kcal_100g, nato kJ -> kcal, šele nato energy_100g če je enota kcal
  let kcal = toNumber(nutriments['energy-kcal_100g']);
  if (kcal === null) {
    const kj = toNumber(nutriments['energy-kj_100g']);
    if (kj !== null) {
      kcal = round1(kj / 4.184);
    } else {
      const energyVal = toNumber(nutriments['energy_100g']);
      const energyUnit = String(nutriments['energy_unit'] ?? '').toLowerCase();
      if (energyVal !== null && energyUnit === 'kcal') {
        kcal = round1(energyVal);
      } else if (energyVal !== null && energyUnit === 'kj') {
        kcal = round1(energyVal / 4.184);
      }
    }
  }

  if (kcal === null || kcal < 0) {
    kcal = 0;
    missingFields.push('kalorije');
  } else {
    kcal = round1(kcal);
  }

  const proteinRaw = toNumber(nutriments['proteins_100g']);
  const carbsRaw = toNumber(nutriments['carbohydrates_100g']);
  const fatRaw = toNumber(nutriments['fat_100g']);

  if (proteinRaw === null) missingFields.push('beljakovine');
  if (carbsRaw === null) missingFields.push('OH');
  if (fatRaw === null) missingFields.push('maščobe');

  const vitaminC = parseMicroMg(nutriments, 'vitamin-c');
  const iron = parseMicroMg(nutriments, 'iron');
  const calcium = parseMicroMg(nutriments, 'calcium');

  return {
    food: {
      crtna_koda: barcode.trim(),
      external_id: null,
      naziv,
      znamka: product.brands?.split(',')[0]?.trim() || null,
      kcal_100g: kcal,
      beljakovine_100g: round1(proteinRaw ?? 0),
      oh_100g: round1(carbsRaw ?? 0),
      mascobe_100g: round1(fatRaw ?? 0),
      vitamin_c_100g: vitaminC,
      zelezo_100g: iron,
      kalcij_100g: calcium,
      vir: 'open_food_facts',
    },
    missingFields,
  };
}

export async function fetchOpenFoodFactsByBarcode(
  barcode: string,
  options?: HttpRequestOptions
): Promise<ParsedOpenFoodFactsResult> {
  const cleanCode = encodeURIComponent(barcode.trim());
  const url = `https://world.openfoodfacts.org/api/v2/product/${cleanCode}.json?fields=code,product_name,product_name_sl,product_name_en,brands,nutriments`;

  const data = await fetchJsonWithRetry<OpenFoodFactsResponse>(url, {
    ...options,
    headers: {
      'User-Agent': 'calorieTracker-Android/1.0 (student-expo-project)',
      ...options?.headers,
    },
  });

  const parsed = parseOpenFoodFactsProduct(barcode, data);
  if (!parsed) {
    throw new ApiError('not_found', 'Izdelka s to črtno kodo ni v bazi Open Food Facts.', 404);
  }
  return parsed;
}
