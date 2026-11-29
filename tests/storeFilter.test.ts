import { filterSortStores, type StoreFilter } from '../src/lib/storeFilter';
import type { StoreSummary } from '../src/db/types';

const st = (o: Partial<StoreSummary> & { id: string }) =>
  ({
    name: null, stars: null, categories: [], visitCount: 0, lastVisitAt: null,
    excluded: false, sharedFrom: null, ...o,
  }) as StoreSummary;

const none: StoreFilter = { categories: [], minStars: null, shared: 'all', showExcluded: false };

test('filtra por categoria e estrelas mínimas', () => {
  const stores = [
    st({ id: 'a', categories: ['Calcinhas'], stars: 5 }),
    st({ id: 'b', categories: ['calcinhas', 'Jeans'], stars: 3 }),
    st({ id: 'c', categories: ['Jeans'], stars: 5 }),
  ];
  const r = filterSortStores(stores, { ...none, categories: ['Calcinhas'], minStars: 4 }, 'stars');
  expect(r.map((s) => s.id)).toEqual(['a']);
});

test('excluídas ficam escondidas por padrão', () => {
  const stores = [st({ id: 'a' }), st({ id: 'b', excluded: true })];
  expect(filterSortStores(stores, none, 'recent').map((s) => s.id)).toEqual(['a']);
  expect(filterSortStores(stores, { ...none, showExcluded: true }, 'recent')).toHaveLength(2);
});

test('empate de estrelas desempata pelas visitas; sem nota no fim', () => {
  const stores = [
    st({ id: 'semNota', stars: null, visitCount: 9 }),
    st({ id: 'a', stars: 4, visitCount: 1 }),
    st({ id: 'b', stars: 4, visitCount: 3 }),
    st({ id: 'c', stars: 5, visitCount: 0 }),
  ];
  expect(filterSortStores(stores, none, 'stars').map((s) => s.id)).toEqual(['c', 'b', 'a', 'semNota']);
});

test('ordena por visitas e pela visita mais recente', () => {
  const stores = [
    st({ id: 'a', visitCount: 1, lastVisitAt: 300 }),
    st({ id: 'b', visitCount: 5, lastVisitAt: 100 }),
    st({ id: 'c', visitCount: 2, lastVisitAt: null }),
  ];
  expect(filterSortStores(stores, none, 'visits').map((s) => s.id)).toEqual(['b', 'c', 'a']);
  expect(filterSortStores(stores, none, 'recent').map((s) => s.id)).toEqual(['a', 'b', 'c']);
});

test('filtra compartilhadas e minhas', () => {
  const stores = [st({ id: 'a' }), st({ id: 'b', sharedFrom: 'Ana' })];
  expect(filterSortStores(stores, { ...none, shared: 'shared' }, 'recent').map((s) => s.id)).toEqual(['b']);
  expect(filterSortStores(stores, { ...none, shared: 'mine' }, 'recent').map((s) => s.id)).toEqual(['a']);
});
