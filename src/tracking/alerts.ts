import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import type { Db } from '../db/db';
import type { LatLng } from '../db/types';
import { listStores } from '../db/stores';
import { getActiveTrip } from '../db/trips';
import { getSetting, setSetting } from '../db/settings';
import { ALERT_TASK, WATCH_TASK } from './taskNames';
import { selectRegions, shouldRefresh } from './regions';

const hasAlways = async () => (await Location.getBackgroundPermissionsAsync()).status === 'granted';

/** Recalcula as 20 lojas vigiadas a partir de `at`. */
export async function refreshRegions(db: Db, at: LatLng): Promise<void> {
  const trip = await getActiveTrip(db);
  const regions = selectRegions(await listStores(db), at, trip?.id ?? null);
  const running = await Location.hasStartedGeofencingAsync(ALERT_TASK);
  if (!regions.length) {
    if (running) await Location.stopGeofencingAsync(ALERT_TASK);
  } else if (await hasAlways()) {
    await Location.startGeofencingAsync(ALERT_TASK, regions);
  }
  await setSetting(db, 'regionsAt', JSON.stringify(at));
}

/** Chamado a cada nova posição em segundo plano: só recalcula depois de andar 200 m. */
export async function refreshRegionsIfMoved(db: Db, at: LatLng): Promise<void> {
  const raw = await getSetting(db, 'regionsAt');
  const last = raw ? (JSON.parse(raw) as LatLng) : null;
  if (shouldRefresh(last, at)) await refreshRegions(db, at);
}

/**
 * Fora de viagem, uma vigia de baixo consumo (a cada ~300 m) mantém as 20 lojas mais próximas
 * atualizadas. Durante a viagem, a própria gravação do trajeto faz isso.
 */
async function syncWatcher(db: Db, needAlerts: boolean): Promise<void> {
  const trip = await getActiveTrip(db);
  const want = needAlerts && !trip && (await hasAlways());
  const running = await Location.hasStartedLocationUpdatesAsync(WATCH_TASK);
  if (want && !running) {
    await Location.startLocationUpdatesAsync(WATCH_TASK, {
      accuracy: Location.Accuracy.Low,
      distanceInterval: 300,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: false,
    });
  } else if (!want && running) {
    await Location.stopLocationUpdatesAsync(WATCH_TASK);
  }
}

/**
 * Liga, atualiza ou desliga os avisos conforme a lista Quero ir. Chamado pelas telas
 * (ao abrir o app, ao mudar a lista ou os avisos, ao começar ou encerrar viagem).
 */
export async function syncAlerts(db: Db, opts: { ask?: boolean } = {}): Promise<void> {
  try {
    const stores = await listStores(db);
    const needAlerts = stores.some((s) => s.wantToGo && s.alertOn && !s.excluded);
    if (needAlerts && opts.ask) {
      await Location.requestForegroundPermissionsAsync();
      await Location.requestBackgroundPermissionsAsync();
      await Notifications.requestPermissionsAsync();
    }
    const fg = await Location.getForegroundPermissionsAsync();
    if (fg.status !== 'granted') return;
    const last = await Location.getLastKnownPositionAsync();
    if (last) await refreshRegions(db, { lat: last.coords.latitude, lng: last.coords.longitude });
    await syncWatcher(db, needAlerts);
  } catch (e) {
    console.warn('Avisos não atualizados', e);
  }
}
