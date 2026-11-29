import type { Db } from './db';
import { openAppDb } from './expoDb';
import { migrate } from './migrate';

let shared: Promise<Db> | null = null;

/** Abre o banco uma vez por processo (as telas e as tarefas em segundo plano usam o mesmo). */
export function getAppDb(): Promise<Db> {
  if (!shared) {
    shared = openAppDb().then(async (db) => {
      await migrate(db);
      return db;
    });
    shared.catch(() => {
      shared = null;
    });
  }
  return shared;
}
