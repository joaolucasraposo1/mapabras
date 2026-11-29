import initSqlJs from 'sql.js';
import type { Db } from '../../src/db/db';

type Param = string | number | null | Uint8Array;
const norm = (params: unknown[] = []): Param[] =>
  params.map((p) => (p === undefined ? null : typeof p === 'boolean' ? (p ? 1 : 0) : (p as Param)));

export async function openTestDb(): Promise<Db> {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  db.run('PRAGMA foreign_keys = ON');
  const all = async <T>(sql: string, params?: unknown[]): Promise<T[]> => {
    const stmt = db.prepare(sql);
    stmt.bind(norm(params));
    const rows: T[] = [];
    while (stmt.step()) rows.push(stmt.getAsObject() as T);
    stmt.free();
    return rows;
  };
  return {
    run: async (sql, params) => {
      db.run(sql, norm(params));
    },
    all,
    get: async <T>(sql: string, params?: unknown[]) => (await all<T>(sql, params))[0] ?? null,
    tx: async (fn) => {
      db.run('BEGIN');
      try {
        await fn();
        db.run('COMMIT');
      } catch (e) {
        db.run('ROLLBACK');
        throw e;
      }
    },
  };
}
