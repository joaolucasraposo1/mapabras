import type { LatLng, StoreSummary } from '../db/types';
import { distanceM, nearestN } from '../lib/geo';
import { storeTitle } from '../lib/display';

export const ALERT_RADIUS_M = 80;
export const MAX_REGIONS = 20; // limite do iPhone
export const REFRESH_AFTER_M = 200;
export const REFRESH_REGION_ID = '__atualizar__';
export const REFRESH_REGION_RADIUS_M = 300;
const NOTIFY_AGAIN_AFTER_MS = 30 * 60 * 1000;

export type Region = {
  identifier: string;
  latitude: number;
  longitude: number;
  radius: number;
  notifyOnEnter: boolean;
  notifyOnExit: boolean;
};

/**
 * As lojas que devem avisar: da lista Quero ir, com aviso ligado, não silenciadas nesta viagem.
 * Se couberem nas 20 vagas do iPhone, vigia todas. Se não, vigia as 19 mais próximas e usa a 20ª
 * vaga para uma área de 300 m ao redor da pessoa: ao sair dela, o app recalcula (sem GPS ligado o tempo todo).
 */
export function selectRegions(stores: StoreSummary[], at: LatLng, activeTripId: string | null): Region[] {
  const eligible = stores.filter(
    (s) =>
      s.wantToGo && s.alertOn && !s.excluded && !(activeTripId != null && s.silencedTripId === activeTripId),
  );
  const needsRefresh = eligible.length > MAX_REGIONS - 1;
  const lojas = nearestN(eligible, at, needsRefresh ? MAX_REGIONS - 1 : MAX_REGIONS).map((s) => ({
    identifier: s.id,
    latitude: s.lat,
    longitude: s.lng,
    radius: ALERT_RADIUS_M,
    notifyOnEnter: true,
    notifyOnExit: false,
  }));
  if (!needsRefresh) return lojas;
  return [
    ...lojas,
    {
      identifier: REFRESH_REGION_ID,
      latitude: at.lat,
      longitude: at.lng,
      radius: REFRESH_REGION_RADIUS_M,
      notifyOnEnter: false,
      notifyOnExit: true,
    },
  ];
}

/** Identifica o conjunto vigiado; se não mudou, não é preciso reiniciar os avisos no iPhone. */
export function regionSignature(regions: Region[]): string {
  return regions
    .map((r) =>
      r.identifier === REFRESH_REGION_ID ? `${r.identifier}@${r.latitude.toFixed(4)},${r.longitude.toFixed(4)}` : r.identifier,
    )
    .sort()
    .join('|');
}

export function shouldRefresh(lastAt: LatLng | null, now: LatLng): boolean {
  return lastAt == null || distanceM(lastAt, now) >= REFRESH_AFTER_M;
}

/** Evita repetir o aviso da mesma loja (por exemplo quando os avisos são reiniciados perto dela). */
export function shouldNotify(lastNotifiedAt: number | null, now: number): boolean {
  return lastNotifiedAt == null || now - lastNotifiedAt > NOTIFY_AGAIN_AFTER_MS;
}

export function notificationFor(s: StoreSummary): { title: string; body: string } {
  return {
    title: 'Loja por perto',
    body: storeTitle(s) + (s.innerLocation ? ` · ${s.innerLocation}` : ''),
  };
}
