import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { useDb } from '../lib/dbContext';
import {
  createStore, listCategoryNames, listStores, listWishlist, reorderWishlist, setWantToGo, updateStore,
} from '../db/stores';
import type { StoreSummary } from '../db/types';
import { EMPTY_FILTER, filterSortStores, type StoreFilter } from '../lib/storeFilter';
import { nearestNeighborOrder } from '../lib/geo';
import { googleRouteUrls } from '../lib/route';
import { storeTitle } from '../lib/display';
import { StoreFilterBar } from '../components/StoreFilterBar';
import { syncAlerts } from '../tracking/alerts';

export default function PlanejarScreen() {
  const db = useDb();
  const [wish, setWish] = useState<StoreSummary[]>([]);
  const [all, setAll] = useState<StoreSummary[]>([]);
  const [cats, setCats] = useState<string[]>([]);
  const [address, setAddress] = useState('');
  const [addrError, setAddrError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const [filter, setFilter] = useState<StoreFilter>(EMPTY_FILTER);

  const reload = useCallback(async () => {
    setWish(await listWishlist(db));
    setAll(await listStores(db));
    setCats(await listCategoryNames(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const candidates = useMemo(
    () => filterSortStores(all, filter, 'stars').filter((s) => !s.wantToGo),
    [all, filter],
  );

  async function adicionarEndereco() {
    const text = address.trim();
    if (!text) return;
    setBusy(true);
    setAddrError(null);
    try {
      const results = await Location.geocodeAsync(`${text}, São Paulo, SP`);
      if (!results.length) {
        setAddrError('Endereço não encontrado. Confira o número e a rua.');
        return;
      }
      const st = await createStore(db, {
        name: null, lat: results[0].latitude, lng: results[0].longitude, street: text, kind: 'loja',
        innerLocation: null, stars: null, sharedFrom: null, originId: null,
      });
      await setWantToGo(db, st.id, true);
      await syncAlerts(db, { ask: true });
      setAddress('');
      await reload();
    } catch {
      setAddrError('Endereço não encontrado. Confira o número e a rua.');
    } finally {
      setBusy(false);
    }
  }

  async function adicionarFiltradas() {
    for (const s of candidates) await setWantToGo(db, s.id, true);
    await syncAlerts(db, { ask: true });
    setPicking(false);
    await reload();
  }

  async function mover(i: number, delta: number) {
    const ids = wish.map((s) => s.id);
    const j = i + delta;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await reorderWishlist(db, ids);
    await reload();
  }

  async function ordemSugerida() {
    let start = wish[0] as { lat: number; lng: number } | undefined;
    try {
      const p = await Location.getLastKnownPositionAsync();
      if (p) start = { lat: p.coords.latitude, lng: p.coords.longitude };
    } catch {}
    if (!start) return;
    await reorderWishlist(db, nearestNeighborOrder(wish, start).map((s) => s.id));
    await reload();
  }

  async function abrirRota(parte: number) {
    let origin = null;
    try {
      const p = await Location.getLastKnownPositionAsync();
      if (p) origin = { lat: p.coords.latitude, lng: p.coords.longitude };
    } catch {}
    const urls = googleRouteUrls(origin, wish);
    if (urls[parte]) Linking.openURL(urls[parte]);
  }

  const partes = Math.ceil(wish.length / 10);

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.label}>Adicionar por endereço</Text>
      <View style={s.row}>
        <TextInput
          style={[s.input, { flex: 1 }]}
          value={address}
          onChangeText={(t) => {
            setAddress(t);
            setAddrError(null);
          }}
          placeholder="Rua Henrique Dias, 150"
          onSubmitEditing={adicionarEndereco}
          returnKeyType="done"
        />
        <Pressable style={s.addBtn} onPress={adicionarEndereco} disabled={busy}>
          {busy ? <ActivityIndicator color="white" /> : <Text style={s.addText}>+</Text>}
        </Pressable>
      </View>
      {addrError ? <Text style={s.error}>{addrError}</Text> : null}

      <Pressable onPress={() => setPicking(!picking)}>
        <Text style={s.link}>{picking ? 'Fechar' : 'Adicionar das minhas lojas (por categoria e estrelas)'}</Text>
      </Pressable>
      {picking && (
        <View style={s.box}>
          <StoreFilterBar filter={filter} categories={cats} onFilter={setFilter} />
          <Pressable
            style={[s.btnSec, !candidates.length && { opacity: 0.5 }]}
            onPress={adicionarFiltradas}
            disabled={!candidates.length}
          >
            <Text style={s.btnSecText}>Adicionar {candidates.length} loja(s) à lista</Text>
          </Pressable>
        </View>
      )}

      <Text style={s.label}>Quero ir ({wish.length})</Text>
      {wish.length === 0 && <Text style={s.sub}>Nenhuma loja planejada ainda.</Text>}
      {wish.map((st, i) => (
        <View key={st.id} style={s.item}>
          <Text style={s.num}>{i + 1}</Text>
          <Pressable style={{ flex: 1 }} onPress={() => router.push(`/lojas/${st.id}`)}>
            <Text style={s.title} numberOfLines={1}>{storeTitle(st)}</Text>
            <Text style={s.sub} numberOfLines={1}>
              {[st.innerLocation, st.categories.join(', '), !st.alertOn && 'aviso desligado'].filter(Boolean).join(' · ')}
            </Text>
          </Pressable>
          <Pressable hitSlop={6} onPress={() => mover(i, -1)} accessibilityLabel="Subir">
            <Text style={s.arrow}>▲</Text>
          </Pressable>
          <Pressable hitSlop={6} onPress={() => mover(i, 1)} accessibilityLabel="Descer">
            <Text style={s.arrow}>▼</Text>
          </Pressable>
          <Pressable
            hitSlop={6}
            onPress={() =>
              Alert.alert('Tirar da lista?', storeTitle(st), [
                { text: 'Cancelar', style: 'cancel' },
                {
                  text: 'Tirar',
                  onPress: async () => {
                    await setWantToGo(db, st.id, false);
                    await updateStore(db, st.id, { silencedTripId: null });
                    await syncAlerts(db);
                    await reload();
                  },
                },
              ])
            }
            accessibilityLabel="Tirar da lista"
          >
            <Text style={s.arrow}>✕</Text>
          </Pressable>
        </View>
      ))}

      {wish.length > 1 && (
        <Pressable style={s.btnSec} onPress={ordemSugerida}>
          <Text style={s.btnSecText}>Ordem sugerida (mais perto primeiro)</Text>
        </Pressable>
      )}
      {Array.from({ length: partes }, (_, p) => (
        <Pressable key={p} style={s.btn} onPress={() => abrirRota(p)}>
          <Text style={s.btnText}>Abrir rota no Google Maps{partes > 1 ? ` · Parte ${p + 1}` : ''}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 16, gap: 10, paddingBottom: 48 },
  label: { fontSize: 14, fontWeight: '600', color: '#444', marginTop: 8 },
  sub: { fontSize: 13, color: '#555' },
  row: { flexDirection: 'row', gap: 8 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 12, padding: 12, fontSize: 17 },
  addBtn: { width: 52, borderRadius: 12, backgroundColor: '#191919', alignItems: 'center', justifyContent: 'center' },
  addText: { color: 'white', fontSize: 26 },
  error: { color: '#A32D2D', fontSize: 14 },
  link: { color: '#185FA5', fontSize: 15, fontWeight: '500' },
  box: { gap: 10, backgroundColor: '#f6f6f6', borderRadius: 12, padding: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#f6f6f6', borderRadius: 12, padding: 10 },
  num: { fontSize: 16, fontWeight: '700', width: 22, color: '#1D9E75' },
  title: { fontSize: 16, fontWeight: '600' },
  arrow: { fontSize: 18, color: '#555', paddingHorizontal: 4 },
  btn: { height: 54, borderRadius: 14, backgroundColor: '#191919', alignItems: 'center', justifyContent: 'center' },
  btnText: { color: 'white', fontSize: 16, fontWeight: '600' },
  btnSec: { height: 50, borderRadius: 14, borderWidth: 1, borderColor: '#191919', alignItems: 'center', justifyContent: 'center' },
  btnSecText: { fontSize: 15, fontWeight: '500' },
});
