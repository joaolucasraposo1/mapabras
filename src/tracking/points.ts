import type { TripPoint } from '../db/types';

export const MAX_ACCURACY_M = 50;

type Loc = { timestamp: number; coords: { latitude: number; longitude: number; accuracy: number | null } };

/** Converte as localizações do iPhone em pontos do trajeto, descartando as muito imprecisas. */
export function toTripPoints(locations: Loc[]): TripPoint[] {
  return locations
    .filter((l) => l.coords.accuracy == null || l.coords.accuracy <= MAX_ACCURACY_M)
    .map((l) => ({ lat: l.coords.latitude, lng: l.coords.longitude, t: l.timestamp }));
}
