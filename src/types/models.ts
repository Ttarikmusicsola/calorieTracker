export type FoodSource = 'rocno' | 'open_food_facts' | 'usda';

export type MealType = 'zajtrk' | 'kosilo' | 'vecerja' | 'malica';

export const MEAL_LABELS: Record<MealType, string> = {
  zajtrk: 'Zajtrk',
  kosilo: 'Kosilo',
  vecerja: 'Večerja',
  malica: 'Malica',
};

export const MEAL_ORDER: MealType[] = ['zajtrk', 'kosilo', 'vecerja', 'malica'];

export type SyncStatus = 'pending' | 'synced' | 'error';

export interface UserProfile {
  id: number;
  ime: string;
  starost: number | null;
  teza_kg: number | null;
  visina_cm: number | null;
  updated_at: string;
}

export interface FoodItem {
  id: number;
  crtna_koda: string | null;
  external_id: string | null;
  naziv: string;
  znamka: string | null;
  kcal_100g: number;
  beljakovine_100g: number;
  oh_100g: number;
  mascobe_100g: number;
  vitamin_c_100g: number | null; // mg / 100g
  zelezo_100g: number | null; // mg / 100g
  kalcij_100g: number | null; // mg / 100g
  vir: FoodSource;
  datum_shranjevanja: string; // ISO-8601
}

export type NewFoodInput = Omit<FoodItem, 'id' | 'datum_shranjevanja'> & {
  datum_shranjevanja?: string;
};

export interface DiaryEntry {
  id: number;
  uporabnik_id: number;
  zivilo_id: number;
  datum: string; // YYYY-MM-DD
  obrok: MealType;
  kolicina_g: number;
  izracunane_kcal: number;
  izracunane_b: number;
  izracunani_oh: number;
  izracunane_m: number;
  sync_status: SyncStatus;
  updated_at: string;
}

export interface DiaryEntryWithFood extends DiaryEntry {
  zivilo_naziv: string;
  zivilo_znamka: string | null;
  vitamin_c_100g: number | null;
  zelezo_100g: number | null;
  kalcij_100g: number | null;
}

export interface DailyGoals {
  id: number;
  uporabnik_id: number;
  datum: string; // YYYY-MM-DD
  ciljne_kcal: number;
  ciljne_b: number;
  ciljni_oh: number;
  ciljne_m: number;
  ciljni_vit_c: number | null;
  ciljno_zelezo: number | null;
  ciljni_kalcij: number | null;
}

export interface RecipeIngredient {
  id: number;
  recept_id: number;
  zivilo_id: number;
  kolicina_g: number;
  zivilo?: FoodItem;
}

export interface Recipe {
  id: number;
  uporabnik_id: number;
  naziv: string;
  stevilo_porcij: number;
  opis: string | null;
  sestavine: RecipeIngredient[];
}

export interface CalculatedMacros {
  kcal: number;
  beljakovine: number;
  oh: number;
  mascobe: number;
  vitamin_c: number | null;
  zelezo: number | null;
  kalcij: number | null;
}

export interface DailyTotals {
  kcal: number;
  beljakovine: number;
  oh: number;
  mascobe: number;
  vitamin_c: number;
  zelezo: number;
  kalcij: number;
  missingMicroCount: number;
  byMeal: Record<MealType, { kcal: number; beljakovine: number; oh: number; mascobe: number }>;
}

export interface DailyStatPoint {
  datum: string;
  kcal: number;
  beljakovine: number;
  oh: number;
  mascobe: number;
  ciljne_kcal: number;
}

export type FoodLookupResult =
  | { status: 'found_local'; food: FoodItem; stale?: boolean }
  | { status: 'found_api'; food: FoodItem; missingFields: string[] }
  | { status: 'not_found'; barcode: string; message: string }
  | { status: 'offline_error'; barcode: string; message: string }
  | { status: 'server_error'; barcode: string; message: string };
