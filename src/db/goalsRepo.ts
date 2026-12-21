import { getDatabase } from '@/db/database';
import { DailyGoals } from '@/types/models';

export async function getGoalsForDate(userId: number, dateISO: string): Promise<DailyGoals> {
  const db = await getDatabase();
  const goal = await db.getFirstAsync<DailyGoals>(
    `SELECT * FROM dnevni_cilji
     WHERE uporabnik_id = ? AND datum <= ?
     ORDER BY datum DESC
     LIMIT 1;`,
    [userId, dateISO]
  );

  if (goal) return goal;

  const fallback = await db.getFirstAsync<DailyGoals>(
    `SELECT * FROM dnevni_cilji
     WHERE uporabnik_id = ?
     ORDER BY datum ASC
     LIMIT 1;`,
    [userId]
  );

  if (fallback) return fallback;

  throw new Error('Dnevni cilji niso nastavljeni.');
}

export async function saveGoalsForDate(
  userId: number,
  dateISO: string,
  goals: {
    ciljne_kcal: number;
    ciljne_b: number;
    ciljni_oh: number;
    ciljne_m: number;
    ciljni_vit_c: number | null;
    ciljno_zelezo: number | null;
    ciljni_kalcij: number | null;
  }
): Promise<DailyGoals> {
  const db = await getDatabase();

  await db.runAsync(
    `INSERT INTO dnevni_cilji (
      uporabnik_id, datum, ciljne_kcal, ciljne_b, ciljni_oh, ciljne_m,
      ciljni_vit_c, ciljno_zelezo, ciljni_kalcij
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(uporabnik_id, datum) DO UPDATE SET
      ciljne_kcal = excluded.ciljne_kcal,
      ciljne_b = excluded.ciljne_b,
      ciljni_oh = excluded.ciljni_oh,
      ciljne_m = excluded.ciljne_m,
      ciljni_vit_c = excluded.ciljni_vit_c,
      ciljno_zelezo = excluded.ciljno_zelezo,
      ciljni_kalcij = excluded.ciljni_kalcij;`,
    [
      userId,
      dateISO,
      goals.ciljne_kcal,
      goals.ciljne_b,
      goals.ciljni_oh,
      goals.ciljne_m,
      goals.ciljni_vit_c,
      goals.ciljno_zelezo,
      goals.ciljni_kalcij,
    ]
  );

  return getGoalsForDate(userId, dateISO);
}
