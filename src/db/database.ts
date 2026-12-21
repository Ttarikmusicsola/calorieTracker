import * as SQLite from 'expo-sqlite';
import { formatDateISO } from '@/services/nutritionCalc';

const DB_NAME = 'calorietracker.db';
const SCHEMA_VERSION = 1;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let initialized = false;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME);
  }
  const db = await dbPromise;
  if (!initialized) {
    await initDatabase(db);
    initialized = true;
  }
  return db;
}

export async function initDatabase(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
  `);

  const versionRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion < SCHEMA_VERSION) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS uporabniki (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ime TEXT NOT NULL,
        starost INTEGER,
        teza_kg REAL,
        visina_cm REAL,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS zivila (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        crtna_koda TEXT UNIQUE,
        external_id TEXT,
        naziv TEXT NOT NULL,
        znamka TEXT,
        kcal_100g REAL NOT NULL,
        beljakovine_100g REAL NOT NULL DEFAULT 0,
        oh_100g REAL NOT NULL DEFAULT 0,
        mascobe_100g REAL NOT NULL DEFAULT 0,
        vitamin_c_100g REAL,
        zelezo_100g REAL,
        kalcij_100g REAL,
        vir TEXT NOT NULL CHECK (vir IN ('rocno', 'open_food_facts', 'usda')),
        datum_shranjevanja TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS dnevnik_prehrane (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uporabnik_id INTEGER NOT NULL,
        zivilo_id INTEGER NOT NULL,
        datum TEXT NOT NULL,
        obrok TEXT NOT NULL CHECK (obrok IN ('zajtrk', 'kosilo', 'vecerja', 'malica')),
        kolicina_g REAL NOT NULL CHECK (kolicina_g > 0),
        izracunane_kcal REAL NOT NULL,
        izracunane_b REAL NOT NULL,
        izracunani_oh REAL NOT NULL,
        izracunane_m REAL NOT NULL,
        sync_status TEXT NOT NULL DEFAULT 'pending',
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (uporabnik_id) REFERENCES uporabniki(id) ON DELETE CASCADE,
        FOREIGN KEY (zivilo_id) REFERENCES zivila(id) ON DELETE RESTRICT
      );

      CREATE TABLE IF NOT EXISTS dnevni_cilji (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uporabnik_id INTEGER NOT NULL,
        datum TEXT NOT NULL,
        ciljne_kcal REAL NOT NULL,
        ciljne_b REAL NOT NULL,
        ciljni_oh REAL NOT NULL,
        ciljne_m REAL NOT NULL,
        ciljni_vit_c REAL,
        ciljno_zelezo REAL,
        ciljni_kalcij REAL,
        UNIQUE (uporabnik_id, datum),
        FOREIGN KEY (uporabnik_id) REFERENCES uporabniki(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS recepti (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uporabnik_id INTEGER NOT NULL,
        naziv TEXT NOT NULL,
        stevilo_porcij REAL NOT NULL DEFAULT 1,
        opis TEXT,
        FOREIGN KEY (uporabnik_id) REFERENCES uporabniki(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS recept_sestavine (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        recept_id INTEGER NOT NULL,
        zivilo_id INTEGER NOT NULL,
        kolicina_g REAL NOT NULL CHECK (kolicina_g > 0),
        FOREIGN KEY (recept_id) REFERENCES recepti(id) ON DELETE CASCADE,
        FOREIGN KEY (zivilo_id) REFERENCES zivila(id) ON DELETE RESTRICT
      );

      CREATE INDEX IF NOT EXISTS idx_zivila_crtna_koda ON zivila(crtna_koda);
      CREATE INDEX IF NOT EXISTS idx_zivila_naziv ON zivila(naziv COLLATE NOCASE);
      CREATE INDEX IF NOT EXISTS idx_dnevnik_datum ON dnevnik_prehrane(uporabnik_id, datum);

      PRAGMA user_version = ${SCHEMA_VERSION};
    `);
  }

  await seedInitialData(db);
}

async function seedInitialData(db: SQLite.SQLiteDatabase): Promise<void> {
  const existingUser = await db.getFirstAsync<{ id: number }>('SELECT id FROM uporabniki LIMIT 1;');

  let userId = existingUser?.id;
  const today = formatDateISO();
  const nowISO = new Date().toISOString();

  if (!userId) {
    const res = await db.runAsync(
      `INSERT INTO uporabniki (ime, starost, teza_kg, visina_cm, updated_at)
       VALUES (?, ?, ?, ?, ?);`,
      ['Luka', 18, 76, 181, nowISO]
    );
    userId = res.lastInsertRowId;
  }

  const existingGoals = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM dnevni_cilji WHERE uporabnik_id = ? LIMIT 1;',
    [userId]
  );

  if (!existingGoals) {
    await db.runAsync(
      `INSERT INTO dnevni_cilji (
        uporabnik_id, datum, ciljne_kcal, ciljne_b, ciljni_oh, ciljne_m,
        ciljni_vit_c, ciljno_zelezo, ciljni_kalcij
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [userId, today, 2400, 160, 260, 75, 90, 8, 1000]
    );
  }

  const foodCount = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM zivila;'
  );

  if (!foodCount || foodCount.count === 0) {
    const starterFoods = [
      ['Ovseni kosmiči', 'Osnovno', 379, 13.2, 67.7, 6.5, 0, 4.3, 52],
      ['Piščančje prsi (surove)', 'Osnovno', 120, 22.5, 0, 2.6, 0, 0.7, 5],
      ['Banana', 'Osnovno', 89, 1.1, 22.8, 0.3, 8.7, 0.3, 5],
      ['Basmati riž (suh)', 'Osnovno', 350, 7.5, 78, 0.6, 0, 0.8, 10],
      ['Grški jogurt 2 %', 'Osnovno', 73, 10.0, 3.6, 2.0, 0, 0.1, 115],
      ['Jajce (celo)', 'Osnovno', 143, 12.6, 0.7, 9.5, 0, 1.8, 56],
    ] as const;

    for (const f of starterFoods) {
      await db.runAsync(
        `INSERT INTO zivila (
          naziv, znamka, kcal_100g, beljakovine_100g, oh_100g, mascobe_100g,
          vitamin_c_100g, zelezo_100g, kalcij_100g, vir, datum_shranjevanja
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'rocno', ?);`,
        [f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8], nowISO]
      );
    }
  }
}
