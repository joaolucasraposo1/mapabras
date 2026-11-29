// Tarefas que o iPhone executa com o app em segundo plano ou a tela apagada.
// Precisam ser definidas no escopo global, antes de qualquer tela (importado no topo do _layout).
import * as TaskManager from 'expo-task-manager';
import type * as Location from 'expo-location';
import { getAppDb } from '../db/appDb';
import { addTripPoints, getActiveTrip } from '../db/trips';
import { TRIP_TASK } from './taskNames';
import { toTripPoints } from './points';
import { refreshRegionsIfMoved } from './alerts';

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TRIP_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  const db = await getAppDb();
  const trip = await getActiveTrip(db);
  if (!trip) return;
  await addTripPoints(db, trip.id, toTripPoints(data.locations));
  const last = data.locations[data.locations.length - 1];
  await refreshRegionsIfMoved(db, { lat: last.coords.latitude, lng: last.coords.longitude });
});
