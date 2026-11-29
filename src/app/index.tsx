import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useDb } from '../lib/dbContext';
import { listStores, updateStore } from '../db/stores';
import { getActiveTrip, listTripPoints } from '../db/trips';
import { beginTrip, finishTrip, startTripTracking, tripNeedsResume } from '../tracking/trip';
import { getSetting } from '../db/settings';
import type { LatLng, StoreSummary, Trip, TripPoint } from '../db/types';
import { clusterByDistance, pathKm } from '../lib/geo';
import { googlePlaceUrl } from '../lib/route';
import { fmtDuration, fmtKm, starsText, storeTitle } from '../lib/display';
import { Avatar, AVATAR_ANCHOR, type AvatarId } from '../components/Avatar';
import { MapPins } from '../components/MapPins';
import { AvisosDrawer } from '../components/AvisosDrawer';
import { shouldRemindBackup } from '../lib/backupFormat';
import { useAppActive } from '../lib/useAppActive';
import { syncAlerts } from '../tracking/alerts';

const temGoogle = Boolean(Constants.expoConfig?.extra?.temGoogleMaps);
const ALBRAS = { latitude: -23.5432, longitude: -46.6205 };
type Group = { center: LatLng; items: StoreSummary[] };

export default function MapaScreen() {
  const db = useDb();
  const insets = useSafeAreaInsets();
  const active = useAppActive();
  const map = useRef<MapView>(null);
  const [avatar, setAvatar] = useState<AvatarId>(6);
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [points, setPoints] = useState<TripPoint[]>([]);
  const [pos, setPos] = useState<LatLng | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [follow, setFollow] = useState(false);
  const [centered, setCentered] = useState(false);
  const [selected, setSelected] = useState<Group | null>(null);
  const [menu, setMenu] = useState(false);
  const [avisos, setAvisos] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [remindBackup, setRemindBackup] = useState(false);

  const reload = useCallback(async () => {
    const [s, t, a, b] = await Promise.all([
      listStores(db),
      getActiveTrip(db),
      getSetting(db, 'avatar'),
      getSetting(db, 'lastBackupAt'),
    ]);
    setStores(s);
    setTrip(t);
    setPoints(t ? await listTripPoints(db, t.id) : []);
    if (a) setAvatar(Number(a) as AvatarId);
    setRemindBackup(shouldRemindBackup(b ? Number(b) : null, s.length, Date.now()));
  }, [db]);

  // Só atualiza a tela enquanto o app está aberto: com a tela apagada, quem grava é a tarefa em segundo plano.
  useFocusEffect(
    useCallback(() => {
      if (!active) return;
      reload();
      setNow(Date.now());
      const timer = setInterval(() => {
        setNow(Date.now());
        reload();
      }, 10000);
      return () => clearInterval(timer);
    }, [reload, active]),
  );

  useEffect(() => {
    syncAlerts(db);
    tripNeedsResume(db).then((needs) => {
      if (!needs) return;
      Alert.alert('Sua viagem estava em andamento', 'Continuar gravando o caminho?', [
        {
          text: 'Encerrar viagem',
          style: 'destructive',
          onPress: async () => {
            await finishTrip(db);
            reload();
          },
        },
        { text: 'Continuar', onPress: () => startTripTracking() },
      ]);
    });
  }, [db, reload]);

  // GPS e bússola da tela (para o avatar) só ficam ligados com o app aberto.
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const subs: Location.LocationSubscription[] = [];
    const keep = (s: Location.LocationSubscription) => (cancelled ? s.remove() : subs.push(s));
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      if (status !== 'granted') {
        Alert.alert('Localização desligada', 'Ative a localização para o Mapa BRAS nos Ajustes do iPhone.');
        return;
      }
      keep(
        await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 3 }, (l) =>
          setPos({ lat: l.coords.latitude, lng: l.coords.longitude }),
        ),
      );
      keep(await Location.watchHeadingAsync((h) => setHeading(h.trueHeading >= 0 ? h.trueHeading : h.magHeading)));
    })();
    return () => {
      cancelled = true;
      subs.forEach((s) => s.remove());
    };
  }, [active]);

  useEffect(() => {
    if (follow && pos) map.current?.animateCamera({ center: { latitude: pos.lat, longitude: pos.lng } });
  }, [follow, pos]);

  const groups = useMemo(() => clusterByDistance(stores.filter((s) => !s.excluded), 15), [stores]);
  const wishlist = useMemo(
    () => stores.filter((s) => s.wantToGo && !s.excluded).sort((a, b) => (a.wishOrder ?? 0) - (b.wishOrder ?? 0)),
    [stores],
  );
  const km = useMemo(() => pathKm(points), [points]);

  function recenter() {
    if (!pos) return;
    if (centered) setFollow(true);
    map.current?.animateCamera({ center: { latitude: pos.lat, longitude: pos.lng }, zoom: 17 });
    setCentered(true);
  }

  async function comecarViagem() {
    const t = await beginTrip(db);
    setTrip(t);
  }

  function encerrarViagem() {
    Alert.alert('Encerrar viagem?', 'O app para de gravar o caminho e mostra o resumo do dia.', [
      { text: 'Continuar gravando', style: 'cancel' },
      {
        text: 'Encerrar',
        onPress: async () => {
          const id = await finishTrip(db);
          setTrip(null);
          setPoints([]);
          if (id) router.push(`/viagem/${id}`);
        },
      },
    ]);
  }

  function ir(path: '/lojas' | '/planejar' | '/historico' | '/ajustes') {
    setMenu(false);
    router.push(path);
  }

  return (
    <View style={s.tela}>
      <View
        style={StyleSheet.absoluteFill}
        onTouchStart={() => {
          setFollow(false);
          setCentered(false);
        }}
      >
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        provider={temGoogle ? PROVIDER_GOOGLE : undefined}
        initialRegion={{ ...ALBRAS, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
        showsUserLocation={false}
        showsPointsOfInterests
        onPress={() => setSelected(null)}
      >
        {points.length > 1 && (
          <Polyline
            coordinates={points.map((p) => ({ latitude: p.lat, longitude: p.lng }))}
            strokeColor="#7F77DD"
            strokeWidth={5}
            lineDashPattern={[8, 6]}
          />
        )}
        <MapPins groups={groups} onPress={setSelected} />
        {pos && (
          <Marker
            coordinate={{ latitude: pos.lat, longitude: pos.lng }}
            anchor={AVATAR_ANCHOR}
            zIndex={999}
            tracksViewChanges
          >
            <Avatar id={avatar} size={52} heading={heading} />
          </Marker>
        )}
      </MapView>
      </View>

      <View style={[s.topo, { top: insets.top + 8 }]}>
        <View style={s.status}>
          {trip ? (
            <Pressable onPress={encerrarViagem} accessibilityRole="button" accessibilityHint="Encerrar viagem">
              <Text style={s.statusText}>
                <Text style={{ color: '#A32D2D' }}>● </Text>Gravando · {fmtDuration(now - trip.startedAt)} · {fmtKm(km)}
              </Text>
              <Text style={s.statusHint}>Toque para encerrar a viagem</Text>
            </Pressable>
          ) : (
            <Pressable onPress={comecarViagem} accessibilityRole="button">
              <Text style={s.statusText}>Sem viagem · <Text style={s.link}>Começar viagem</Text></Text>
            </Pressable>
          )}
        </View>
        <Pressable
          style={s.roundBtn}
          onPress={() => {
            setMenu(false);
            setAvisos(true);
          }}
          accessibilityLabel="Avisos"
        >
          <Text style={s.roundText}>🔔</Text>
        </Pressable>
        <Pressable style={s.roundBtn} onPress={() => setMenu(!menu)} accessibilityLabel="Menu">
          <Text style={s.roundText}>☰</Text>
        </Pressable>
      </View>

      {remindBackup && !menu && (
        <Pressable style={[s.banner, { top: insets.top + 66 }]} onPress={() => router.push('/ajustes')}>
          <Text style={s.bannerText}>Faça um backup das suas lojas · Abrir Ajustes</Text>
        </Pressable>
      )}

      {menu && (
        <View style={[s.menu, { top: insets.top + 64 }]}>
          {([
            ['/lojas', 'Lojas'],
            ['/planejar', 'Próxima viagem'],
            ['/historico', 'Minhas viagens'],
            ['/ajustes', 'Ajustes e backup'],
          ] as const).map(([path, label]) => (
            <Pressable key={path} style={s.menuItem} onPress={() => ir(path)}>
              <Text style={s.menuText}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={[s.base, { bottom: insets.bottom + 16 }]}>
        <View style={s.baseRow}>
          <Pressable
            style={[s.roundBtn, follow && s.roundOn]}
            onPress={recenter}
            accessibilityLabel="Recentralizar no meu lugar"
          >
            <Text style={[s.roundText, follow && { color: 'white' }]}>◎</Text>
          </Pressable>
        </View>

        {selected && (
          <View style={s.card}>
            {selected.items.map((st) => (
              <View key={st.id} style={s.cardRow}>
                <Pressable style={{ flex: 1 }} onPress={() => router.push(`/lojas/${st.id}`)}>
                  <Text style={s.cardTitle}>{storeTitle(st)}</Text>
                  <Text style={s.cardSub}>
                    {[starsText(st.stars), st.innerLocation, st.categories.join(', ')].filter(Boolean).join(' · ') ||
                      `${st.visitCount} visita(s)`}
                  </Text>
                </Pressable>
                <Pressable style={s.cardBtn} onPress={() => Linking.openURL(googlePlaceUrl(st))}>
                  <Text style={s.cardBtnText}>Ir</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <Pressable style={s.marcar} onPress={() => router.push('/marcar')} accessibilityRole="button">
          <Text style={s.marcarText}>Marcar loja aqui</Text>
        </Pressable>
      </View>

      <AvisosDrawer
        open={avisos}
        stores={wishlist}
        top={insets.top}
        onClose={() => setAvisos(false)}
        onPlan={() => {
          setAvisos(false);
          router.push('/planejar');
        }}
        onFocus={(st) => {
          setAvisos(false);
          setFollow(false);
          map.current?.animateCamera({ center: { latitude: st.lat, longitude: st.lng }, zoom: 18 });
          setSelected({ center: st, items: [st] });
        }}
        onToggle={async (st, on) => {
          await updateStore(db, st.id, { alertOn: on });
          await reload();
          await syncAlerts(db);
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1 },
  topo: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', gap: 8, alignItems: 'center' },
  status: { flex: 1, backgroundColor: 'white', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14 },
  statusText: { fontSize: 16, fontWeight: '600' },
  statusHint: { fontSize: 12, color: '#666', marginTop: 2 },
  link: { color: '#185FA5' },
  roundBtn: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: 'white',
    alignItems: 'center', justifyContent: 'center',
  },
  roundOn: { backgroundColor: '#185FA5' },
  roundText: { fontSize: 22, color: '#191919' },
  banner: { position: 'absolute', left: 12, right: 12, backgroundColor: '#FAEEDA', borderRadius: 12, padding: 12 },
  bannerText: { color: '#633806', fontSize: 14, fontWeight: '500' },
  menu: { position: 'absolute', right: 12, backgroundColor: 'white', borderRadius: 14, paddingVertical: 6, minWidth: 220 },
  menuItem: { paddingVertical: 14, paddingHorizontal: 18 },
  menuText: { fontSize: 17 },
  base: { position: 'absolute', left: 12, right: 12, gap: 10 },
  baseRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  card: { backgroundColor: 'white', borderRadius: 14, padding: 8, maxHeight: 260 },
  cardRow: { flexDirection: 'row', alignItems: 'center', padding: 8, gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '600' },
  cardSub: { fontSize: 13, color: '#555', marginTop: 2 },
  cardBtn: { backgroundColor: '#191919', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16 },
  cardBtnText: { color: 'white', fontWeight: '600' },
  marcar: { height: 60, borderRadius: 16, backgroundColor: '#191919', alignItems: 'center', justifyContent: 'center' },
  marcarText: { color: 'white', fontSize: 18, fontWeight: '600' },
});
