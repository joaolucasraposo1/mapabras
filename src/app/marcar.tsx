import { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useDb } from '../lib/dbContext';
import { createStore, listStores } from '../db/stores';
import { addVisit } from '../db/visits';
import { getActiveTrip } from '../db/trips';
import { beginTrip } from '../tracking/trip';
import { syncAlerts } from '../tracking/alerts';
import type { LatLng, StoreKind, StoreSummary } from '../db/types';
import { resolveMarkPosition, sameStoreCandidates, validateMark } from '../lib/sameStore';
import { savePhoto, photoUri } from '../lib/photos';
import { storeTitle } from '../lib/display';

const toLatLng = (l: Location.LocationObject | null): LatLng | null =>
  l ? { lat: l.coords.latitude, lng: l.coords.longitude } : null;

export default function MarcarScreen() {
  const db = useDb();
  const [pos, setPos] = useState<LatLng | null>(null);
  const [posError, setPosError] = useState<string | null>(null);
  const [street, setStreet] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [kind, setKind] = useState<StoreKind>('loja');
  const [inner, setInner] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [candidates, setCandidates] = useState<StoreSummary[] | null>(null);

  useEffect(() => {
    (async () => {
      const last = await Location.getLastKnownPositionAsync();
      let current: Location.LocationObject | null = null;
      try {
        current = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
          new Promise<null>((r) => setTimeout(() => r(null), 8000)),
        ]);
      } catch {
        current = null;
      }
      const res = resolveMarkPosition(toLatLng(current), toLatLng(last));
      if (!res.ok) {
        setPosError(res.message);
        return;
      }
      setPos(res.pos);
      try {
        const [addr] = await Location.reverseGeocodeAsync({ latitude: res.pos.lat, longitude: res.pos.lng });
        setStreet(addr?.street ?? addr?.name ?? null);
      } catch {
        setStreet(null);
      }
    })();
  }, []);

  async function tirarFoto() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Câmera desligada', 'Ative a câmera para o Mapa BRAS nos Ajustes do iPhone.');
      return;
    }
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    setBusy(true);
    try {
      setPhoto(await savePhoto(a.uri, a.width, a.height));
      setError(null);
    } finally {
      setBusy(false);
    }
  }

  async function perguntarViagem(): Promise<string | null> {
    const trip = await getActiveTrip(db);
    if (trip) return trip.id;
    return new Promise((resolve) =>
      Alert.alert('Começar viagem agora?', 'Assim o app grava o seu caminho e conta esta parada.', [
        { text: 'Agora não', style: 'cancel', onPress: () => resolve(null) },
        { text: 'Começar', onPress: async () => resolve((await beginTrip(db))?.id ?? null) },
      ]),
    );
  }

  async function salvar(existing: StoreSummary | null) {
    if (!pos) return;
    setBusy(true);
    try {
      const tripId = await perguntarViagem();
      let storeId = existing?.id;
      if (!storeId) {
        const st = await createStore(db, {
          name: null, lat: pos.lat, lng: pos.lng, street, kind,
          innerLocation: kind === 'galeria' && inner.trim() ? inner.trim() : null,
          stars: null, sharedFrom: null, originId: null,
        });
        storeId = st.id;
      }
      await addVisit(db, {
        storeId, tripId, at: Date.now(), note: note.trim() || null, photo, lat: pos.lat, lng: pos.lng,
      });
      await syncAlerts(db);
      router.back();
    } finally {
      setBusy(false);
    }
  }

  async function aoSalvar() {
    const msg = validateMark({ note, photo });
    if (msg) {
      setError(msg);
      return;
    }
    if (!pos) return;
    const near = sameStoreCandidates(await listStores(db), pos);
    if (near.length) setCandidates(near);
    else await salvar(null);
  }

  if (posError) {
    return (
      <View style={s.center}>
        <Text style={s.big}>{posError}</Text>
        <Pressable style={s.btnSec} onPress={() => router.back()}>
          <Text style={s.btnSecText}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  if (candidates) {
    return (
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.wrap}>
        <Text style={s.big}>É a mesma loja?</Text>
        <Text style={s.sub}>Já existe loja marcada aqui perto.</Text>
        {candidates.map((c) => (
          <Pressable key={c.id} style={s.option} onPress={() => salvar(c)} disabled={busy}>
            <Text style={s.optionTitle}>{storeTitle(c)}</Text>
            {c.innerLocation ? <Text style={s.sub}>{c.innerLocation}</Text> : null}
          </Pressable>
        ))}
        <Pressable style={s.btnSec} onPress={() => salvar(null)} disabled={busy}>
          <Text style={s.btnSecText}>Não, é outra loja</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
        <Text style={s.sub}>{pos ? `📍 ${street ?? 'Endereço não identificado'} · agora` : 'Procurando sua localização…'}</Text>

        <Pressable style={s.photo} onPress={tirarFoto} accessibilityLabel="Tirar foto">
          {busy && !photo ? (
            <ActivityIndicator />
          ) : photo ? (
            <Image source={{ uri: photoUri(photo) }} style={s.photoImg} />
          ) : (
            <Text style={s.photoText}>📷  Tirar foto (opcional)</Text>
          )}
        </Pressable>

        <TextInput
          style={s.input}
          value={note}
          onChangeText={(t) => {
            setNote(t);
            setError(null);
          }}
          placeholder="Blusas a R$10"
          multiline
        />

        <View style={s.row}>
          {(['loja', 'galeria'] as const).map((k) => (
            <Pressable key={k} style={[s.chip, kind === k && s.chipOn]} onPress={() => setKind(k)}>
              <Text style={[s.chipText, kind === k && s.chipTextOn]}>{k === 'loja' ? 'Loja' : 'Galeria'}</Text>
            </Pressable>
          ))}
        </View>
        {kind === 'galeria' && (
          <TextInput style={s.input} value={inner} onChangeText={setInner} placeholder="Galeria Pagé, 2º andar, box 45" />
        )}

        {error ? <Text style={s.error}>{error}</Text> : null}

        <Pressable style={[s.btn, (!pos || busy) && { opacity: 0.5 }]} onPress={aoSalvar} disabled={!pos || busy}>
          <Text style={s.btnText}>Salvar</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  center: { flex: 1, padding: 24, gap: 16, justifyContent: 'center' },
  big: { fontSize: 20, fontWeight: '600' },
  sub: { fontSize: 14, color: '#555' },
  photo: {
    height: 180, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: '#999',
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  photoImg: { width: '100%', height: '100%' },
  photoText: { fontSize: 16, color: '#555' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 12, padding: 12, fontSize: 17, minHeight: 48 },
  row: { flexDirection: 'row', gap: 8 },
  chip: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 20, backgroundColor: '#eee' },
  chipOn: { backgroundColor: '#185FA5' },
  chipText: { fontSize: 15 },
  chipTextOn: { color: 'white', fontWeight: '600' },
  error: { color: '#A32D2D', fontSize: 14 },
  btn: { height: 56, borderRadius: 14, backgroundColor: '#191919', alignItems: 'center', justifyContent: 'center' },
  btnText: { color: 'white', fontSize: 18, fontWeight: '600' },
  btnSec: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: '#191919', alignItems: 'center', justifyContent: 'center' },
  btnSecText: { fontSize: 17, fontWeight: '500' },
  option: { padding: 14, borderRadius: 12, backgroundColor: '#f2f2f2' },
  optionTitle: { fontSize: 17, fontWeight: '600' },
});
