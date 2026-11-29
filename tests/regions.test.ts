import {
  notificationFor, REFRESH_REGION_ID, regionSignature, selectRegions, shouldNotify, shouldRefresh,
} from '../src/tracking/regions';
import type { StoreSummary } from '../src/db/types';

const here = { lat: -23.5432, lng: -46.6205 };
const north = (m: number) => ({ lat: here.lat + m / 111195, lng: here.lng });
const st = (id: string, m: number, o: Partial<StoreSummary> = {}) =>
  ({ id, ...north(m), wantToGo: true, alertOn: true, excluded: false, silencedTripId: null,
    name: id, lastNote: null, street: null, innerLocation: null, ...o }) as StoreSummary;
const many = (n: number, step = 50) => Array.from({ length: n }, (_, i) => st(`s${i}`, (n - i) * step));

test('25 lojas válidas → as 19 mais próximas + uma área de atualização ao redor de mim', () => {
  const r = selectRegions(many(25), here, null);
  expect(r).toHaveLength(20);
  const lojas = r.filter((x) => x.identifier !== REFRESH_REGION_ID);
  expect(lojas).toHaveLength(19);
  expect(lojas[0].identifier).toBe('s24');
  expect(lojas.map((x) => x.identifier)).not.toContain('s5');
  expect(r.find((x) => x.identifier === REFRESH_REGION_ID)).toEqual({
    identifier: REFRESH_REGION_ID, latitude: here.lat, longitude: here.lng, radius: 300,
    notifyOnEnter: false, notifyOnExit: true,
  });
});

test('até 19 lojas: vigia todas e não precisa de área de atualização', () => {
  const r = selectRegions(many(19), here, null);
  expect(r).toHaveLength(19);
  expect(r.map((x) => x.identifier)).not.toContain(REFRESH_REGION_ID);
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

test('regiões de loja têm raio de 80 m e avisam só ao entrar', () => {
  const r = selectRegions([st('a', 10), st('b', 500)], here, null);
  expect(r.every((x) => x.radius === 80 && x.notifyOnEnter && !x.notifyOnExit)).toBe(true);
  expect(r[0]).toMatchObject({ latitude: north(10).lat, longitude: here.lng });
});

test('atualiza as regiões só depois de andar 200 m', () => {
  expect(shouldRefresh(null, here)).toBe(true);
  expect(shouldRefresh(here, north(150))).toBe(false);
  expect(shouldRefresh(here, north(205))).toBe(true);
});

test('assinatura igual quando as lojas vigiadas não mudam (não reinicia o iPhone à toa)', () => {
  const a = selectRegions([st('a', 10), st('b', 500)], here, null);
  const b = selectRegions([st('b', 500), st('a', 10)], north(30), null);
  expect(regionSignature(a)).toBe(regionSignature(b));
  expect(regionSignature(selectRegions([st('a', 10)], here, null))).not.toBe(regionSignature(a));
});

test('assinatura muda quando a área de atualização muda de lugar', () => {
  expect(regionSignature(selectRegions(many(25), here, null))).not.toBe(
    regionSignature(selectRegions(many(25), north(400), null)),
  );
});

test('não repete o aviso da mesma loja em menos de 30 minutos', () => {
  const min = 60 * 1000;
  expect(shouldNotify(null, 1000)).toBe(true);
  expect(shouldNotify(0, 29 * min)).toBe(false);
  expect(shouldNotify(0, 31 * min)).toBe(true);
});

test('texto do aviso usa o nome e o box', () => {
  expect(notificationFor(st('x', 0, { name: 'Calcinhas Ana', innerLocation: 'box 45' }))).toEqual({
    title: 'Loja por perto',
    body: 'Calcinhas Ana · box 45',
  });
  expect(notificationFor(st('y', 0, { name: null, lastNote: 'Blusas R$10' })).body).toBe('Blusas R$10');
});
