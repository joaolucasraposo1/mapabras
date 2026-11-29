import { openTestDb } from './helpers/sqljsDb';
import { migrate } from '../src/db/migrate';
import { createStore, listStores, setCategories } from '../src/db/stores';
import { addVisit } from '../src/db/visits';
import { exportAll } from '../src/db/transfer';
import { buildShare } from '../src/lib/shareFormat';
import { mergeShare } from '../src/db/share';
import type { Db } from '../src/db/db';

const here = { lat: -23.5432, lng: -46.6205 };
const north = (m: number) => ({ lat: here.lat + m / 111195, lng: here.lng });
const base = { name: null, street: 'R. Oriente', kind: 'loja' as const, innerLocation: null,
  stars: null, sharedFrom: null, originId: null };

async function newDb(): Promise<Db> {
  const db = await openTestDb();
  await migrate(db);
  return db;
}

async function senderData(includePhotos: boolean) {
  const db = await newDb();
  const a = await createStore(db, { ...base, ...here, name: 'Calcinhas Ana', stars: 5 });
  const b = await createStore(db, { ...base, ...north(300), kind: 'galeria', innerLocation: 'box 45', stars: 3 });
  await setCategories(db, a.id, ['Calcinhas']);
  await addVisit(db, { storeId: a.id, tripId: 'T', at: 1, note: 'R$5', photo: 'a.jpg', lat: 0, lng: 0 });
  await addVisit(db, { storeId: b.id, tripId: 'T', at: 2, note: 'blusas R$10', photo: null, lat: 0, lng: 0 });
  return buildShare(await listStores(db), 'Ana', includePhotos);
}

const noPhoto = async () => 'x';

test('buildShare não leva viagens nem visitas', async () => {
  const data = await senderData(true);
  const json = JSON.stringify(data);
  expect(json).not.toContain('tripId');
  expect(json).not.toContain('"trips"');
  expect(json).not.toContain('"visits"');
  expect(data.stores).toHaveLength(2);
  expect(data.stores.find((s) => s.name === 'Calcinhas Ana')).toMatchObject({
    stars: 5, categories: ['Calcinhas'], note: 'R$5', photo: 'a.jpg',
  });
});

test('sem fotos, photo vai null', async () => {
  const data = await senderData(false);
  expect(data.stores.every((s) => s.photo === null)).toBe(true);
});

test('importar o mesmo arquivo duas vezes não duplica', async () => {
  const data = await senderData(false);
  const db = await newDb();
  expect(await mergeShare(db, data, new Set(), noPhoto)).toEqual({ added: 2, skipped: 0 });
  expect(await mergeShare(db, data, new Set(), noPhoto)).toEqual({ added: 0, skipped: 2 });
  const stores = await listStores(db);
  expect(stores).toHaveLength(2);
  const ana = stores.find((s) => s.name === 'Calcinhas Ana')!;
  expect(ana).toMatchObject({ sharedFrom: 'Ana', stars: 5, categories: ['Calcinhas'], lastNote: 'R$5' });
  expect(ana.originId).toBeTruthy();
});

test('loja parecida a 10 m é pulada e a nota local continua', async () => {
  const data = await senderData(false);
  const db = await newDb();
  const mine = await createStore(db, { ...base, ...north(10), name: 'calcinhas ána', stars: 2 });
  const r = await mergeShare(db, data, new Set(), noPhoto);
  expect(r).toEqual({ added: 1, skipped: 1 });
  const stores = await listStores(db);
  expect(stores.find((s) => s.id === mine.id)!.stars).toBe(2);
});

test('fotos do arquivo são gravadas e ligadas à visita', async () => {
  const data = await senderData(true);
  const db = await newDb();
  const saved: string[] = [];
  await mergeShare(db, data, new Set(['a.jpg']), async (name) => {
    saved.push(name);
    return `novo-${name}`;
  });
  expect(saved).toEqual(['a.jpg']);
  expect((await listStores(db)).find((s) => s.name === 'Calcinhas Ana')!.lastPhoto).toBe('novo-a.jpg');
});

test('formato errado dá erro e não muda nada', async () => {
  const db = await newDb();
  await createStore(db, { ...base, ...here });
  const before = await exportAll(db);
  await expect(mergeShare(db, { format: 'mapabras-backup' }, new Set(), noPhoto)).rejects.toThrow('Arquivo de mapa inválido');
  await expect(mergeShare(db, { format: 'mapabras-share', version: 1, from: 'x', stores: [{ lat: 'a' }] }, new Set(), noPhoto))
    .rejects.toThrow('Arquivo de mapa inválido');
  expect(await exportAll(db)).toEqual({ ...before, exportedAt: expect.any(Number) });
});
