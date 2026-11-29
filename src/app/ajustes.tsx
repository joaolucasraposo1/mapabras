import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useDb } from '../lib/dbContext';
import { getSetting, setSetting } from '../db/settings';
import { exportAll, importAll } from '../db/transfer';
import { listVisits } from '../db/visits';
import { packZip, unpackZip } from '../lib/backupFormat';
import { pickFileBytes, readPhotos, shareBytes, today, writePhotos } from '../lib/files';
import { AvatarPicker } from '../components/AvatarPicker';
import type { AvatarId } from '../components/Avatar';
import { CompartilharSection } from '../components/CompartilharSection';

export default function AjustesScreen() {
  const db = useDb();
  const [avatar, setAvatar] = useState<AvatarId | null>(null);
  const [lastBackup, setLastBackup] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const a = await getSetting(db, 'avatar');
    setAvatar(a ? (Number(a) as AvatarId) : null);
    const b = await getSetting(db, 'lastBackupAt');
    setLastBackup(b ? Number(b) : null);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  async function exportar() {
    setBusy('Preparando o backup…');
    try {
      const data = await exportAll(db);
      const photos = await readPhotos((await listVisits(db)).flatMap((v) => (v.photo ? [v.photo] : [])));
      await shareBytes(`MapaBRAS-backup-${today()}.zip`, packZip(data, photos), 'application/zip');
      await setSetting(db, 'lastBackupAt', String(Date.now()));
      await reload();
    } catch (e) {
      Alert.alert('Não foi possível fazer o backup', (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function importar() {
    Alert.alert('Importar backup?', 'Isso substitui todos os dados do app pelos do arquivo.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Escolher arquivo',
        onPress: async () => {
          const bytes = await pickFileBytes();
          if (!bytes) return;
          setBusy('Restaurando…');
          try {
            const { json, photos } = unpackZip(bytes);
            await importAll(db, json);
            await writePhotos(photos);
            await reload();
            Alert.alert('Backup restaurado', 'Suas lojas e viagens voltaram.');
          } catch (e) {
            Alert.alert('Não foi possível restaurar', (e as Error).message);
          } finally {
            setBusy(null);
          }
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={s.wrap}>
      {busy && (
        <View style={s.busy}>
          <ActivityIndicator />
          <Text>{busy}</Text>
        </View>
      )}

      <Text style={s.h}>Backup</Text>
      <Text style={s.sub}>
        {lastBackup
          ? `Último backup: ${new Date(lastBackup).toLocaleDateString('pt-BR')}`
          : 'Você ainda não fez backup.'}{' '}
        Faça um backup antes de renovar o app no Sideloadly.
      </Text>
      <Pressable style={s.btn} onPress={exportar} disabled={!!busy}>
        <Text style={s.btnText}>Exportar backup</Text>
      </Pressable>
      <Pressable style={s.btnSec} onPress={importar} disabled={!!busy}>
        <Text style={s.btnSecText}>Importar backup</Text>
      </Pressable>

      <CompartilharSection busy={!!busy} setBusy={setBusy} />

      <Text style={s.h}>Avatar</Text>
      <AvatarPicker
        current={avatar}
        onPick={async (id) => {
          await setSetting(db, 'avatar', String(id));
          setAvatar(id);
        }}
      />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 16, gap: 10, paddingBottom: 48 },
  busy: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#FAEEDA', padding: 12, borderRadius: 12 },
  h: { fontSize: 18, fontWeight: '600', marginTop: 16 },
  sub: { fontSize: 14, color: '#555' },
  btn: { height: 52, borderRadius: 14, backgroundColor: '#191919', alignItems: 'center', justifyContent: 'center' },
  btnText: { color: 'white', fontSize: 16, fontWeight: '600' },
  btnSec: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: '#191919', alignItems: 'center', justifyContent: 'center' },
  btnSecText: { fontSize: 16, fontWeight: '500' },
});
