import { googlePlaceUrl, googleRouteUrls } from '../src/lib/route';

const p = (i: number) => ({ lat: -23.54 - i / 1000, lng: -46.62 });
const fmt = (x: { lat: number; lng: number }) => `${x.lat.toFixed(6)},${x.lng.toFixed(6)}`;

test('googlePlaceUrl leva ao destino a pé', () => {
  expect(googlePlaceUrl(p(1))).toBe(
    `https://www.google.com/maps/dir/?api=1&destination=${fmt(p(1))}&travelmode=walking`,
  );
});

test('sem paradas não gera link', () => {
  expect(googleRouteUrls(null, [])).toEqual([]);
});

test('uma parada gera um link só com destino', () => {
  const urls = googleRouteUrls(null, [p(1)]);
  expect(urls).toHaveLength(1);
  expect(urls[0]).not.toContain('waypoints=');
  expect(urls[0]).toContain(`destination=${fmt(p(1))}`);
});

test('origem entra quando informada', () => {
  expect(googleRouteUrls(p(0), [p(1)])[0]).toContain(`origin=${fmt(p(0))}`);
});

test('12 paradas viram 2 partes sem perder nem repetir', () => {
  const stops = Array.from({ length: 12 }, (_, i) => p(i + 1));
  const urls = googleRouteUrls(p(0), stops);
  expect(urls).toHaveLength(2);
  const wp0 = new URL(urls[0]).searchParams.get('waypoints')!.split('|');
  expect(wp0).toHaveLength(9);
  const dest0 = new URL(urls[0]).searchParams.get('destination');
  expect(new URL(urls[1]).searchParams.get('origin')).toBe(dest0);
  const seen: string[] = [];
  for (const u of urls) {
    const sp = new URL(u).searchParams;
    seen.push(...(sp.get('waypoints')?.split('|') ?? []), sp.get('destination')!);
  }
  expect(seen.sort()).toEqual(stops.map(fmt).sort());
  expect(urls[0]).toContain('%7C');
});
