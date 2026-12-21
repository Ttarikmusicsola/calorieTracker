import { getDatabase } from '@/db/database';
import { calculateMacrosForGrams, shiftDateISO } from '@/services/nutritionCalc';
import { DailyStatPoint, DiaryEntry, DiaryEntryWithFood, FoodItem, MealType } from '@/types/models';

export async function getDiaryEntriesForDate(
  userId: number,
  dateISO: string
): Promise<DiaryEntryWithFood[]> {
  const db = await getDatabase();
  return db.getAllAsync<DiaryEntryWithFood>(
    `SELECT d.*,
            z.naziv AS zivilo_naziv,
            z.znamka AS zivilo_znamka,
            z.vitamin_c_100g,
            z.zelezo_100g,
            z.kalcij_100g
     FROM dnevnik_prehrane d
     INNER JOIN zivila z ON z.id = d.zivilo_id
     WHERE d.uporabnik_id = ? AND d.datum = ?
     ORDER BY d.id ASC;`,
    [userId, dateISO]
  );
}

export async function addDiaryEntry(
  userId: number,
  food: FoodItem,
  dateISO: string,
  meal: MealType,
  grams: number
): Promise<DiaryEntry> {
  const db = await getDatabase();
  const calc = calculateMacrosForGrams(food, grams);
  const nowISO = new Date().toISOString();

  const res = await db.runAsync(
    `INSERT INTO dnevnik_prehrane (
      uporabnik_id, zivilo_id, datum, obrok, kolicina_g,
      izracunane_kcal, izracunane_b, izracunani_oh, izracunane_m,
      sync_status, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?);`,
    [
      userId,
      food.id,
      dateISO,
      meal,
      grams,
      calc.kcal,
      calc.beljakovine,
      calc.oh,
      calc.mascobe,
      nowISO,
    ]
  );

  const created = await db.getFirstAsync<DiaryEntry>(
    'SELECT * FROM dnevnik_prehrane WHERE id = ?;',
    [res.lastInsertRowId]
  );
  if (!created) {
    throw new Error('Napaka pri dodajanju vnosa v dnevnik.');
  }
  return created;
}

export async function updateDiaryEntry(
  entryId: number,
  food: FoodItem,
  meal: MealType,
  grams: number
): Promise<void> {
  const db = await getDatabase();
  const calc = calculateMacrosForGrams(food, grams);
  const nowISO = new Date().toISOString();

  await db.runAsync(
    `UPDATE dnevnik_prehrane
     SET obrok = ?, kolicina_g = ?, izracunane_kcal = ?, izracunane_b = ?,
         izracunani_oh = ?, izracunane_m = ?, sync_status = 'pending', updated_at = ?
     WHERE id = ?;`,
    [meal, grams, calc.kcal, calc.beljakovine, calc.oh, calc.mascobe, nowISO, entryId]
  );
}

export async function deleteDiaryEntry(entryId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM dnevnik_prehrane WHERE id = ?;', [entryId]);
}

export async function getStatsForDays(
  userId: number,
  endDateISO: string,
  days: number
): Promise<DailyStatPoint[]> {
  const db = await getDatabase();
  const startDateISO = shiftDateISO(endDateISO, -(days - 1));

  const rows = await db.getAllAsync<{
    datum: string;
    kcal: number;
    beljakovine: number;
    oh: number;
    mascobe: number;
  }>(
    `SELECT datum,
            ROUND(SUM(izracunane_kcal)) AS kcal,
            ROUND(SUM(izracunane_b), 1) AS beljakovine,
            ROUND(SUM(izracunani_oh), 1) AS oh,
            ROUND(SUM(izracunane_m), 1) AS mascobe
     FROM dnevnik_prehrane
     WHERE uporabnik_id = ? AND datum >= ? AND datum <= ?
     GROUP BY datum
     ORDER BY datum ASC;`,
    [userId, startDateISO, endDateISO]
  );

  const goalRow = await db.getFirstAsync<{ ciljne_kcal: number }>(
    `SELECT ciljne_kcal FROM dnevni_cilji
     WHERE uporabnik_id = ? AND datum <= ?
     ORDER BY datum DESC LIMIT 1;`,
    [userId, endDateISO]
  );
  const defaultGoalKcal = goalRow?.ciljne_kcal ?? 2400;

  const byDate = new Map(rows.map((r) => [r.datum, r]));
  const points: DailyStatPoint[] = [];

  for (let i = 0; i < days; i++) {
    const d = shiftDateISO(startDateISO, i);
    const match = byDate.get(d);
    points.push({
      datum: d,
      kcal: match?.kcal ?? 0,
      beljakovine: match?.beljakovine ?? 0,
      oh: match?.oh ?? 0,
      mascobe: match?.mascobe ?? 0,
      ciljne_kcal: defaultGoalKcal,
    });
  }

  return points;
}

export async function getPendingSyncEntries(userId: number): Promise<DiaryEntry[]> {
  const db = await getDatabase();
  return db.getAllAsync<DiaryEntry>(
    `SELECT * FROM dnevnik_prehrane
     WHERE uporabnik_id = ? AND sync_status != 'synced'
     ORDER BY updated_at ASC;`,
    [userId]
  );
}

export async function markEntriesSynced(entryIds: number[]): Promise<void> {
  if (entryIds.length === 0) return;
  const db = await getDatabase();
  const placeholders = entryIds.map(() => '?').join(',');
  await db.runAsync(
    `UPDATE dnevnik_prehrane SET sync_status = 'synced' WHERE id IN (${placeholders});`,
    entryIds
  );
}
