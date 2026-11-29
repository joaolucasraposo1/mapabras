import { openTestDb } from './helpers/sqljsDb';
import { migrate } from '../src/db/migrate';
import {
  createStore, deleteStore, getStore, listCategoryNames, listStores, listWishlist,
  reorderWishlist, setCategories, setWantToGo, updateStore,
} from '../src/db/stores';
import { addVisit } from '../src/db/visits';
import { getSetting, setSetting } from '../src/db/settings';
import { storeTitle } from '../src/lib/display';
import type { Db } from '../src/db/db';
import type { StoreSummary } from '../src/db/types';

let db: Db;
beforeEach(async () => {
  db = await openTestDb();
  await migrate(db);
});

const base = { name: null, lat: -23.54, lng: -46.62, street: 'R. São Caetano', kind: 'loja' as const,
  innerLocation: null, stars: null, sharedFrom: null, originId: null };

test('migrate rodado de novo mantém os dados', async () => {
  const s = await createStore(db, base);
  await migrate(db);
  expect(await getStore(db, s.id)).not.toBeNull();
});

test('listStores conta visitas e pega a nota mais recente', async () => {
  const s = await createStore(db, base);
  await addVisit(db, { storeId: s.id, tripId: null, at: 1000, note: 'antiga', photo: null, lat: 0, lng: 0 });
  await addVisit(db, { storeId: s.id, tripId: null, at: 2000, note: 'Blusas a R$10', photo: 'f.jpg', lat: 0, lng: 0 });
  const [sum] = await listStores(db);
  expect(sum.visitCount).toBe(2);
  expect(sum.lastNote).toBe('Blusas a R$10');
  expect(sum.lastPhoto).toBe('f.jpg');
  expect(sum.lastVisitAt).toBe(2000);
  expect(sum.excluded).toBe(false);
});

test('setCategories ignora maiúsculas repetidas', async () => {
  const s = await createStore(db, base);
  await setCategories(db, s.id, ['Blusas', 'blusas', 'Jeans']);
  const [sum] = await listStores(db);
  expect(sum.categories.sort()).toEqual(['Blusas', 'Jeans']);
});

test('listCategoryNames ordena pelo uso', async () => {
  const a = await createStore(db, base);
  const b = await createStore(db, base);
  await setCategories(db, a.id, ['Jeans', 'Calcinhas']);
  await setCategories(db, b.id, ['Calcinhas']);
  expect(await listCategoryNames(db)).toEqual(['Calcinhas', 'Jeans']);
});

test('excluída sai da lista Quero ir', async () => {
  const s = await createStore(db, base);
  await setWantToGo(db, s.id, true);
  expect(await listWishlist(db)).toHaveLength(1);
  await updateStore(db, s.id, { excluded: true });
  expect(await listWishlist(db)).toHaveLength(0);
});

test('Quero ir respeita a ordem e reordena', async () => {
  const a = await createStore(db, { ...base, name: 'A' });
  const b = await createStore(db, { ...base, name: 'B' });
  await setWantToGo(db, a.id, true);
  await setWantToGo(db, b.id, true);
  expect((await listWishlist(db)).map((s) => s.name)).toEqual(['A', 'B']);
  await reorderWishlist(db, [b.id, a.id]);
  expect((await listWishlist(db)).map((s) => s.name)).toEqual(['B', 'A']);
});

test('visita durante viagem silencia loja da lista Quero ir', async () => {
  const s = await createStore(db, base);
  await setWantToGo(db, s.id, true);
  await addVisit(db, { storeId: s.id, tripId: 'T1', at: 1, note: 'x', photo: null, lat: 0, lng: 0 });
  expect((await getStore(db, s.id))!.silencedTripId).toBe('T1');
});

test('visita fora da lista Quero ir não silencia', async () => {
  const s = await createStore(db, base);
  await addVisit(db, { storeId: s.id, tripId: 'T1', at: 1, note: 'x', photo: null, lat: 0, lng: 0 });
  expect((await getStore(db, s.id))!.silencedTripId).toBeNull();
});

test('deleteStore devolve fotos e não deixa visitas órfãs', async () => {
  const s = await createStore(db, base);
  await setCategories(db, s.id, ['Jeans']);
  await addVisit(db, { storeId: s.id, tripId: null, at: 1, note: null, photo: 'a.jpg', lat: 0, lng: 0 });
  await addVisit(db, { storeId: s.id, tripId: null, at: 2, note: 'x', photo: null, lat: 0, lng: 0 });
  expect(await deleteStore(db, s.id)).toEqual(['a.jpg']);
  expect(await db.all('SELECT * FROM visits')).toHaveLength(0);
  expect(await db.all('SELECT * FROM store_categories')).toHaveLength(0);
});

test('settings guarda e lê', async () => {
  expect(await getSetting(db, 'avatar')).toBeNull();
  await setSetting(db, 'avatar', '6');
  await setSetting(db, 'avatar', '7');
  expect(await getSetting(db, 'avatar')).toBe('7');
});

describe('storeTitle', () => {
  const s = (o: Partial<StoreSummary>) => ({ name: null, lastNote: null, street: null, ...o }) as StoreSummary;
  test('usa o nome', () => expect(storeTitle(s({ name: 'Loja X', lastNote: 'y' }))).toBe('Loja X'));
  test('usa o começo da nota', () =>
    expect(storeTitle(s({ lastNote: 'a'.repeat(50) }))).toBe('a'.repeat(40)));
  test('usa a rua', () => expect(storeTitle(s({ street: 'R. Oriente' }))).toBe('Loja na R. Oriente'));
  test('sem nada', () => expect(storeTitle(s({}))).toBe('Loja sem nome'));
});
