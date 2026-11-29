import type { Db } from '../db/db';
import type { Trip } from '../db/types';
import { endTrip, getActiveTrip, startTrip } from '../db/trips';

/** Começa a viagem. (A gravação em segundo plano entra na Tarefa 12.) */
export async function beginTrip(db: Db): Promise<Trip | null> {
  return startTrip(db);
}

/** Encerra a viagem ativa e devolve o id dela (ou null se não havia). */
export async function finishTrip(db: Db): Promise<string | null> {
  const t = await getActiveTrip(db);
  if (!t) return null;
  await endTrip(db, t.id);
  return t.id;
}
