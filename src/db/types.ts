export type LatLng = { lat: number; lng: number };
export type StoreKind = 'loja' | 'galeria';
export type Store = {
  id: string;
  name: string | null;
  lat: number;
  lng: number;
  street: string | null;
  kind: StoreKind;
  innerLocation: string | null;
  stars: number | null;
  excluded: boolean;
  wantToGo: boolean;
  wishOrder: number | null;
  alertOn: boolean;
  silencedTripId: string | null;
  sharedFrom: string | null;
  originId: string | null;
  createdAt: number;
};
export type Visit = {
  id: string;
  storeId: string;
  tripId: string | null;
  at: number;
  note: string | null;
  photo: string | null;
  lat: number;
  lng: number;
};
export type StoreSummary = Store & {
  categories: string[];
  visitCount: number;
  lastVisitAt: number | null;
  lastNote: string | null;
  lastPhoto: string | null;
};
export type Trip = { id: string; startedAt: number; endedAt: number | null };
export type TripPoint = LatLng & { t: number };
