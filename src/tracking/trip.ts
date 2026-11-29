import { Alert } from 'react-native';
import * as Location from 'expo-location';
import type { Db } from '../db/db';
import type { Trip } from '../db/types';
import { endTrip, getActiveTrip, startTrip } from '../db/trips';
import { TRIP_TASK } from './taskNames';
import { syncAlerts } from './alerts';

/** Pede "Sempre" para a localização. Devolve false (e explica) se a pessoa não deixar. */
export async function ensureBackgroundPermission(): Promise<boolean> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') {
    Alert.alert('Localização desligada', 'Ative a localização para o Mapa BRAS nos Ajustes do iPhone.');
    return false;
  }
  const bg = await Location.requestBackgroundPermissionsAsync();
  if (bg.status !== 'granted') {
    Alert.alert(
      'Falta permitir "Sempre"',
      'Para gravar com a tela apagada: Ajustes > Mapa BRAS > Localização > Sempre.',
    );
    return false;
  }
  return true;
}

export async function startTripTracking(): Promise<void> {
  if (await Location.hasStartedLocationUpdatesAsync(TRIP_TASK)) return;
  await Location.startLocationUpdatesAsync(TRIP_TASK, {
    accuracy: Location.Accuracy.High,
    distanceInterval: 12,
    activityType: Location.ActivityType.Fitness,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
  });
}

/** Começa a viagem e a gravação do caminho com a tela apagada. */
export async function beginTrip(db: Db): Promise<Trip | null> {
  if (!(await ensureBackgroundPermission())) return null;
  const trip = await startTrip(db);
  await startTripTracking();
  await syncAlerts(db);
  return trip;
}

/** Encerra a viagem ativa, para a gravação e devolve o id da viagem (ou null se não havia). */
export async function finishTrip(db: Db): Promise<string | null> {
  if (await Location.hasStartedLocationUpdatesAsync(TRIP_TASK)) {
    await Location.stopLocationUpdatesAsync(TRIP_TASK);
  }
  const t = await getActiveTrip(db);
  if (t) await endTrip(db, t.id);
  await syncAlerts(db);
  return t?.id ?? null;
}

/** Viagem aberta mas sem gravação rodando (por exemplo, depois que o iPhone reiniciou)? */
export async function tripNeedsResume(db: Db): Promise<boolean> {
  return !!(await getActiveTrip(db)) && !(await Location.hasStartedLocationUpdatesAsync(TRIP_TASK));
}
