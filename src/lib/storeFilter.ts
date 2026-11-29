import type { StoreSummary } from '../db/types';

export type StoreFilter = {
  categories: string[];
  minStars: number | null;
  shared: 'all' | 'mine' | 'shared';
  showExcluded: boolean;
};
export type StoreSort = 'stars' | 'visits' | 'recent';

export const EMPTY_FILTER: StoreFilter = { categories: [], minStars: null, shared: 'all', showExcluded: false };

export function filterSortStores(stores: StoreSummary[], f: StoreFilter, sort: StoreSort): StoreSummary[] {
  const wanted = f.categories.map((c) => c.toLowerCase());
  const out = stores.filter((s) => {
    if (!f.showExcluded && s.excluded) return false;
    if (wanted.length && !s.categories.some((c) => wanted.includes(c.toLowerCase()))) return false;
    if (f.minStars != null && (s.stars ?? 0) < f.minStars) return false;
    if (f.shared === 'mine' && s.sharedFrom) return false;
    if (f.shared === 'shared' && !s.sharedFrom) return false;
    return true;
  });
  const byVisits = (a: StoreSummary, b: StoreSummary) => b.visitCount - a.visitCount;
  const byRecent = (a: StoreSummary, b: StoreSummary) => (b.lastVisitAt ?? -1) - (a.lastVisitAt ?? -1);
  const byStars = (a: StoreSummary, b: StoreSummary) => (b.stars ?? 0) - (a.stars ?? 0) || byVisits(a, b);
  return out.sort(sort === 'stars' ? byStars : sort === 'visits' ? byVisits : byRecent);
}
