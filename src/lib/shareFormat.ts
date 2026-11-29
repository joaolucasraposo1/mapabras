import type { StoreKind, StoreSummary } from '../db/types';

export type SharedStore = {
  originId: string;
  name: string | null;
  lat: number;
  lng: number;
  street: string | null;
  kind: StoreKind;
  innerLocation: string | null;
  stars: number | null;
  categories: string[];
  note: string | null;
  photo: string | null;
};

export type ShareData = { format: 'mapabras-share'; version: 1; from: string; stores: SharedStore[] };

/** Monta o arquivo de compartilhamento. Só lojas: viagens e visitas são pessoais e não vão. */
export function buildShare(stores: StoreSummary[], from: string, includePhotos: boolean): ShareData {
  return {
    format: 'mapabras-share',
    version: 1,
    from,
    stores: stores.map((s) => ({
      originId: s.originId ?? s.id,
      name: s.name,
      lat: s.lat,
      lng: s.lng,
      street: s.street,
      kind: s.kind,
      innerLocation: s.innerLocation,
      stars: s.stars,
      categories: s.categories,
      note: s.lastNote,
      photo: includePhotos ? s.lastPhoto : null,
    })),
  };
}

const str = (v: unknown) => v === null || typeof v === 'string';

function isSharedStore(v: unknown): v is SharedStore {
  if (!v || typeof v !== 'object') return false;
  const s = v as Record<string, unknown>;
  return (
    typeof s.originId === 'string' &&
    typeof s.lat === 'number' && Number.isFinite(s.lat) &&
    typeof s.lng === 'number' && Number.isFinite(s.lng) &&
    (s.kind === 'loja' || s.kind === 'galeria') &&
    (s.stars === null || (Number.isInteger(s.stars) && (s.stars as number) >= 1 && (s.stars as number) <= 5)) &&
    Array.isArray(s.categories) && s.categories.every((c) => typeof c === 'string') &&
    str(s.name) && str(s.street) && str(s.innerLocation) && str(s.note) && str(s.photo)
  );
}

export function isShareData(v: unknown): v is ShareData {
  if (!v || typeof v !== 'object') return false;
  const d = v as Partial<ShareData>;
  return (
    d.format === 'mapabras-share' &&
    d.version === 1 &&
    typeof d.from === 'string' &&
    Array.isArray(d.stores) &&
    d.stores.every(isSharedStore)
  );
}

/** Para comparar nomes: minúsculas, sem acentos, sem espaços nas pontas. */
export function normalizeTitle(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
