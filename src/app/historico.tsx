import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useDb } from '../lib/dbContext';
import { listTripPoints, listTrips } from '../db/trips';
import { listVisits } from '../db/visits';
import { listStores } from '../db/stores';
import type { Trip, TripPoint, Visit } from '../db/types';
import { lastTripsStats, tripSummary } from '../lib/stats';
import { fmtDuration, fmtKm } from '../lib/display';

type Data = {
  trips: Trip[];
  pointsByTrip: Record<string, TripPoint[]>;
  visits: Visit[];
  stats: ReturnType<typeof lastTripsStats>;
};

const fmtDay = (t: number) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

export default function HistoricoScreen() {
  const db = useDb();
  const [data, setData] = useState<Data | null>(null);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const trips = await listTrips(db, 5);
        const pointsByTrip: Record<string, TripPoint[]> = {};
        for (const t of trips) pointsByTrip[t.id] = await listTripPoints(db, t.id);
        const visits = await listVisits(db);
        const stores = await listStores(db);
        setData({ trips, pointsByTrip, visits, stats: lastTripsStats({ trips, pointsByTrip, visits, stores }) });
      })();
    }, [db]),
  );

  if (!data) return null;
  if (!data.trips.length) {
    return <Text style={s.empty}>Nenhuma viagem ainda. Toque em “Começar viagem” no mapa quando chegar ao Brás.</Text>;
  }
  const { stats } = data;

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.wrap}>
      <Text style={s.sub}>Últimas {data.trips.length} viagem(ns)</Text>
      <View style={s.cards}>
        <View style={s.card}>
          <Text style={s.cardLabel}>Andei</Text>
          <Text style={s.cardValue}>{fmtKm(stats.km)}</Text>
        </View>
        <View style={s.card}>
          <Text style={s.cardLabel}>Paradas</Text>
          <Text style={s.cardValue}>{stats.stops}</Text>
        </View>
      </View>

      <Text style={s.h}>Ruas onde mais parei</Text>
      {stats.topStreets.length === 0 && <Text style={s.sub}>Nenhuma parada ainda.</Text>}
      {stats.topStreets.map((r) => (
        <View key={r.street} style={s.row}>
          <Text style={s.rowText}>{r.street}</Text>
          <View style={[s.bar, { width: 12 + (r.count / stats.topStreets[0].count) * 90 }]} />
          <Text style={s.count}>{r.count}</Text>
        </View>
      ))}

      <Text style={s.h}>Lojas onde mais voltei</Text>
      {stats.topStores.map((r) => (
        <Pressable key={r.storeId} style={s.row} onPress={() => router.push(`/lojas/${r.storeId}`)}>
          <Text style={s.rowText} numberOfLines={1}>{r.title}</Text>
          <Text style={s.count}>{r.count}x</Text>
        </Pressable>
      ))}

      <Text style={s.h}>Viagens</Text>
      {data.trips.map((t) => {
        const sum = tripSummary(data.pointsByTrip[t.id] ?? [], data.visits, t);
        return (
          <Pressable key={t.id} style={s.trip} onPress={() => router.push(`/viagem/${t.id}`)}>
            <Text style={s.rowText}>
              {fmtDay(t.startedAt)}
              {t.endedAt ? '' : ' · em andamento'}
            </Text>
            <Text style={s.sub}>
              {fmtDuration(sum.durationMin * 60000)} · {fmtKm(sum.km)} · {sum.stops} parada(s)
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 16, gap: 8, paddingBottom: 48 },
  empty: { fontSize: 16, color: '#555', textAlign: 'center', marginTop: 60, paddingHorizontal: 24 },
  sub: { fontSize: 14, color: '#555' },
  cards: { flexDirection: 'row', gap: 10 },
  card: { flex: 1, backgroundColor: '#f2f2f2', borderRadius: 12, padding: 14 },
  cardLabel: { fontSize: 13, color: '#555' },
  cardValue: { fontSize: 24, fontWeight: '600' },
  h: { fontSize: 16, fontWeight: '600', marginTop: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 0.5, borderColor: '#ddd' },
  rowText: { flex: 1, fontSize: 15 },
  bar: { height: 8, borderRadius: 4, backgroundColor: '#7F77DD' },
  count: { fontSize: 15, fontWeight: '600', minWidth: 28, textAlign: 'right' },
  trip: { backgroundColor: '#f6f6f6', borderRadius: 12, padding: 12, gap: 2 },
});
