// Tarefas que o iPhone executa com o app em segundo plano ou a tela apagada.
// Precisam ser definidas no escopo global, antes de qualquer tela: index.ts importa este arquivo primeiro.
import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { getAppDb } from '../db/appDb';
import { addTripPoints, getActiveTrip } from '../db/trips';
import { listStores } from '../db/stores';
import { getSetting, setSetting } from '../db/settings';
import { ALERT_TASK, TRIP_TASK } from './taskNames';
import { toTripPoints } from './points';
import { refreshRegions, refreshRegionsIfMoved } from './alerts';
import { notificationFor, REFRESH_REGION_ID, shouldNotify } from './regions';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

type LocData = { locations: Location.LocationObject[] };

TaskManager.defineTask<LocData>(TRIP_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  const db = await getAppDb();
  const trip = await getActiveTrip(db);
  if (!trip) return;
  await addTripPoints(db, trip.id, toTripPoints(data.locations));
  const l = data.locations[data.locations.length - 1];
  await refreshRegionsIfMoved(db, { lat: l.coords.latitude, lng: l.coords.longitude });
});

TaskManager.defineTask<{ eventType: Location.GeofencingEventType; region: Location.LocationRegion }>(
  ALERT_TASK,
  async ({ data, error }) => {
    if (error || !data) return;
    const db = await getAppDb();

    // Saiu da área de 300 m: recalcula quais lojas vigiar a partir de onde a pessoa está agora.
    if (data.region.identifier === REFRESH_REGION_ID) {
      if (data.eventType !== Location.GeofencingEventType.Exit) return;
      const p =
        (await Location.getLastKnownPositionAsync({ maxAge: 2 * 60 * 1000 })) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      await refreshRegions(db, { lat: p.coords.latitude, lng: p.coords.longitude });
      return;
    }

    if (data.eventType !== Location.GeofencingEventType.Enter) return;
    const store = (await listStores(db)).find((s) => s.id === data.region.identifier);
    if (!store || !store.wantToGo || !store.alertOn || store.excluded) return;
    const trip = await getActiveTrip(db);
    if (trip && store.silencedTripId === trip.id) return;
    const key = `notified:${store.id}`;
    const last = await getSetting(db, key);
    if (!shouldNotify(last ? Number(last) : null, Date.now())) return;
    await setSetting(db, key, String(Date.now()));
    await Notifications.scheduleNotificationAsync({ content: notificationFor(store), trigger: null });
  },
);
