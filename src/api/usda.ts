import { fetchJsonWithRetry, HttpRequestOptions } from '@/api/httpClient';
import { round1 } from '@/services/nutritionCalc';
import { NewFoodInput } from '@/types/models';

export interface UsdaNutrient {
  nutrientId?: number;
  nutrientName?: string;
  unitName?: string;
  value?: number;
}

export interface UsdaFoodRaw {
  fdcId: number;
  description?: string;
  brandOwner?: string;
  foodNutrients?: UsdaNutrient[];
}

interface UsdaSearchResponse {
  foods?: UsdaFoodRaw[];
}

// USDA FoodData Central standardni ID-ji hranil
const NUTRIENT_IDS = {
  ENERGY_KCAL: 1008,
  PROTEIN: 1003,
  CARBS: 1005,
  FAT: 1004,
  VITAMIN_C: 1162,
  IRON: 1089,
  CALCIUM: 1087,
} as const;

function findNutrientValue(nutrients: UsdaNutrient[], id: number): number | null {
  const found = nutrients.find((n) => n.nutrientId === id);
  if (!found || typeof found.value !== 'number' || !Number.isFinite(found.value)) {
    return null;
  }
  return round1(found.value);
}

/**
 * Normalizira posamezen zapis iz USDA FoodData Central v naš model živila (na 100 g).
 */
export function parseUsdaFoodItem(raw: UsdaFoodRaw): NewFoodInput {
  const nutrients = raw.foodNutrients ?? [];
  const kcal = findNutrientValue(nutrients, NUTRIENT_IDS.ENERGY_KCAL) ?? 0;
  const protein = findNutrientValue(nutrients, NUTRIENT_IDS.PROTEIN) ?? 0;
  const carbs = findNutrientValue(nutrients, NUTRIENT_IDS.CARBS) ?? 0;
  const fat = findNutrientValue(nutrients, NUTRIENT_IDS.FAT) ?? 0;

  return {
    crtna_koda: null,
    external_id: `usda:${raw.fdcId}`,
    naziv: raw.description?.trim() || `USDA #${raw.fdcId}`,
    znamka: raw.brandOwner?.trim() || 'USDA Osnovno',
    kcal_100g: kcal,
    beljakovine_100g: protein,
    oh_100g: carbs,
    mascobe_100g: fat,
    vitamin_c_100g: findNutrientValue(nutrients, NUTRIENT_IDS.VITAMIN_C),
    zelezo_100g: findNutrientValue(nutrients, NUTRIENT_IDS.IRON),
    kalcij_100g: findNutrientValue(nutrients, NUTRIENT_IDS.CALCIUM),
    vir: 'usda',
  };
}

export async function searchUsdaFoods(
  query: string,
  options?: HttpRequestOptions
): Promise<NewFoodInput[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const apiKey = process.env.EXPO_PUBLIC_USDA_API_KEY || 'DEMO_KEY';
  const url =
    `https://api.nal.usda.gov/fdc/v1/foods/search` +
    `?query=${encodeURIComponent(trimmed)}` +
    `&dataType=${encodeURIComponent('Foundation,SR Legacy')}` +
    `&pageSize=15` +
    `&api_key=${encodeURIComponent(apiKey)}`;

  const data = await fetchJsonWithRetry<UsdaSearchResponse>(url, options);
  const foods = data.foods ?? [];
  return foods.map(parseUsdaFoodItem);
}
