import { openTestDb } from './helpers/sqljsDb';
import { migrate } from '../src/db/migrate';
import { createStore, listStores, setCategories, setWantToGo } from '../src/db/stores';
import { addVisit } from '../src/db/visits';
import { addTripPoints, startTrip } from '../src/db/trips';
import { setSetting } from '../src/db/settings';
import { exportAll, importAll } from '../src/db/transfer';
import { readDataZip, shouldRemindBackup, writeDataZip } from '../src/lib/backupFormat';
import type { Db } from '../src/db/db';
import { strToU8, zipSync } from 'fflate';

const base = { name: null, lat: -23.54, lng: -46.62, street: 'R. Oriente', kind: 'loja' as const,
  innerLocation: null, stars: 4, sharedFrom: null, originId: null };

async function seeded(): Promise<Db> {
  const db = await openTestDb();
  await migrate(db);
  const t = await startTrip(db);
  await addTripPoints(db, t.id, [{ lat: 1, lng: 2, t: 3 }, { lat: 4, lng: 5, t: 6 }]);
  const a = await createStore(db, { ...base, name: 'Calcinhas' });
  const b = await createStore(db, { ...base, kind: 'galeria', innerLocation: 'box 45' });
  await setCategories(db, a.id, ['Calcinhas', 'Lingerie']);
  await setWantToGo(db, b.id, true);
  await addVisit(db, { storeId: a.id, tripId: t.id, at: 1, note: 'R$5', photo: 'a.jpg', lat: 0, lng: 0 });
  await addVisit(db, { storeId: a.id, tripId: t.id, at: 2, note: null, photo: null, lat: 0, lng: 0 });
  await addVisit(db, { storeId: b.id, tripId: null, at: 3, note: 'blusas', photo: null, lat: 0, lng: 0 });
  await setSetting(db, 'avatar', '7');
  return db;
}

// Zip em memória, lido em pedaços de 1 KB (no iPhone ele vai e volta de um arquivo).
async function roundTrip(json: unknown, photos: Record<string, Uint8Array>) {
  const chunks: Uint8Array[] = [];
  await writeDataZip(json, Object.keys(photos), async (n) => photos[n], (c) => chunks.push(c));
  return fromChunks(chunks);
}
function fromChunks(chunks: Uint8Array[]) {
  const all = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let o = 0;
  for (const c of chunks) {
    all.set(c, o);
    o += c.length;
  }
  return all;
}
async function read(bytes: Uint8Array) {
  let off = 0;
  const got: Record<string, Uint8Array> = {};
  const json = await readDataZip(
    async () => (off < bytes.length ? bytes.slice(off, (off += 1024)) : null),
    async (n, b) => {
      got[n] = b;
    },
    'Arquivo de backup inválido',
  );
  return { json, photos: got };
}

test('ida e volta: exportar, zipar, ler em pedaços e importar dá os mesmos dados', async () => {
  const src = await seeded();
  const data = await exportAll(src);
  const back = await read(await roundTrip(data, { 'a.jpg': new Uint8Array([1, 2, 3]) }));
  expect(back.photos['a.jpg']).toEqual(new Uint8Array([1, 2, 3]));

  const dst = await openTestDb();
  await migrate(dst);
  await importAll(dst, back.json);
  expect(await exportAll(dst)).toEqual({ ...data, exportedAt: expect.any(Number) });
  const stores = await listStores(dst);
  expect(stores.find((s) => s.name === 'Calcinhas')!.categories.sort()).toEqual(['Calcinhas', 'Lingerie']);
});

test('fotos com caminho estranho no zip são ignoradas', async () => {
  const bytes = fromChunks([zipSync({ 'dados.json': strToU8('{}'), 'fotos/../x.jpg': new Uint8Array([1]), 'fotos/ok.jpg': new Uint8Array([2]) })]);
  const back = await read(bytes);
  expect(Object.keys(back.photos)).toEqual(['ok.jpg']);
});

test('importar arquivo de outro formato dá erro e não muda nada', async () => {
  const db = await seeded();
  const before = await exportAll(db);
  await expect(importAll(db, { format: 'x' })).rejects.toThrow('Arquivo de backup inválido');
  await expect(importAll(db, null)).rejects.toThrow('Arquivo de backup inválido');
  expect(await exportAll(db)).toEqual({ ...before, exportedAt: expect.any(Number) });
});

test('importar com tabela quebrada desfaz tudo', async () => {
  const db = await seeded();
  const before = await exportAll(db);
  const broken = { ...before, tables: { ...before.tables, visits: [{ id: 'x' }] } };
  await expect(importAll(db, broken)).rejects.toThrow();
  expect(await exportAll(db)).toEqual({ ...before, exportedAt: expect.any(Number) });
});

test('bytes aleatórios não são backup', async () => {
  await expect(read(new Uint8Array([1, 2, 3, 4, 5]))).rejects.toThrow('Arquivo de backup inválido');
});

test('zip sem dados.json não é backup', async () => {
  await expect(read(zipSync({ 'outro.txt': strToU8('oi') }))).rejects.toThrow('Arquivo de backup inválido');
});

describe('lembrete de backup', () => {
  const day = 24 * 60 * 60 * 1000;
  const now = 100 * day;
  test('sem lojas não lembra', () => expect(shouldRemindBackup(null, 0, now)).toBe(false));
  test('nunca fez backup e tem loja: lembra', () => expect(shouldRemindBackup(null, 1, now)).toBe(true));
  test('backup há 6 dias: não lembra', () => expect(shouldRemindBackup(now - 6 * day, 3, now)).toBe(false));
  test('backup há mais de 7 dias: lembra', () => expect(shouldRemindBackup(now - 7 * day - 1, 3, now)).toBe(true));
});
