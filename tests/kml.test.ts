import { DOMParser } from '@xmldom/xmldom';
import { toKml } from '../src/lib/kml';
import type { StoreSummary } from '../src/db/types';

const st = (o: Partial<StoreSummary>) =>
  ({ id: 'x', name: null, lat: -23.54, lng: -46.62, street: null, stars: null, categories: [],
    innerLocation: null, lastNote: null, ...o }) as StoreSummary;

const parse = (xml: string) => {
  const errors: string[] = [];
  const doc = new DOMParser({ onError: (_l: string, m: string) => errors.push(m) }).parseFromString(xml, 'text/xml');
  return { doc, errors };
};

test('KML com caracteres especiais é XML válido', () => {
  const { doc, errors } = parse(toKml([st({ name: 'Loja "A & B" <1>', lastNote: "it's R$10" })], 'Mapa da Ana'));
  expect(errors).toEqual([]);
  expect(doc.getElementsByTagName('Placemark')).toHaveLength(1);
  expect(doc.getElementsByTagName('Placemark')[0].getElementsByTagName('name')[0].textContent).toBe('Loja "A & B" <1>');
});

test('uma pasta por categoria, usando a primeira; sem categoria vai para "Sem categoria"', () => {
  const xml = toKml(
    [
      st({ id: 'a', categories: ['Calcinhas', 'Jeans'] }),
      st({ id: 'b', categories: ['Jeans'] }),
      st({ id: 'c' }),
    ],
    'Mapa',
  );
  const { doc } = parse(xml);
  const folders = Array.from(doc.getElementsByTagName('Folder')).map(
    (f) => (f as unknown as Element).getElementsByTagName('name')[0].textContent,
  );
  expect(folders.sort()).toEqual(['Calcinhas', 'Jeans', 'Sem categoria']);
});

test('coordenadas no formato lng,lat,0 e descrição com estrelas', () => {
  const xml = toKml([st({ stars: 4, categories: ['Blusas'], innerLocation: 'box 45', lastNote: 'R$10' })], 'Mapa');
  expect(xml).toContain('<coordinates>-46.62,-23.54,0</coordinates>');
  expect(xml).toContain('★★★★☆ · Blusas · box 45 · R$10');
});
