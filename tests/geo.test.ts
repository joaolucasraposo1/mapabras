import { clusterByDistance, distanceM, nearestN, nearestNeighborOrder, pathKm } from '../src/lib/geo';

const albras = { lat: -23.5432, lng: -46.6205 };
// 1 m de latitude ≈ 1/111195 grau
const north = (p: { lat: number; lng: number }, m: number) => ({ lat: p.lat + m / 111195, lng: p.lng });

test('distanceM entre dois pontos a ~100 m', () => {
  const d = distanceM(albras, { lat: -23.5441, lng: -46.6205 });
  expect(d).toBeGreaterThan(99);
  expect(d).toBeLessThan(101);
});

test('pathKm de lista vazia é 0', () => {
  expect(pathKm([])).toBe(0);
});

test('pathKm soma os trechos', () => {
  expect(pathKm([albras, north(albras, 500), north(albras, 1000)])).toBeCloseTo(1, 2);
});

test('nearestN fica com os n mais próximos, em ordem', () => {
  const items = [north(albras, 300), north(albras, 10), north(albras, 100)];
  expect(nearestN(items, albras, 2)).toEqual([items[1], items[2]]);
});

test('clusterByDistance junta lojas a 5 m e separa a de 200 m', () => {
  const items = [
    { id: 'a', ...albras },
    { id: 'b', ...north(albras, 5) },
    { id: 'c', ...north(albras, 10) },
    { id: 'd', ...north(albras, 200) },
  ];
  const groups = clusterByDistance(items, 15);
  expect(groups.map((g) => g.items.length).sort()).toEqual([1, 3]);
});

test('nearestNeighborOrder segue a linha a partir do extremo', () => {
  const a = north(albras, 100);
  const b = north(albras, 200);
  const c = north(albras, 300);
  expect(nearestNeighborOrder([c, a, b], albras)).toEqual([a, b, c]);
});
