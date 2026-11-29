import { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { DbProvider, useDb } from '../lib/dbContext';
import { getSetting, setSetting } from '../db/settings';
import { AvatarPicker } from '../components/AvatarPicker';

function AvatarGate() {
  const db = useDb();
  const [state, setState] = useState<'loading' | 'pick' | 'ok'>('loading');

  useEffect(() => {
    getSetting(db, 'avatar').then((v) => setState(v ? 'ok' : 'pick'));
  }, [db]);

  if (state === 'loading') return null;
  if (state === 'pick') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: 'white' }}>
        <AvatarPicker
          onPick={async (id) => {
            await setSetting(db, 'avatar', String(id));
            setState('ok');
          }}
        />
      </SafeAreaView>
    );
  }
  return (
    <Stack
      screenOptions={{
        headerBackTitle: 'Voltar',
        headerTransparent: false,
        headerStyle: { backgroundColor: 'white' },
        contentStyle: { backgroundColor: 'white' },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="marcar" options={{ presentation: 'modal', title: 'Nova marcação' }} />
      <Stack.Screen name="lojas/index" options={{ title: 'Lojas' }} />
      <Stack.Screen name="lojas/[id]" options={{ title: 'Loja' }} />
      <Stack.Screen name="planejar" options={{ title: 'Próxima viagem' }} />
      <Stack.Screen name="historico" options={{ title: 'Minhas viagens' }} />
      <Stack.Screen name="viagem/[id]" options={{ title: 'Viagem' }} />
      <Stack.Screen name="ajustes" options={{ title: 'Ajustes' }} />
      <Stack.Screen name="importar" options={{ title: 'Importar mapa' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <DbProvider>
      <AvatarGate />
      <StatusBar style="dark" />
    </DbProvider>
  );
}
