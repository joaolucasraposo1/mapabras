import type { Db } from './db';
import type { BackupData } from '../lib/backupFormat';

const TABLES = ['stores', 'categories', 'store_categories', 'visits', 'trips', 'trip_points', 'settings'] as const;

export async function exportAll(db: Db): Promise<BackupData> {
  const tables: BackupData['tables'] = {};
  for (const t of TABLES) tables[t] = await db.all<Record<string, unknown>>(`SELECT * FROM ${t} ORDER BY rowid`);
  return { format: 'mapabras-backup', version: 1, exportedAt: Date.now(), tables };
}

function isBackup(data: unknown): data is BackupData {
  if (!data || typeof data !== 'object') return false;
  const d = data as Partial<BackupData>;
  return (
    d.format === 'mapabras-backup' &&
    d.version === 1 &&
    !!d.tables &&
    TABLES.every((t) => Array.isArray(d.tables![t]))
  );
}

/** Substitui todos os dados pelos do backup. Tudo numa transação: se algo falhar, nada muda. */
export async function importAll(db: Db, data: unknown): Promise<void> {
  if (!isBackup(data)) throw new Error('Arquivo de backup inválido');
  await db.tx(async () => {
    for (const t of TABLES) {
      const cols = new Set((await db.all<{ name: string }>(`PRAGMA table_info(${t})`)).map((c) => c.name));
      await db.run(`DELETE FROM ${t}`);
      for (const row of data.tables[t]) {
        const keys = Object.keys(row).filter((k) => cols.has(k));
        if (!keys.length) throw new Error('Arquivo de backup inválido');
        await db.run(
          `INSERT INTO ${t} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`,
          keys.map((k) => row[k]),
        );
      }
    }
  });
}
