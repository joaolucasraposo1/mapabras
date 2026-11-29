import type { StoreSummary } from '../db/types';

export function storeTitle(s: Pick<StoreSummary, 'name' | 'lastNote' | 'street'>): string {
  if (s.name?.trim()) return s.name.trim();
  if (s.lastNote?.trim()) return s.lastNote.trim().slice(0, 40);
  if (s.street?.trim()) return `Loja na ${s.street.trim()}`;
  return 'Loja sem nome';
}

export function fmtDuration(ms: number): string {
  const min = Math.max(0, Math.floor(ms / 60000));
  return `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`;
}

export function fmtKm(km: number): string {
  return `${km.toFixed(1).replace('.', ',')} km`;
}

export function starsText(stars: number | null): string {
  if (!stars) return '';
  return '★'.repeat(stars) + '☆'.repeat(5 - stars);
}
