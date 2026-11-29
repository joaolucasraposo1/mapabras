import type { Db } from './db';
import type { Visit } from './types';
import { newId } from '../lib/id';

type Row = Record<string, unknown>;

export function rowToVisit(r: Row): Visit {
  return {
    id: r.id as string,
    storeId: r.store_id as string,
    tripId: (r.trip_id as string | null) ?? null,
    at: r.at as number,
    note: (r.note as string | null) ?? null,
    photo: (r.photo as string | null) ?? null,
    lat: r.lat as number,
    lng: r.lng as number,
  };
}

export async function addVisit(db: Db, v: Omit<Visit, 'id'>): Promise<Visit> {
  const visit: Visit = { ...v, id: newId() };
  await db.run(
    'INSERT INTO visits (id, store_id, trip_id, at, note, photo, lat, lng) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [visit.id, visit.storeId, visit.tripId, visit.at, visit.note, visit.photo, visit.lat, visit.lng],
  );
  if (visit.tripId) {
    await db.run('UPDATE stores SET silenced_trip_id = ? WHERE id = ? AND want_to_go = 1', [
      visit.tripId,
      visit.storeId,
    ]);
  }
  return visit;
}

export async function listVisits(db: Db, storeId?: string): Promise<Visit[]> {
  const rows = storeId
    ? await db.all<Row>('SELECT * FROM visits WHERE store_id = ? ORDER BY at DESC', [storeId])
    : await db.all<Row>('SELECT * FROM visits ORDER BY at');
  return rows.map(rowToVisit);
}
