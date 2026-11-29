import * as SQLite from 'expo-sqlite';
import { normParams, serializeTx, type Db } from './db';

export async function openAppDb(): Promise<Db> {
  const db = await SQLite.openDatabaseAsync('mapabras.db');
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  return serializeTx({
    run: async (sql, params) => {
      await db.runAsync(sql, normParams(params));
    },
    all: (sql, params) => db.getAllAsync(sql, normParams(params)),
    get: (sql, params) => db.getFirstAsync(sql, normParams(params)),
    tx: (fn) => db.withTransactionAsync(fn),
  });
}
