import type { Db } from '../db/db';
import type { Trip } from '../db/types';
import { startTrip } from '../db/trips';

/** Começa a viagem. (A gravação em segundo plano entra na Tarefa 12.) */
export async function beginTrip(db: Db): Promise<Trip | null> {
  return startTrip(db);
}
