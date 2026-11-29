export interface Db {
  run(sql: string, params?: unknown[]): Promise<void>;
  all<T>(sql: string, params?: unknown[]): Promise<T[]>;
  get<T>(sql: string, params?: unknown[]): Promise<T | null>;
  tx(fn: () => Promise<void>): Promise<void>;
}

export type SqlParam = string | number | null | Uint8Array;

/** Converte parâmetros para tipos aceitos pelo SQLite (boolean → 0/1, undefined → null). */
export function normParams(params: unknown[] = []): SqlParam[] {
  return params.map((p) =>
    p === undefined ? null : typeof p === 'boolean' ? (p ? 1 : 0) : (p as SqlParam),
  );
}
