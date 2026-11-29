import type { LatLng, StoreSummary } from '../db/types';
import { distanceM } from './geo';

export const SAME_STORE_RADIUS_M = 25;

/** Lojas já marcadas a até 25 m: o app pergunta "É a mesma loja?". */
export function sameStoreCandidates(stores: StoreSummary[], at: LatLng): StoreSummary[] {
  return stores
    .map((s) => ({ s, d: distanceM(at, s) }))
    .filter((x) => x.d <= SAME_STORE_RADIUS_M)
    .sort((a, b) => a.d - b.d)
    .map((x) => x.s);
}

export function resolveMarkPosition(
  current: LatLng | null,
  lastKnown: LatLng | null,
): { ok: true; pos: LatLng } | { ok: false; message: string } {
  const pos = current ?? lastKnown;
  if (!pos) return { ok: false, message: 'Sem sinal de GPS. Tente de novo perto da porta.' };
  return { ok: true, pos };
}

export function validateMark(m: { note: string; photo: string | null }): string | null {
  if (!m.note.trim() && !m.photo) return 'Tire uma foto ou escreva algo';
  return null;
}
