export interface Db {
  run(sql: string, params?: unknown[]): Promise<void>;
  all<T>(sql: string, params?: unknown[]): Promise<T[]>;
  get<T>(sql: string, params?: unknown[]): Promise<T | null>;
  tx(fn: () => Promise<void>): Promise<void>;
}

/**
 * Põe as transações numa fila: uma só por vez na conexão. Sem isso, a gravação do trajeto
 * (em segundo plano) e uma tela que importa ou apaga dados tentam abrir duas ao mesmo tempo.
 */
export function serializeTx(db: Db): Db {
  let queue: Promise<unknown> = Promise.resolve();
  return {
    ...db,
    tx: (fn) => {
      const next = queue.then(() => db.tx(fn));
      queue = next.catch(() => undefined);
      return next;
    },
  };
}

export type SqlParam = string | number | null | Uint8Array;

/** Converte parâmetros para tipos aceitos pelo SQLite (boolean → 0/1, undefined → null). */
export function normParams(params: unknown[] = []): SqlParam[] {
  return params.map((p) =>
    p === undefined ? null : typeof p === 'boolean' ? (p ? 1 : 0) : (p as SqlParam),
  );
}
