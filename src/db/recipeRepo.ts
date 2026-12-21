import { getDatabase } from '@/db/database';
import { addDiaryEntry } from '@/db/diaryRepo';
import { FoodItem, MealType, Recipe, RecipeIngredient } from '@/types/models';

export async function listRecipes(userId: number): Promise<Recipe[]> {
  const db = await getDatabase();
  const recipes = await db.getAllAsync<{
    id: number;
    uporabnik_id: number;
    naziv: string;
    stevilo_porcij: number;
    opis: string | null;
  }>('SELECT * FROM recepti WHERE uporabnik_id = ? ORDER BY id DESC;', [userId]);

  const result: Recipe[] = [];
  for (const r of recipes) {
    const ingRows = await db.getAllAsync<
      RecipeIngredient & {
        f_id: number;
        f_crtna_koda: string | null;
        f_external_id: string | null;
        f_naziv: string;
        f_znamka: string | null;
        f_kcal_100g: number;
        f_beljakovine_100g: number;
        f_oh_100g: number;
        f_mascobe_100g: number;
        f_vitamin_c_100g: number | null;
        f_zelezo_100g: number | null;
        f_kalcij_100g: number | null;
        f_vir: FoodItem['vir'];
        f_datum_shranjevanja: string;
      }
    >(
      `SELECT rs.id, rs.recept_id, rs.zivilo_id, rs.kolicina_g,
              z.id AS f_id, z.crtna_koda AS f_crtna_koda, z.external_id AS f_external_id,
              z.naziv AS f_naziv, z.znamka AS f_znamka, z.kcal_100g AS f_kcal_100g,
              z.beljakovine_100g AS f_beljakovine_100g, z.oh_100g AS f_oh_100g,
              z.mascobe_100g AS f_mascobe_100g, z.vitamin_c_100g AS f_vitamin_c_100g,
              z.zelezo_100g AS f_zelezo_100g, z.kalcij_100g AS f_kalcij_100g,
              z.vir AS f_vir, z.datum_shranjevanja AS f_datum_shranjevanja
       FROM recept_sestavine rs
       INNER JOIN zivila z ON z.id = rs.zivilo_id
       WHERE rs.recept_id = ?;`,
      [r.id]
    );

    const sestavine: RecipeIngredient[] = ingRows.map((row) => ({
      id: row.id,
      recept_id: row.recept_id,
      zivilo_id: row.zivilo_id,
      kolicina_g: row.kolicina_g,
      zivilo: {
        id: row.f_id,
        crtna_koda: row.f_crtna_koda,
        external_id: row.f_external_id,
        naziv: row.f_naziv,
        znamka: row.f_znamka,
        kcal_100g: row.f_kcal_100g,
        beljakovine_100g: row.f_beljakovine_100g,
        oh_100g: row.f_oh_100g,
        mascobe_100g: row.f_mascobe_100g,
        vitamin_c_100g: row.f_vitamin_c_100g,
        zelezo_100g: row.f_zelezo_100g,
        kalcij_100g: row.f_kalcij_100g,
        vir: row.f_vir,
        datum_shranjevanja: row.f_datum_shranjevanja,
      },
    }));

    result.push({ ...r, sestavine });
  }

  return result;
}

export async function createRecipe(
  userId: number,
  naziv: string,
  steviloPorcij: number,
  opis: string | null,
  ingredients: { zivilo_id: number; kolicina_g: number }[]
): Promise<number> {
  const db = await getDatabase();
  const res = await db.runAsync(
    `INSERT INTO recepti (uporabnik_id, naziv, stevilo_porcij, opis) VALUES (?, ?, ?, ?);`,
    [userId, naziv.trim(), Math.max(0.5, steviloPorcij), opis?.trim() || null]
  );
  const recipeId = res.lastInsertRowId;

  for (const ing of ingredients) {
    await db.runAsync(
      `INSERT INTO recept_sestavine (recept_id, zivilo_id, kolicina_g) VALUES (?, ?, ?);`,
      [recipeId, ing.zivilo_id, ing.kolicina_g]
    );
  }
  return recipeId;
}

export async function deleteRecipe(recipeId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM recepti WHERE id = ?;', [recipeId]);
}

export async function addRecipeToDiary(
  userId: number,
  recipe: Recipe,
  portions: number,
  dateISO: string,
  meal: MealType
): Promise<void> {
  const ratio = portions / Math.max(0.1, recipe.stevilo_porcij);
  for (const ing of recipe.sestavine) {
    if (!ing.zivilo) continue;
    const grams = Math.round(ing.kolicina_g * ratio * 10) / 10;
    if (grams > 0) {
      await addDiaryEntry(userId, ing.zivilo, dateISO, meal, grams);
    }
  }
}
