import type { Db } from './db';

const V1 = [
  `CREATE TABLE IF NOT EXISTS stores (
    id TEXT PRIMARY KEY, name TEXT, lat REAL NOT NULL, lng REAL NOT NULL, street TEXT,
    kind TEXT NOT NULL, inner_location TEXT, stars INTEGER,
    excluded INTEGER NOT NULL DEFAULT 0, want_to_go INTEGER NOT NULL DEFAULT 0, wish_order INTEGER,
    alert_on INTEGER NOT NULL DEFAULT 1, silenced_trip_id TEXT, shared_from TEXT, origin_id TEXT,
    created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS categories (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE)`,
  `CREATE TABLE IF NOT EXISTS store_categories (
    store_id TEXT NOT NULL, category_id TEXT NOT NULL, PRIMARY KEY (store_id, category_id))`,
  `CREATE TABLE IF NOT EXISTS visits (
    id TEXT PRIMARY KEY, store_id TEXT NOT NULL, trip_id TEXT, at INTEGER NOT NULL,
    note TEXT, photo TEXT, lat REAL NOT NULL, lng REAL NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS visits_store ON visits (store_id)`,
  `CREATE TABLE IF NOT EXISTS trips (id TEXT PRIMARY KEY, started_at INTEGER NOT NULL, ended_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS trip_points (
    trip_id TEXT NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL, t INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS trip_points_trip ON trip_points (trip_id)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
];

/** Cada item é uma versão do banco. Nunca altere uma versão já publicada: acrescente outra. */
const MIGRATIONS: string[][] = [V1];

export async function migrate(db: Db): Promise<void> {
  const row = await db.get<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  for (let v = current; v < MIGRATIONS.length; v++) {
    await db.tx(async () => {
      for (const sql of MIGRATIONS[v]) await db.run(sql);
      await db.run(`PRAGMA user_version = ${v + 1}`);
    });
  }
}
