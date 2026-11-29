import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useDb } from '../../lib/dbContext';
import { getTrip, listTripPoints } from '../../db/trips';
import { listVisits } from '../../db/visits';
import type { Trip, TripPoint, Visit } from '../../db/types';
import { tripSummary } from '../../lib/stats';
import { fmtDuration, fmtKm } from '../../lib/display';

export default function ViagemScreen() {
  const db = useDb();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [points, setPoints] = useState<TripPoint[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setTrip(await getTrip(db, id));
        setPoints(await listTripPoints(db, id));
        setVisits((await listVisits(db)).filter((v) => v.tripId === id));
      })();
    }, [db, id]),
  );

  if (!trip) return null;
  const sum = tripSummary(points, visits, trip);
  const all = [...points, ...visits];
  const region = all.length
    ? {
        latitude: all.reduce((a, p) => a + p.lat, 0) / all.length,
        longitude: all.reduce((a, p) => a + p.lng, 0) / all.length,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012,
      }
    : { latitude: -23.5432, longitude: -46.6205, latitudeDelta: 0.012, longitudeDelta: 0.012 };

  return (
    <View style={{ flex: 1 }}>
      <MapView style={{ flex: 1 }} initialRegion={region}>
        {points.length > 1 && (
          <Polyline
            coordinates={points.map((p) => ({ latitude: p.lat, longitude: p.lng }))}
            strokeColor="#7F77DD"
            strokeWidth={5}
          />
        )}
        {visits.map((v) => (
          <Marker key={v.id} coordinate={{ latitude: v.lat, longitude: v.lng }} pinColor="#D85A30" title={v.note ?? undefined} />
        ))}
      </MapView>
      <View style={s.box}>
        <Text style={s.title}>Resumo da viagem</Text>
        <Text style={s.line}>
          {fmtDuration(sum.durationMin * 60000)} · {fmtKm(sum.km)} · {sum.stops} parada(s)
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  box: { position: 'absolute', left: 12, right: 12, bottom: 32, backgroundColor: 'white', borderRadius: 14, padding: 16 },
  title: { fontSize: 18, fontWeight: '600' },
  line: { fontSize: 16, marginTop: 4 },
});
