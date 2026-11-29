import { fmtDuration, fmtKm, starsText } from '../src/lib/display';

test('fmtDuration mostra horas e minutos', () => {
  expect(fmtDuration((5 * 60 + 12) * 60000)).toBe('5h12');
  expect(fmtDuration(7 * 60000)).toBe('0h07');
  expect(fmtDuration(-5)).toBe('0h00');
});

test('fmtKm usa vírgula e uma casa', () => {
  expect(fmtKm(4.25)).toBe('4,3 km');
  expect(fmtKm(0)).toBe('0,0 km');
});

test('starsText desenha 5 estrelas', () => {
  expect(starsText(4)).toBe('★★★★☆');
  expect(starsText(null)).toBe('');
});
