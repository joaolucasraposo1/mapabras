import type { StoreSummary, Trip, TripPoint, Visit } from '../db/types';
import { pathKm } from './geo';
import { storeTitle } from './display';

const TOP = 5;

export function tripSummary(
  points: TripPoint[],
  visits: Visit[],
  trip: Trip,
): { km: number; durationMin: number; stops: number } {
  const end = trip.endedAt ?? Date.now();
  return {
    km: pathKm(points),
    durationMin: Math.round((end - trip.startedAt) / 60000),
    stops: visits.filter((v) => v.tripId === trip.id).length,
  };
}

function top<K>(counts: Map<K, number>): [K, number][] {
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, TOP);
}

export function lastTripsStats(input: {
  trips: Trip[];
  pointsByTrip: Record<string, TripPoint[]>;
  visits: Visit[];
  stores: StoreSummary[];
}): {
  km: number;
  stops: number;
  topStreets: { street: string; count: number }[];
  topStores: { storeId: string; title: string; count: number }[];
} {
  const tripIds = new Set(input.trips.map((t) => t.id));
  const visits = input.visits.filter((v) => v.tripId && tripIds.has(v.tripId));
  const storeById = new Map(input.stores.map((s) => [s.id, s]));

  const streets = new Map<string, number>();
  const stores = new Map<string, number>();
  for (const v of visits) {
    const street = storeById.get(v.storeId)?.street?.trim() || 'Rua desconhecida';
    streets.set(street, (streets.get(street) ?? 0) + 1);
    stores.set(v.storeId, (stores.get(v.storeId) ?? 0) + 1);
  }

  return {
    km: input.trips.reduce((sum, t) => sum + pathKm(input.pointsByTrip[t.id] ?? []), 0),
    stops: visits.length,
    topStreets: top(streets).map(([street, count]) => ({ street, count })),
    topStores: top(stores).map(([storeId, count]) => {
      const s = storeById.get(storeId);
      return { storeId, title: s ? storeTitle(s) : 'Loja apagada', count };
    }),
  };
}
