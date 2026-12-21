import { getDatabase } from '@/db/database';
import { UserProfile } from '@/types/models';

export async function getDefaultUser(): Promise<UserProfile> {
  const db = await getDatabase();
  const user = await db.getFirstAsync<UserProfile>(
    'SELECT * FROM uporabniki ORDER BY id ASC LIMIT 1;'
  );
  if (!user) {
    throw new Error('Privzeti uporabnik ni bil najden v lokalni bazi.');
  }
  return user;
}

export async function updateUserProfile(
  id: number,
  updates: Pick<UserProfile, 'ime' | 'starost' | 'teza_kg' | 'visina_cm'>
): Promise<UserProfile> {
  const db = await getDatabase();
  const nowISO = new Date().toISOString();
  await db.runAsync(
    `UPDATE uporabniki
     SET ime = ?, starost = ?, teza_kg = ?, visina_cm = ?, updated_at = ?
     WHERE id = ?;`,
    [updates.ime.trim(), updates.starost, updates.teza_kg, updates.visina_cm, nowISO, id]
  );
  const updated = await db.getFirstAsync<UserProfile>('SELECT * FROM uporabniki WHERE id = ?;', [
    id,
  ]);
  if (!updated) {
    throw new Error('Posodobitev profila ni uspela.');
  }
  return updated;
}
