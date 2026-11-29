import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import type { Db } from '../db/db';
import type { LatLng } from '../db/types';
import { listStores } from '../db/stores';
import { getActiveTrip } from '../db/trips';
import { getSetting, setSetting } from '../db/settings';
import { ALERT_TASK } from './taskNames';
import { regionSignature, selectRegions, shouldRefresh } from './regions';

const hasAlways = async () => (await Location.getBackgroundPermissionsAsync()).status === 'granted';

/**
 * Recalcula as lojas vigiadas a partir de `at`. Só reinicia os avisos no iPhone quando o conjunto
 * mudou: reiniciar faz o iPhone avisar de novo as lojas onde a pessoa já está perto.
 */
export async function refreshRegions(db: Db, at: LatLng): Promise<void> {
  const trip = await getActiveTrip(db);
  const regions = selectRegions(await listStores(db), at, trip?.id ?? null);
  const running = await Location.hasStartedGeofencingAsync(ALERT_TASK);
  const sig = regionSignature(regions);
  if (!regions.length) {
    if (running) await Location.stopGeofencingAsync(ALERT_TASK);
  } else if ((!running || sig !== (await getSetting(db, 'regionSig'))) && (await hasAlways())) {
    await Location.startGeofencingAsync(ALERT_TASK, regions);
  }
  await setSetting(db, 'regionSig', sig);
  await setSetting(db, 'regionsAt', JSON.stringify(at));
}

/** Durante a viagem, a cada nova posição: só recalcula depois de andar 200 m. */
export async function refreshRegionsIfMoved(db: Db, at: LatLng): Promise<void> {
  const raw = await getSetting(db, 'regionsAt');
  const last = raw ? (JSON.parse(raw) as LatLng) : null;
  if (shouldRefresh(last, at)) await refreshRegions(db, at);
}

/**
 * Liga, atualiza ou desliga os avisos conforme a lista Quero ir. Chamado pelas telas quando a
 * pessoa muda algo (nunca em segundo plano, porque pode pedir permissão).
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
  } catch (e) {
    console.warn('Avisos não atualizados', e);
  }
}
