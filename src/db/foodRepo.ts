import { getDatabase } from '@/db/database';
import { FoodItem, NewFoodInput } from '@/types/models';

export async function getFoodById(id: number): Promise<FoodItem | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<FoodItem>('SELECT * FROM zivila WHERE id = ?;', [id]);
  return row ?? null;
}

export async function getFoodByBarcode(barcode: string): Promise<FoodItem | null> {
  const db = await getDatabase();
  const trimmed = barcode.trim();
  if (!trimmed) return null;
  const row = await db.getFirstAsync<FoodItem>('SELECT * FROM zivila WHERE crtna_koda = ?;', [
    trimmed,
  ]);
  return row ?? null;
}

export async function getFoodByExternalId(externalId: string): Promise<FoodItem | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<FoodItem>('SELECT * FROM zivila WHERE external_id = ?;', [
    externalId,
  ]);
  return row ?? null;
}

export async function searchLocalFoods(query: string, limit = 40): Promise<FoodItem[]> {
  const db = await getDatabase();
  const q = query.trim();
  if (!q) {
    return db.getAllAsync<FoodItem>(
      'SELECT * FROM zivila ORDER BY datum_shranjevanja DESC, naziv ASC LIMIT ?;',
      [limit]
    );
  }
  const like = `%${q}%`;
  return db.getAllAsync<FoodItem>(
    `SELECT * FROM zivila
     WHERE naziv LIKE ? COLLATE NOCASE
        OR znamka LIKE ? COLLATE NOCASE
        OR crtna_koda = ?
     ORDER BY
       CASE WHEN crtna_koda = ? THEN 0 WHEN naziv LIKE ? COLLATE NOCASE THEN 1 ELSE 2 END,
       naziv ASC
     LIMIT ?;`,
    [like, like, q, q, `${q}%`, limit]
  );
}

export async function createManualFood(input: NewFoodInput): Promise<FoodItem> {
  const db = await getDatabase();
  const nowISO = input.datum_shranjevanja ?? new Date().toISOString();
  const cleanBarcode = input.crtna_koda?.trim() || null;

  if (cleanBarcode) {
    const existing = await getFoodByBarcode(cleanBarcode);
    if (existing) {
      await db.runAsync(
        `UPDATE zivila
         SET naziv = ?, znamka = ?, kcal_100g = ?, beljakovine_100g = ?, oh_100g = ?,
             mascobe_100g = ?, vitamin_c_100g = ?, zelezo_100g = ?, kalcij_100g = ?,
             vir = ?, datum_shranjevanja = ?
         WHERE id = ?;`,
        [
          input.naziv.trim(),
          input.znamka?.trim() || null,
          input.kcal_100g,
          input.beljakovine_100g,
          input.oh_100g,
          input.mascobe_100g,
          input.vitamin_c_100g,
          input.zelezo_100g,
          input.kalcij_100g,
          input.vir,
          nowISO,
          existing.id,
        ]
      );
      const updated = await getFoodById(existing.id);
      if (!updated) throw new Error('Napaka pri posodabljanju živila.');
      return updated;
    }
  }

  const res = await db.runAsync(
    `INSERT INTO zivila (
      crtna_koda, external_id, naziv, znamka, kcal_100g, beljakovine_100g, oh_100g,
      mascobe_100g, vitamin_c_100g, zelezo_100g, kalcij_100g, vir, datum_shranjevanja
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      cleanBarcode,
      input.external_id ?? null,
      input.naziv.trim(),
      input.znamka?.trim() || null,
      input.kcal_100g,
      input.beljakovine_100g,
      input.oh_100g,
      input.mascobe_100g,
      input.vitamin_c_100g,
      input.zelezo_100g,
      input.kalcij_100g,
      input.vir,
      nowISO,
    ]
  );

  const created = await getFoodById(res.lastInsertRowId);
  if (!created) throw new Error('Napaka pri shranjevanju živila.');
  return created;
}

export async function upsertFoodFromApi(input: NewFoodInput): Promise<FoodItem> {
  const db = await getDatabase();
  const nowISO = input.datum_shranjevanja ?? new Date().toISOString();

  if (input.crtna_koda) {
    const existing = await getFoodByBarcode(input.crtna_koda);
    if (existing) {
      await db.runAsync(
        `UPDATE zivila
         SET naziv = ?, znamka = ?, kcal_100g = ?, beljakovine_100g = ?, oh_100g = ?,
             mascobe_100g = ?, vitamin_c_100g = ?, zelezo_100g = ?, kalcij_100g = ?,
             vir = ?, datum_shranjevanja = ?
         WHERE id = ?;`,
        [
          input.naziv,
          input.znamka,
          input.kcal_100g,
          input.beljakovine_100g,
          input.oh_100g,
          input.mascobe_100g,
          input.vitamin_c_100g,
          input.zelezo_100g,
          input.kalcij_100g,
          input.vir,
          nowISO,
          existing.id,
        ]
      );
      const refreshed = await getFoodById(existing.id);
      if (!refreshed) throw new Error('Osvežitev živila v predpomnilniku ni uspela.');
      return refreshed;
    }
  }

  if (input.external_id) {
    const existingExternal = await getFoodByExternalId(input.external_id);
    if (existingExternal) {
      await db.runAsync(
        `UPDATE zivila
         SET naziv = ?, znamka = ?, kcal_100g = ?, beljakovine_100g = ?, oh_100g = ?,
             mascobe_100g = ?, vitamin_c_100g = ?, zelezo_100g = ?, kalcij_100g = ?,
             datum_shranjevanja = ?
         WHERE id = ?;`,
        [
          input.naziv,
          input.znamka,
          input.kcal_100g,
          input.beljakovine_100g,
          input.oh_100g,
          input.mascobe_100g,
          input.vitamin_c_100g,
          input.zelezo_100g,
          input.kalcij_100g,
          nowISO,
          existingExternal.id,
        ]
      );
      const refreshed = await getFoodById(existingExternal.id);
      if (!refreshed) throw new Error('Osvežitev USDA živila ni uspela.');
      return refreshed;
    }
  }

  return createManualFood({ ...input, datum_shranjevanja: nowISO });
}
