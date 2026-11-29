import { notificationFor, selectRegions, shouldRefresh } from '../src/tracking/regions';
import type { StoreSummary } from '../src/db/types';

const here = { lat: -23.5432, lng: -46.6205 };
const north = (m: number) => ({ lat: here.lat + m / 111195, lng: here.lng });
const st = (id: string, m: number, o: Partial<StoreSummary> = {}) =>
  ({ id, ...north(m), wantToGo: true, alertOn: true, excluded: false, silencedTripId: null,
    name: id, lastNote: null, street: null, innerLocation: null, ...o }) as StoreSummary;

test('25 lojas válidas → as 20 mais próximas', () => {
  const stores = Array.from({ length: 25 }, (_, i) => st(`s${i}`, (25 - i) * 50));
  const r = selectRegions(stores, here, null);
  expect(r).toHaveLength(20);
  expect(r[0].identifier).toBe('s24');
  expect(r.map((x) => x.identifier)).not.toContain('s0');
});

test('fica de fora: excluída, aviso desligado, fora da lista e silenciada na viagem atual', () => {
  const stores = [
    st('ok', 10),
    st('excluida', 10, { excluded: true }),
    st('semAviso', 10, { alertOn: false }),
    st('foraDaLista', 10, { wantToGo: false }),
    st('silenciada', 10, { silencedTripId: 'T1' }),
  ];
  expect(selectRegions(stores, here, 'T1').map((r) => r.identifier)).toEqual(['ok']);
});

test('silenciada em outra viagem (ou sem viagem) volta a avisar', () => {
  const stores = [st('silenciada', 10, { silencedTripId: 'T1' })];
  expect(selectRegions(stores, here, null)).toHaveLength(1);
  expect(selectRegions(stores, here, 'T2')).toHaveLength(1);
});

test('todas as regiões têm raio de 80 m e avisam só ao entrar', () => {
  const r = selectRegions([st('a', 10), st('b', 500)], here, null);
  expect(r.every((x) => x.radius === 80 && x.notifyOnEnter && !x.notifyOnExit)).toBe(true);
  expect(r[0]).toMatchObject({ latitude: north(10).lat, longitude: here.lng });
});

test('atualiza as regiões só depois de andar 200 m', () => {
  expect(shouldRefresh(null, here)).toBe(true);
  expect(shouldRefresh(here, north(150))).toBe(false);
  expect(shouldRefresh(here, north(205))).toBe(true);
});

test('texto do aviso usa o nome e o box', () => {
  expect(notificationFor(st('x', 0, { name: 'Calcinhas Ana', innerLocation: 'box 45' }))).toEqual({
    title: 'Loja por perto',
    body: 'Calcinhas Ana · box 45',
  });
  expect(notificationFor(st('y', 0, { name: null, lastNote: 'Blusas R$10' })).body).toBe('Blusas R$10');
});
