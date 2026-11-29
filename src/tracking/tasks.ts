// Tarefas que o iPhone executa com o app em segundo plano ou a tela apagada.
// Precisam ser definidas no escopo global, antes de qualquer tela (importado no topo do _layout).
import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { getAppDb } from '../db/appDb';
import { addTripPoints, getActiveTrip } from '../db/trips';
import { listStores } from '../db/stores';
import { ALERT_TASK, TRIP_TASK, WATCH_TASK } from './taskNames';
import { toTripPoints } from './points';
import { refreshRegionsIfMoved } from './alerts';
import { notificationFor } from './regions';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

type LocData = { locations: Location.LocationObject[] };

const lastOf = (d: LocData) => {
  const l = d.locations[d.locations.length - 1];
  return { lat: l.coords.latitude, lng: l.coords.longitude };
};

TaskManager.defineTask<LocData>(TRIP_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  const db = await getAppDb();
  const trip = await getActiveTrip(db);
  if (!trip) return;
  await addTripPoints(db, trip.id, toTripPoints(data.locations));
  await refreshRegionsIfMoved(db, lastOf(data));
});

TaskManager.defineTask<LocData>(WATCH_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  await refreshRegionsIfMoved(await getAppDb(), lastOf(data));
});

TaskManager.defineTask<{ eventType: Location.GeofencingEventType; region: Location.LocationRegion }>(
  ALERT_TASK,
  async ({ data, error }) => {
    if (error || !data || data.eventType !== Location.GeofencingEventType.Enter) return;
    const db = await getAppDb();
    const store = (await listStores(db)).find((s) => s.id === data.region.identifier);
    if (!store || !store.wantToGo || !store.alertOn || store.excluded) return;
    const trip = await getActiveTrip(db);
    if (trip && store.silencedTripId === trip.id) return;
    await Notifications.scheduleNotificationAsync({ content: notificationFor(store), trigger: null });
  },
);
