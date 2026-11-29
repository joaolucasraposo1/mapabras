import { newId } from '../src/lib/id';

test('newId devolve um UUID', () => {
  expect(newId()).toMatch(/^[0-9a-f-]{36}$/);
});

test('duas chamadas dão ids diferentes', () => {
  expect(newId()).not.toBe(newId());
});
