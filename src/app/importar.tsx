import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { File } from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';
import { useDb } from '../lib/dbContext';
import { importMapBytes, importResultText } from '../lib/importMap';

export default function ImportarScreen() {
  const db = useDb();
  const { uri } = useLocalSearchParams<{ uri?: string }>();
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!uri) {
        setMsg('Nenhum arquivo recebido.');
        return;
      }
      try {
        const bytes = await new File(uri).bytes();
        setMsg(importResultText(await importMapBytes(db, bytes)));
      } catch (e) {
        setMsg(`Não foi possível importar: ${(e as Error).message}`);
      }
    })();
  }, [db, uri]);

  return (
    <View style={s.wrap}>
      {msg ? <Text style={s.text}>{msg}</Text> : <ActivityIndicator />}
      {msg && (
        <Pressable style={s.btn} onPress={() => router.replace('/')}>
          <Text style={s.btnText}>Ver no mapa</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: 24, gap: 16, justifyContent: 'center' },
  text: { fontSize: 18, textAlign: 'center' },
  btn: { height: 52, borderRadius: 14, backgroundColor: '#191919', alignItems: 'center', justifyContent: 'center' },
  btnText: { color: 'white', fontSize: 16, fontWeight: '600' },
});
