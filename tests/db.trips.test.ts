import { openTestDb } from './helpers/sqljsDb';
import { migrate } from '../src/db/migrate';
import {
  addTripPoints, endTrip, getActiveTrip, listTripPoints, listTrips, startTrip,
} from '../src/db/trips';
import type { Db } from '../src/db/db';

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
  await migrate(db);
});

test('startTrip duas vezes devolve a mesma viagem aberta', async () => {
  const a = await startTrip(db);
  const b = await startTrip(db);
  expect(b.id).toBe(a.id);
  expect((await getActiveTrip(db))!.id).toBe(a.id);
});

test('endTrip fecha a viagem', async () => {
  const a = await startTrip(db);
  await endTrip(db, a.id);
  expect(await getActiveTrip(db)).toBeNull();
  const [t] = await listTrips(db, 5);
  expect(t.endedAt).not.toBeNull();
});

test('listTrips traz as mais recentes primeiro, até o limite', async () => {
  for (let i = 0; i < 7; i++) {
    const t = await startTrip(db);
    await db.run('UPDATE trips SET started_at = ? WHERE id = ?', [1000 + i, t.id]);
    await endTrip(db, t.id);
  }
  const trips = await listTrips(db, 5);
  expect(trips).toHaveLength(5);
  expect(trips[0].startedAt).toBe(1006);
});

test('addTripPoints grava 10 000 pontos rápido e em ordem', async () => {
  const t = await startTrip(db);
  const pts = Array.from({ length: 10000 }, (_, i) => ({ lat: -23.54 + i * 1e-5, lng: -46.62, t: i }));
  const t0 = Date.now();
  await addTripPoints(db, t.id, pts);
  expect(Date.now() - t0).toBeLessThan(3000);
  const back = await listTripPoints(db, t.id);
  expect(back).toHaveLength(10000);
  expect(back[9999].t).toBe(9999);
});
