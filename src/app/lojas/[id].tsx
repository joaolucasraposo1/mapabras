import { useCallback, useState } from 'react';
import { Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useDb } from '../../lib/dbContext';
import {
  deleteStore, listCategoryNames, listStores, setCategories, setWantToGo, updateStore,
} from '../../db/stores';
import { listVisits } from '../../db/visits';
import type { StoreSummary, Visit } from '../../db/types';
import { storeTitle } from '../../lib/display';
import { googlePlaceUrl } from '../../lib/route';
import { deletePhotos, photoUri } from '../../lib/photos';
import { StarRating } from '../../components/StarRating';
import { syncAlerts } from '../../tracking/alerts';
import { CategoryPicker } from '../../components/CategoryPicker';

const fmtDate = (t: number) =>
  new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

export default function LojaScreen() {
  const db = useDb();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [store, setStore] = useState<StoreSummary | null>(null);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [cats, setCats] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [inner, setInner] = useState('');

  const reload = useCallback(async () => {
    const st = (await listStores(db)).find((x) => x.id === id) ?? null;
    setStore(st);
    setName(st?.name ?? '');
    setInner(st?.innerLocation ?? '');
    setVisits(await listVisits(db, id));
    setCats(await listCategoryNames(db));
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  if (!store) return null;

  const patch = async (p: Partial<StoreSummary>) => {
    await updateStore(db, store.id, p);
    await reload();
  };

  function apagar() {
    Alert.alert('Apagar loja?', 'Apagar esta loja e todas as visitas? Não dá para desfazer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          let photos: string[] = [];
          await db.tx(async () => {
            photos = await deleteStore(db, store!.id);
          });
          deletePhotos(photos);
          router.back();
        },
      },
    ]);
  }

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: storeTitle(store) }} />

      <Text style={s.label}>Nome (opcional)</Text>
      <TextInput
        style={s.input}
        value={name}
        onChangeText={setName}
        onEndEditing={() => patch({ name: name.trim() || null })}
        placeholder={storeTitle({ ...store, name: null })}
      />
      {store.kind === 'galeria' && (
        <>
          <Text style={s.label}>Galeria, andar, box</Text>
          <TextInput
            style={s.input}
            value={inner}
            onChangeText={setInner}
            onEndEditing={() => patch({ innerLocation: inner.trim() || null })}
          />
        </>
      )}
      <Text style={s.sub}>
        {[store.street, `${store.visitCount} visita(s)`, store.sharedFrom && `Compartilhada por ${store.sharedFrom}`]
          .filter(Boolean)
          .join(' · ')}
      </Text>

      <Text style={s.label}>Nota</Text>
      <StarRating value={store.stars} onChange={(v) => patch({ stars: v })} />

      <Text style={s.label}>Categorias</Text>
      <CategoryPicker
        selected={store.categories}
        suggestions={cats}
        onChange={async (names) => {
          await setCategories(db, store.id, names);
          await reload();
        }}
      />

      <View style={s.buttons}>
        <Pressable style={s.btn} onPress={() => Linking.openURL(googlePlaceUrl(store))}>
          <Text style={s.btnText}>Ir com Google Maps</Text>
        </Pressable>
        {!store.excluded && (
          <Pressable
            style={[s.btnSec, store.wantToGo && s.btnOn]}
            onPress={async () => {
              await setWantToGo(db, store.id, !store.wantToGo);
              await syncAlerts(db, { ask: !store.wantToGo });
              await reload();
            }}
          >
            <Text style={[s.btnSecText, store.wantToGo && { color: 'white' }]}>
              {store.wantToGo ? '✓ Na lista Quero ir' : 'Quero ir aqui'}
            </Text>
          </Pressable>
        )}
        <Pressable
          style={s.btnSec}
          onPress={async () => {
            if (store.excluded) await patch({ excluded: false });
            else {
              await setWantToGo(db, store.id, false);
              await patch({ excluded: true });
            }
          }}
        >
          <Text style={s.btnSecText}>{store.excluded ? 'Voltar a incluir nos trajetos' : 'Excluir dos trajetos futuros'}</Text>
        </Pressable>
      </View>

      <Text style={s.label}>Visitas</Text>
      {visits.length === 0 && <Text style={s.sub}>Ainda não visitada.</Text>}
      {visits.map((v) => (
        <View key={v.id} style={s.visit}>
          {v.photo ? <Image source={{ uri: photoUri(v.photo) }} style={s.photo} /> : null}
          <Text style={s.sub}>{fmtDate(v.at)}</Text>
          {v.note ? <Text style={s.note}>{v.note}</Text> : null}
        </View>
      ))}

      <Pressable style={s.danger} onPress={apagar}>
        <Text style={s.dangerText}>Apagar loja</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 16, gap: 10, paddingBottom: 48 },
  label: { fontSize: 14, fontWeight: '600', color: '#444', marginTop: 8 },
  sub: { fontSize: 14, color: '#555' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 12, padding: 12, fontSize: 17 },
  buttons: { gap: 8, marginTop: 8 },
  btn: { height: 52, borderRadius: 14, backgroundColor: '#191919', alignItems: 'center', justifyContent: 'center' },
  btnText: { color: 'white', fontSize: 17, fontWeight: '600' },
  btnSec: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: '#191919', alignItems: 'center', justifyContent: 'center' },
  btnOn: { backgroundColor: '#1D9E75', borderColor: '#1D9E75' },
  btnSecText: { fontSize: 16, fontWeight: '500' },
  visit: { backgroundColor: '#f6f6f6', borderRadius: 12, padding: 10, gap: 6 },
  photo: { width: '100%', height: 220, borderRadius: 10 },
  note: { fontSize: 16 },
  danger: { marginTop: 24, alignItems: 'center', padding: 14 },
  dangerText: { color: '#A32D2D', fontSize: 16, fontWeight: '600' },
});
