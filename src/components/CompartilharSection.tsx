import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useDb } from '../lib/dbContext';
import { listCategoryNames, listStores } from '../db/stores';
import { getSetting, setSetting } from '../db/settings';
import type { StoreSummary } from '../db/types';
import { EMPTY_FILTER, filterSortStores, type StoreFilter } from '../lib/storeFilter';
import { buildShare } from '../lib/shareFormat';
import { packZip } from '../lib/backupFormat';
import { toKml } from '../lib/kml';
import { pickFileBytes, readPhotos, shareBytes } from '../lib/files';
import { importMapBytes, importResultText } from '../lib/importMap';
import { StoreFilterBar } from './StoreFilterBar';

export function CompartilharSection({ busy, setBusy }: { busy: boolean; setBusy: (msg: string | null) => void }) {
  const db = useDb();
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [cats, setCats] = useState<string[]>([]);
  const [filter, setFilter] = useState<StoreFilter>(EMPTY_FILTER);
  const [withPhotos, setWithPhotos] = useState(true);
  const [from, setFrom] = useState('');

  const reload = useCallback(async () => {
    setStores(await listStores(db));
    setCats(await listCategoryNames(db));
    setFrom((await getSetting(db, 'shareName')) ?? '');
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const chosen = useMemo(
    () => filterSortStores(stores, { ...filter, shared: 'all', showExcluded: false }, 'recent'),
    [stores, filter],
  );

  async function compartilhar() {
    if (!chosen.length) return;
    setBusy('Preparando o mapa…');
    try {
      const name = from.trim() || 'Mapa BRAS';
      await setSetting(db, 'shareName', name);
      const data = buildShare(chosen, name, withPhotos);
      const photos = withPhotos ? await readPhotos(data.stores.flatMap((s) => (s.photo ? [s.photo] : []))) : {};
      await shareBytes('MapaBRAS-mapa.mapabras', packZip(data, photos), 'application/zip');
    } catch (e) {
      Alert.alert('Não foi possível compartilhar', (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function exportarKml() {
    if (!chosen.length) return;
    try {
      await shareBytes('MapaBRAS.kml', toKml(chosen, `Mapa BRAS${from.trim() ? ` de ${from.trim()}` : ''}`), 'application/vnd.google-earth.kml+xml');
      Alert.alert(
        'Como abrir no Google Maps',
        '1. No computador, abra mymaps.google.com\n2. Toque em "Criar mapa"\n3. Em "Importar", escolha o arquivo MapaBRAS.kml\n\nO mapa aparece no Google Maps da pessoa, em "Você › Mapas".',
      );
    } catch (e) {
      Alert.alert('Não foi possível exportar', (e as Error).message);
    }
  }

  async function importar() {
    const bytes = await pickFileBytes();
    if (!bytes) return;
    setBusy('Importando o mapa…');
    try {
      Alert.alert('Mapa importado', importResultText(await importMapBytes(db, bytes)));
      await reload();
    } catch (e) {
      Alert.alert('Não foi possível importar', (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={{ gap: 10 }}>
      <Text style={s.h}>Compartilhar meu mapa</Text>
      <Text style={s.sub}>Vão as lojas escolhidas, com estrelas, categorias e textos. Suas viagens e seu histórico não vão.</Text>
      <TextInput style={s.input} value={from} onChangeText={setFrom} placeholder="Seu nome (aparece para quem receber)" />
      <StoreFilterBar filter={filter} categories={cats} onFilter={setFilter} />
      <View style={s.row}>
        <Text style={{ flex: 1, fontSize: 15 }}>Incluir fotos</Text>
        <Switch value={withPhotos} onValueChange={setWithPhotos} />
      </View>
      <Pressable style={[s.btn, (!chosen.length || busy) && s.off]} onPress={compartilhar} disabled={!chosen.length || busy}>
        <Text style={s.btnText}>Compartilhar {chosen.length} loja(s) · app Mapa BRAS</Text>
      </Pressable>
      <Pressable style={[s.btnSec, (!chosen.length || busy) && s.off]} onPress={exportarKml} disabled={!chosen.length || busy}>
        <Text style={s.btnSecText}>Exportar para Google Maps (quem não tem o app)</Text>
      </Pressable>
      <Pressable style={[s.btnSec, busy && s.off]} onPress={importar} disabled={busy}>
        <Text style={s.btnSecText}>Importar mapa recebido</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  h: { fontSize: 18, fontWeight: '600', marginTop: 16 },
  sub: { fontSize: 14, color: '#555' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 12, padding: 12, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
  btn: { minHeight: 52, borderRadius: 14, backgroundColor: '#191919', alignItems: 'center', justifyContent: 'center', padding: 8 },
  btnText: { color: 'white', fontSize: 15, fontWeight: '600', textAlign: 'center' },
  btnSec: { minHeight: 52, borderRadius: 14, borderWidth: 1, borderColor: '#191919', alignItems: 'center', justifyContent: 'center', padding: 8 },
  btnSecText: { fontSize: 15, fontWeight: '500', textAlign: 'center' },
  off: { opacity: 0.5 },
});
