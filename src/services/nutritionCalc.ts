import { CalculatedMacros, DailyTotals, DiaryEntryWithFood, MealType } from '@/types/models';

export interface Per100gNutrients {
  kcal_100g: number;
  beljakovine_100g: number;
  oh_100g: number;
  mascobe_100g: number;
  vitamin_c_100g?: number | null;
  zelezo_100g?: number | null;
  kalcij_100g?: number | null;
}

/**
 * Zaokroži število na eno decimalko in prepreči NaN/Infinity ter negativne vrednosti.
 */
export function round1(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.round(value * 10) / 10;
}

/**
 * Preračuna kalorije, makrohranila in opcijska mikrohranila za dano količino v gramih.
 */
export function calculateMacrosForGrams(
  nutrients: Per100gNutrients,
  grams: number
): CalculatedMacros {
  const safeGrams = Number.isFinite(grams) && grams > 0 ? grams : 0;
  const factor = safeGrams / 100;

  return {
    kcal: Math.round(round1(nutrients.kcal_100g * factor)),
    beljakovine: round1(nutrients.beljakovine_100g * factor),
    oh: round1(nutrients.oh_100g * factor),
    mascobe: round1(nutrients.mascobe_100g * factor),
    vitamin_c: nutrients.vitamin_c_100g != null ? round1(nutrients.vitamin_c_100g * factor) : null,
    zelezo: nutrients.zelezo_100g != null ? round1(nutrients.zelezo_100g * factor) : null,
    kalcij: nutrients.kalcij_100g != null ? round1(nutrients.kalcij_100g * factor) : null,
  };
}

/**
 * Sešteje kalorije, makre in mikrohranila za seznam vnosov v dnevniku, vključno z razdelitvijo po obrokih.
 */
export function calculateDailyTotals(entries: DiaryEntryWithFood[]): DailyTotals {
  const byMeal: DailyTotals['byMeal'] = {
    zajtrk: { kcal: 0, beljakovine: 0, oh: 0, mascobe: 0 },
    kosilo: { kcal: 0, beljakovine: 0, oh: 0, mascobe: 0 },
    vecerja: { kcal: 0, beljakovine: 0, oh: 0, mascobe: 0 },
    malica: { kcal: 0, beljakovine: 0, oh: 0, mascobe: 0 },
  };

  let kcal = 0;
  let beljakovine = 0;
  let oh = 0;
  let mascobe = 0;
  let vitamin_c = 0;
  let zelezo = 0;
  let kalcij = 0;
  let missingMicroCount = 0;

  for (const entry of entries) {
    const safeKcal = Number.isFinite(entry.izracunane_kcal) ? entry.izracunane_kcal : 0;
    const safeB = Number.isFinite(entry.izracunane_b) ? entry.izracunane_b : 0;
    const safeOh = Number.isFinite(entry.izracunani_oh) ? entry.izracunani_oh : 0;
    const safeM = Number.isFinite(entry.izracunane_m) ? entry.izracunane_m : 0;

    kcal += safeKcal;
    beljakovine += safeB;
    oh += safeOh;
    mascobe += safeM;

    const meal: MealType = entry.obrok;
    if (byMeal[meal]) {
      byMeal[meal].kcal += safeKcal;
      byMeal[meal].beljakovine += safeB;
      byMeal[meal].oh += safeOh;
      byMeal[meal].mascobe += safeM;
    }

    const factor =
      (Number.isFinite(entry.kolicina_g) && entry.kolicina_g > 0 ? entry.kolicina_g : 0) / 100;
    const hasAnyMicro =
      entry.vitamin_c_100g != null || entry.zelezo_100g != null || entry.kalcij_100g != null;

    if (!hasAnyMicro) {
      missingMicroCount += 1;
    } else {
      if (entry.vitamin_c_100g != null) vitamin_c += entry.vitamin_c_100g * factor;
      if (entry.zelezo_100g != null) zelezo += entry.zelezo_100g * factor;
      if (entry.kalcij_100g != null) kalcij += entry.kalcij_100g * factor;
    }
  }

  for (const meal of Object.keys(byMeal) as MealType[]) {
    byMeal[meal] = {
      kcal: Math.round(byMeal[meal].kcal),
      beljakovine: round1(byMeal[meal].beljakovine),
      oh: round1(byMeal[meal].oh),
      mascobe: round1(byMeal[meal].mascobe),
    };
  }

  return {
    kcal: Math.round(kcal),
    beljakovine: round1(beljakovine),
    oh: round1(oh),
    mascobe: round1(mascobe),
    vitamin_c: round1(vitamin_c),
    zelezo: round1(zelezo),
    kalcij: round1(kalcij),
    missingMicroCount,
    byMeal,
  };
}

/**
 * Izračuna odstotek napredka (0..100+); varno prepreči deljenje z 0.
 */
export function calculateProgressRatio(current: number, target: number): number {
  if (!Number.isFinite(target) || target <= 0) {
    return 0;
  }
  if (!Number.isFinite(current) || current <= 0) {
    return 0;
  }
  return current / target;
}

/**
 * Pretvori Date v lokalni zapis YYYY-MM-DD.
 */
export function formatDateISO(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Premakne datum oblike YYYY-MM-DD za podano število dni (+1 / -1).
 */
export function shiftDateISO(dateISO: string, deltaDays: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return formatDateISO(dt);
}

/**
 * Lep slovenski zapis datuma (npr. "Danes, 21. dec" ali "Včeraj, 20. dec").
 */
export function formatDateSlovenian(dateISO: string, todayISO: string = formatDateISO()): string {
  const months = [
    'jan',
    'feb',
    'mar',
    'apr',
    'maj',
    'jun',
    'jul',
    'avg',
    'sep',
    'okt',
    'nov',
    'dec',
  ];
  const [, m, d] = dateISO.split('-').map(Number);
  const shortDate = `${d}. ${months[(m || 1) - 1] ?? ''}`;

  if (dateISO === todayISO) return `Danes, ${shortDate}`;
  if (dateISO === shiftDateISO(todayISO, -1)) return `Včeraj, ${shortDate}`;
  if (dateISO === shiftDateISO(todayISO, 1)) return `Jutri, ${shortDate}`;
  return shortDate;
}

/**
 * Preveri, ali je zapis v predpomnilniku še veljaven (<= maxAgeDays dni).
 */
export function isCacheFresh(savedAtISO: string, now: Date = new Date(), maxAgeDays = 30): boolean {
  const savedMs = Date.parse(savedAtISO);
  if (Number.isNaN(savedMs)) {
    return false;
  }
  const diffMs = now.getTime() - savedMs;
  const maxMs = maxAgeDays * 24 * 60 * 60 * 1000;
  return diffMs >= 0 && diffMs <= maxMs;
}
