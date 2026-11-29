import type { Db } from './db';
import type { Trip, TripPoint } from './types';
import { newId } from '../lib/id';

type Row = { id: string; started_at: number; ended_at: number | null };
const toTrip = (r: Row): Trip => ({ id: r.id, startedAt: r.started_at, endedAt: r.ended_at ?? null });

export async function getActiveTrip(db: Db): Promise<Trip | null> {
  const r = await db.get<Row>('SELECT * FROM trips WHERE ended_at IS NULL ORDER BY started_at DESC LIMIT 1');
  return r ? toTrip(r) : null;
}

/** Começa uma viagem. Se já houver uma aberta, devolve essa mesma. */
export async function startTrip(db: Db): Promise<Trip> {
  const open = await getActiveTrip(db);
  if (open) return open;
  const trip: Trip = { id: newId(), startedAt: Date.now(), endedAt: null };
  await db.run('INSERT INTO trips (id, started_at, ended_at) VALUES (?, ?, NULL)', [trip.id, trip.startedAt]);
  return trip;
}

export async function endTrip(db: Db, id: string): Promise<void> {
  await db.run('UPDATE trips SET ended_at = ? WHERE id = ?', [Date.now(), id]);
}

export async function getTrip(db: Db, id: string): Promise<Trip | null> {
  const r = await db.get<Row>('SELECT * FROM trips WHERE id = ?', [id]);
  return r ? toTrip(r) : null;
}

export async function listTrips(db: Db, limit: number): Promise<Trip[]> {
  const rows = await db.all<Row>('SELECT * FROM trips ORDER BY started_at DESC LIMIT ?', [limit]);
  return rows.map(toTrip);
}

const CHUNK = 200; // 4 parâmetros por ponto, abaixo do limite de 999 do SQLite

/** Grava os pontos numa transação só (é chamada pela tarefa em segundo plano, nunca dentro de outra). */
export async function addTripPoints(db: Db, tripId: string, pts: TripPoint[]): Promise<void> {
  if (!pts.length) return;
  await db.tx(async () => {
    for (let i = 0; i < pts.length; i += CHUNK) {
      const part = pts.slice(i, i + CHUNK);
      await db.run(
        `INSERT INTO trip_points (trip_id, lat, lng, t) VALUES ${part.map(() => '(?, ?, ?, ?)').join(', ')}`,
        part.flatMap((p) => [tripId, p.lat, p.lng, p.t]),
      );
    }
  });
}

export async function listTripPoints(db: Db, tripId: string): Promise<TripPoint[]> {
  return db.all<TripPoint>('SELECT lat, lng, t FROM trip_points WHERE trip_id = ? ORDER BY t', [tripId]);
}
