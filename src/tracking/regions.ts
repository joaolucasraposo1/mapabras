import type { LatLng, StoreSummary } from '../db/types';
import { distanceM, nearestN } from '../lib/geo';
import { storeTitle } from '../lib/display';

export const ALERT_RADIUS_M = 80;
export const MAX_REGIONS = 20; // limite do iPhone
export const REFRESH_AFTER_M = 200;

export type Region = {
  identifier: string;
  latitude: number;
  longitude: number;
  radius: number;
  notifyOnEnter: boolean;
  notifyOnExit: boolean;
};

/** As lojas que devem avisar: da lista Quero ir, com aviso ligado, não silenciadas nesta viagem; as 20 mais próximas. */
export function selectRegions(stores: StoreSummary[], at: LatLng, activeTripId: string | null): Region[] {
  const eligible = stores.filter(
    (s) =>
      s.wantToGo && s.alertOn && !s.excluded && !(activeTripId != null && s.silencedTripId === activeTripId),
  );
  return nearestN(eligible, at, MAX_REGIONS).map((s) => ({
    identifier: s.id,
    latitude: s.lat,
    longitude: s.lng,
    radius: ALERT_RADIUS_M,
    notifyOnEnter: true,
    notifyOnExit: false,
  }));
}

export function shouldRefresh(lastAt: LatLng | null, now: LatLng): boolean {
  return lastAt == null || distanceM(lastAt, now) >= REFRESH_AFTER_M;
}

export function notificationFor(s: StoreSummary): { title: string; body: string } {
  return {
    title: 'Loja por perto',
    body: storeTitle(s) + (s.innerLocation ? ` · ${s.innerLocation}` : ''),
  };
}
