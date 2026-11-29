import type { Db } from './db';
import type { StoreSummary } from './types';
import { createStore, listStores, setCategories } from './stores';
import { addVisit } from './visits';
import { isShareData, normalizeTitle, type SharedStore } from '../lib/shareFormat';
import { storeTitle } from '../lib/display';
import { distanceM } from '../lib/geo';
import { SAME_STORE_RADIUS_M } from '../lib/sameStore';

function alreadyHave(mine: StoreSummary[], s: SharedStore): boolean {
  if (mine.some((m) => m.id === s.originId || m.originId === s.originId)) return true;
  const theirs = normalizeTitle(storeTitle({ name: s.name, lastNote: s.note, street: s.street }));
  return mine.some((m) => {
    if (distanceM(m, s) > SAME_STORE_RADIUS_M) return false;
    const own = normalizeTitle(storeTitle(m));
    return own === theirs || own.includes(theirs) || theirs.includes(own);
  });
}

/**
 * Junta as lojas de um mapa compartilhado às do app. Lojas que já existem são puladas
 * (os dados de quem recebe têm prioridade). Tudo numa transação.
 */
export async function mergeShare(
  db: Db,
  data: unknown,
  photos: Record<string, Uint8Array>,
  savePhoto: (name: string, bytes: Uint8Array) => Promise<string>,
): Promise<{ added: number; skipped: number }> {
  if (!isShareData(data)) throw new Error('Arquivo de mapa inválido');
  let added = 0;
  let skipped = 0;
  await db.tx(async () => {
    for (const s of data.stores) {
      const mine = await listStores(db);
      if (alreadyHave(mine, s)) {
        skipped++;
        continue;
      }
      const st = await createStore(db, {
        name: s.name, lat: s.lat, lng: s.lng, street: s.street, kind: s.kind, innerLocation: s.innerLocation,
        stars: s.stars, sharedFrom: data.from, originId: s.originId,
      });
      await setCategories(db, st.id, s.categories);
      const photo = s.photo && photos[s.photo] ? await savePhoto(s.photo, photos[s.photo]) : null;
      if (s.note || photo) {
        await addVisit(db, { storeId: st.id, tripId: null, at: Date.now(), note: s.note, photo, lat: s.lat, lng: s.lng });
      }
      added++;
    }
  });
  return { added, skipped };
}
