import type { LatLng } from '../db/types';

const BASE = 'https://www.google.com/maps/dir/?api=1';
const MAX_PER_PART = 10; // 9 paradas intermediárias + 1 destino

const fmt = (p: LatLng) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;

export function googlePlaceUrl(p: LatLng): string {
  return `${BASE}&destination=${fmt(p)}&travelmode=walking`;
}

export function googleRouteUrls(origin: LatLng | null, stops: LatLng[]): string[] {
  const urls: string[] = [];
  let from = origin;
  for (let i = 0; i < stops.length; i += MAX_PER_PART) {
    const part = stops.slice(i, i + MAX_PER_PART);
    const dest = part[part.length - 1];
    const waypoints = part.slice(0, -1);
    let url = BASE;
    if (from) url += `&origin=${fmt(from)}`;
    url += `&destination=${fmt(dest)}`;
    if (waypoints.length) url += `&waypoints=${waypoints.map(fmt).join('%7C')}`;
    url += '&travelmode=walking';
    urls.push(url);
    from = dest;
  }
  return urls;
}
