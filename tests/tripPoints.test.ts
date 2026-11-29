import { toTripPoints } from '../src/tracking/points';

const loc = (lat: number, accuracy: number | null, t: number) => ({
  timestamp: t,
  coords: { latitude: lat, longitude: -46.62, accuracy },
});

test('converte localizações em pontos do trajeto', () => {
  expect(toTripPoints([loc(-23.54, 10, 5)])).toEqual([{ lat: -23.54, lng: -46.62, t: 5 }]);
});

test('descarta pontos com precisão pior que 50 m (GPS dentro de galeria)', () => {
  const r = toTripPoints([loc(-23.54, 10, 1), loc(-23.55, 120, 2), loc(-23.56, 50, 3)]);
  expect(r.map((p) => p.t)).toEqual([1, 3]);
});

test('sem informação de precisão, mantém o ponto', () => {
  expect(toTripPoints([loc(-23.54, null, 1)])).toHaveLength(1);
});
