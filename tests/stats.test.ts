import { lastTripsStats, tripSummary } from '../src/lib/stats';
import type { StoreSummary, Trip, TripPoint, Visit } from '../src/db/types';

const trip: Trip = { id: 'T1', startedAt: 0, endedAt: 2 * 60 * 60 * 1000 };
const visit = (storeId: string, tripId = 'T1'): Visit => ({
  id: Math.random().toString(), storeId, tripId, at: 1, note: null, photo: null, lat: 0, lng: 0,
});
const store = (id: string, street: string | null, name: string | null = null) =>
  ({ id, street, name, lastNote: null }) as StoreSummary;

test('tripSummary soma km, duração e paradas', () => {
  const pts: TripPoint[] = [
    { lat: -23.5432, lng: -46.6205, t: 0 },
    { lat: -23.5441, lng: -46.6205, t: 1 },
  ];
  const s = tripSummary(pts, [visit('a'), visit('b'), visit('c')], trip);
  expect(s.km).toBeCloseTo(0.1, 2);
  expect(s.stops).toBe(3);
  expect(s.durationMin).toBe(120);
});

test('lastTripsStats ordena ruas e lojas pelas visitas', () => {
  const stores = [store('a', 'R. São Caetano', 'Blusas'), store('b', 'R. Oriente'), store('c', null)];
  const visits = [
    ...Array.from({ length: 5 }, () => visit('a')),
    visit('b'), visit('b'),
    visit('c'),
    visit('a', 'OUTRA'),
  ];
  const s = lastTripsStats({
    trips: [trip],
    pointsByTrip: { T1: [{ lat: -23.5432, lng: -46.6205, t: 0 }, { lat: -23.5441, lng: -46.6205, t: 1 }] },
    visits,
    stores,
  });
  expect(s.stops).toBe(8);
  expect(s.km).toBeCloseTo(0.1, 2);
  expect(s.topStreets[0]).toEqual({ street: 'R. São Caetano', count: 5 });
  expect(s.topStreets.map((x) => x.street)).toContain('Rua desconhecida');
  expect(s.topStores[0]).toEqual({ storeId: 'a', title: 'Blusas', count: 5 });
});

test('lastTripsStats limita a 5 itens', () => {
  const stores = Array.from({ length: 8 }, (_, i) => store(`s${i}`, `Rua ${i}`));
  const s = lastTripsStats({ trips: [trip], pointsByTrip: {}, visits: stores.map((x) => visit(x.id)), stores });
  expect(s.topStreets).toHaveLength(5);
  expect(s.topStores).toHaveLength(5);
});
