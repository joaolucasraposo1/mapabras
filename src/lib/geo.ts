import type { LatLng } from '../db/types';

const R = 6371000;
const rad = Math.PI / 180;

export function distanceM(a: LatLng, b: LatLng): number {
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function pathKm(points: LatLng[]): number {
  let m = 0;
  for (let i = 1; i < points.length; i++) m += distanceM(points[i - 1], points[i]);
  return m / 1000;
}

export function nearestN<T extends LatLng>(items: T[], from: LatLng, n: number): T[] {
  return items
    .map((item) => ({ item, d: distanceM(from, item) }))
    .sort((x, y) => x.d - y.d)
    .slice(0, n)
    .map((x) => x.item);
}

export function clusterByDistance<T extends LatLng & { id: string }>(
  items: T[],
  radiusM: number,
): { center: LatLng; items: T[] }[] {
  const groups: { center: LatLng; items: T[] }[] = [];
  for (const item of items) {
    const g = groups.find((gr) => distanceM(gr.center, item) <= radiusM);
    if (g) g.items.push(item);
    else groups.push({ center: { lat: item.lat, lng: item.lng }, items: [item] });
  }
  return groups;
}

export function nearestNeighborOrder<T extends LatLng>(stops: T[], start: LatLng): T[] {
  const left = [...stops];
  const out: T[] = [];
  let at = start;
  while (left.length) {
    let best = 0;
    for (let i = 1; i < left.length; i++) {
      if (distanceM(at, left[i]) < distanceM(at, left[best])) best = i;
    }
    at = left[best];
    out.push(left.splice(best, 1)[0]);
  }
  return out;
}
