import type { Db } from './db';
import type { Store, StoreSummary } from './types';
import { newId } from '../lib/id';

type Row = Record<string, unknown>;

const COLS: Record<keyof Store, string> = {
  id: 'id',
  name: 'name',
  lat: 'lat',
  lng: 'lng',
  street: 'street',
  kind: 'kind',
  innerLocation: 'inner_location',
  stars: 'stars',
  excluded: 'excluded',
  wantToGo: 'want_to_go',
  wishOrder: 'wish_order',
  alertOn: 'alert_on',
  silencedTripId: 'silenced_trip_id',
  sharedFrom: 'shared_from',
  originId: 'origin_id',
  createdAt: 'created_at',
};
const KEYS = Object.keys(COLS) as (keyof Store)[];
const BOOLS = new Set<keyof Store>(['excluded', 'wantToGo', 'alertOn']);

export function rowToStore(r: Row): Store {
  const s: Record<string, unknown> = {};
  for (const k of KEYS) s[k] = BOOLS.has(k) ? Boolean(r[COLS[k]]) : (r[COLS[k]] ?? null);
  return s as Store;
}

export type NewStore = Omit<
  Store,
  'id' | 'createdAt' | 'excluded' | 'wantToGo' | 'wishOrder' | 'alertOn' | 'silencedTripId'
> &
  Partial<Store>;

export async function createStore(db: Db, input: NewStore): Promise<Store> {
  const s: Store = {
    excluded: false,
    wantToGo: false,
    wishOrder: null,
    alertOn: true,
    silencedTripId: null,
    ...input,
    id: input.id ?? newId(),
    createdAt: input.createdAt ?? Date.now(),
  };
  await db.run(
    `INSERT INTO stores (${KEYS.map((k) => COLS[k]).join(', ')}) VALUES (${KEYS.map(() => '?').join(', ')})`,
    KEYS.map((k) => s[k]),
  );
  return s;
}

export async function updateStore(db: Db, id: string, patch: Partial<Store>): Promise<void> {
  const keys = (Object.keys(patch) as (keyof Store)[]).filter((k) => k !== 'id' && k in COLS);
  if (!keys.length) return;
  await db.run(`UPDATE stores SET ${keys.map((k) => `${COLS[k]} = ?`).join(', ')} WHERE id = ?`, [
    ...keys.map((k) => patch[k]),
    id,
  ]);
}

export async function getStore(db: Db, id: string): Promise<Store | null> {
  const r = await db.get<Row>('SELECT * FROM stores WHERE id = ?', [id]);
  return r ? rowToStore(r) : null;
}

/** Apaga a loja, as visitas e as categorias dela. Devolve as fotos para a tela apagar os arquivos. */
export async function deleteStore(db: Db, id: string): Promise<string[]> {
  const photos = await db.all<{ photo: string }>(
    'SELECT photo FROM visits WHERE store_id = ? AND photo IS NOT NULL',
    [id],
  );
  await db.run('DELETE FROM visits WHERE store_id = ?', [id]);
  await db.run('DELETE FROM store_categories WHERE store_id = ?', [id]);
  await db.run('DELETE FROM stores WHERE id = ?', [id]);
  return photos.map((p) => p.photo);
}

export async function listStores(db: Db): Promise<StoreSummary[]> {
  const rows = await db.all<Row>(
    `SELECT s.*,
      (SELECT COUNT(*) FROM visits v WHERE v.store_id = s.id) AS visit_count,
      (SELECT MAX(at) FROM visits v WHERE v.store_id = s.id) AS last_visit_at,
      (SELECT note FROM visits v WHERE v.store_id = s.id AND note IS NOT NULL AND note <> ''
        ORDER BY at DESC LIMIT 1) AS last_note,
      (SELECT photo FROM visits v WHERE v.store_id = s.id AND photo IS NOT NULL
        ORDER BY at DESC LIMIT 1) AS last_photo
    FROM stores s ORDER BY s.created_at`,
  );
  const cats = await db.all<{ store_id: string; name: string }>(
    'SELECT sc.store_id, c.name FROM store_categories sc JOIN categories c ON c.id = sc.category_id',
  );
  const byStore = new Map<string, string[]>();
  for (const c of cats) byStore.set(c.store_id, [...(byStore.get(c.store_id) ?? []), c.name]);
  return rows.map((r) => ({
    ...rowToStore(r),
    categories: byStore.get(r.id as string) ?? [],
    visitCount: Number(r.visit_count ?? 0),
    lastVisitAt: (r.last_visit_at as number | null) ?? null,
    lastNote: (r.last_note as string | null) ?? null,
    lastPhoto: (r.last_photo as string | null) ?? null,
  }));
}

export async function setCategories(db: Db, storeId: string, names: string[]): Promise<void> {
  const unique: string[] = [];
  for (const n of names.map((x) => x.trim()).filter(Boolean)) {
    if (!unique.some((u) => u.toLowerCase() === n.toLowerCase())) unique.push(n);
  }
  await db.run('DELETE FROM store_categories WHERE store_id = ?', [storeId]);
  for (const name of unique) {
    await db.run('INSERT OR IGNORE INTO categories (id, name) VALUES (?, ?)', [newId(), name]);
    const cat = await db.get<{ id: string }>('SELECT id FROM categories WHERE name = ?', [name]);
    await db.run('INSERT OR IGNORE INTO store_categories (store_id, category_id) VALUES (?, ?)', [
      storeId,
      cat!.id,
    ]);
  }
}

export async function listCategoryNames(db: Db): Promise<string[]> {
  const rows = await db.all<{ name: string }>(
    `SELECT c.name, COUNT(sc.store_id) AS n FROM categories c
     LEFT JOIN store_categories sc ON sc.category_id = c.id
     GROUP BY c.id ORDER BY n DESC, c.name`,
  );
  return rows.map((r) => r.name);
}

export async function setWantToGo(db: Db, id: string, on: boolean): Promise<void> {
  if (on) {
    const row = await db.get<{ m: number | null }>('SELECT MAX(wish_order) AS m FROM stores');
    await db.run('UPDATE stores SET want_to_go = 1, wish_order = ? WHERE id = ?', [(row?.m ?? 0) + 1, id]);
  } else {
    await db.run('UPDATE stores SET want_to_go = 0, wish_order = NULL WHERE id = ?', [id]);
  }
}

export async function reorderWishlist(db: Db, ids: string[]): Promise<void> {
  for (let i = 0; i < ids.length; i++) {
    await db.run('UPDATE stores SET wish_order = ? WHERE id = ?', [i + 1, ids[i]]);
  }
}

export async function listWishlist(db: Db): Promise<StoreSummary[]> {
  return (await listStores(db))
    .filter((s) => s.wantToGo && !s.excluded)
    .sort((a, b) => (a.wishOrder ?? 0) - (b.wishOrder ?? 0));
}
