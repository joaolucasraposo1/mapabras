import { openTestDb } from './helpers/sqljsDb';
import { migrate } from '../src/db/migrate';
import { serializeTx } from '../src/db/db';
import { addTripPoints, listTripPoints, startTrip } from '../src/db/trips';
import { createStore, listStores } from '../src/db/stores';

test('duas transações ao mesmo tempo (tarefa em segundo plano + tela) não colidem', async () => {
  const db = serializeTx(await openTestDb());
  await migrate(db);
  const t = await startTrip(db);
  const pts = Array.from({ length: 500 }, (_, i) => ({ lat: i, lng: i, t: i }));
  await Promise.all([
    addTripPoints(db, t.id, pts),
    db.tx(async () => {
      await createStore(db, { name: 'A', lat: 0, lng: 0, street: null, kind: 'loja', innerLocation: null,
        stars: null, sharedFrom: null, originId: null });
    }),
    addTripPoints(db, t.id, pts),
  ]);
  expect(await listTripPoints(db, t.id)).toHaveLength(1000);
  expect(await listStores(db)).toHaveLength(1);
});

test('uma transação que falha não impede a próxima', async () => {
  const db = serializeTx(await openTestDb());
  await migrate(db);
  await expect(db.tx(async () => {
    throw new Error('falhou');
  })).rejects.toThrow('falhou');
  await db.tx(async () => {
    await db.run("INSERT INTO settings (key, value) VALUES ('a', 'b')");
  });
  expect(await db.get('SELECT value FROM settings')).toEqual({ value: 'b' });
});
