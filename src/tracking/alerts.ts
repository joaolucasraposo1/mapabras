import type { Db } from '../db/db';
import type { LatLng } from '../db/types';

/** Atualiza os avisos de proximidade conforme a lista Quero ir. (Implementado na Tarefa 13.) */
export async function syncAlerts(_db: Db): Promise<void> {}

/** Troca as 20 lojas vigiadas quando a pessoa anda 200 m. (Implementado na Tarefa 13.) */
export async function refreshRegionsIfMoved(_db: Db, _at: LatLng): Promise<void> {}
