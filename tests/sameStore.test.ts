import { resolveMarkPosition, sameStoreCandidates, validateMark } from '../src/lib/sameStore';
import type { StoreSummary } from '../src/db/types';

const here = { lat: -23.5432, lng: -46.6205 };
const north = (m: number) => ({ lat: here.lat + m / 111195, lng: here.lng });
const store = (id: string, p: { lat: number; lng: number }) => ({ id, ...p }) as StoreSummary;

test('candidatas até 25 m, da mais próxima para a mais distante', () => {
  const stores = [store('c', north(30)), store('b', north(24)), store('a', north(10))];
  expect(sameStoreCandidates(stores, here).map((s) => s.id)).toEqual(['a', 'b']);
});

test('três lojas no mesmo ponto (galeria) aparecem todas', () => {
  const stores = [store('a', here), store('b', here), store('c', here)];
  expect(sameStoreCandidates(stores, here)).toHaveLength(3);
});

test('excluídas também aparecem como candidatas', () => {
  const s = { ...store('a', here), excluded: true };
  expect(sameStoreCandidates([s], here)).toHaveLength(1);
});

test('usa a posição atual quando existe', () => {
  expect(resolveMarkPosition(here, north(100))).toEqual({ ok: true, pos: here });
});

test('sem posição atual usa a última conhecida', () => {
  expect(resolveMarkPosition(null, north(100))).toEqual({ ok: true, pos: north(100) });
});

test('sem nenhuma posição não deixa salvar', () => {
  expect(resolveMarkPosition(null, null)).toEqual({
    ok: false,
    message: 'Sem sinal de GPS. Tente de novo perto da porta.',
  });
});

test('validateMark exige foto ou texto', () => {
  expect(validateMark({ note: '   ', photo: null })).toBe('Tire uma foto ou escreva algo');
  expect(validateMark({ note: 'Blusas a R$10', photo: null })).toBeNull();
  expect(validateMark({ note: '', photo: 'f.jpg' })).toBeNull();
});
