// App de TESTE (descartável): prova que no iPhone funcionam
// mapa do Google, GPS com tela apagada e aviso ao chegar perto de um ponto.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Circle, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { StatusBar } from 'expo-status-bar';
import { CHAVE_PONTOS, Ponto, TAREFA_AVISO, TAREFA_TRAJETO } from './tarefas';

const temGoogle = Boolean(Constants.expoConfig?.extra?.temGoogleMaps);
const SHOPPING_ALBRAS = { latitude: -23.5432, longitude: -46.6205 };

function distanciaKm(p: Ponto[]): number {
  let total = 0;
  for (let i = 1; i < p.length; i++) {
    const r = Math.PI / 180;
    const dLat = (p[i].lat - p[i - 1].lat) * r;
    const dLng = (p[i].lng - p[i - 1].lng) * r;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(p[i - 1].lat * r) * Math.cos(p[i].lat * r) * Math.sin(dLng / 2) ** 2;
    total += 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  return total;
}

export default function App() {
  const [pontos, setPontos] = useState<Ponto[]>([]);
  const [gravando, setGravando] = useState(false);
  const [aviso, setAviso] = useState<{ latitude: number; longitude: number } | null>(null);
  const mapa = useRef<MapView>(null);

  const recarregar = useCallback(async () => {
    const salvo = await AsyncStorage.getItem(CHAVE_PONTOS);
    setPontos(salvo ? JSON.parse(salvo) : []);
    setGravando(await Location.hasStartedLocationUpdatesAsync(TAREFA_TRAJETO));
  }, []);

  useEffect(() => {
    recarregar();
    const timer = setInterval(recarregar, 5000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && recarregar());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [recarregar]);

  async function pedirPermissoes(): Promise<boolean> {
    const frente = await Location.requestForegroundPermissionsAsync();
    if (frente.status !== 'granted') {
      Alert.alert('Sem permissão', 'Ative a localização para o app nos Ajustes do iPhone.');
      return false;
    }
    const fundo = await Location.requestBackgroundPermissionsAsync();
    if (fundo.status !== 'granted') {
      Alert.alert(
        'Falta "Sempre"',
        'Para gravar com a tela apagada: Ajustes > Mapa BRAS Teste > Localização > Sempre.',
      );
      return false;
    }
    await Notifications.requestPermissionsAsync();
    return true;
  }

  async function alternarGravacao() {
    if (gravando) {
      await Location.stopLocationUpdatesAsync(TAREFA_TRAJETO);
    } else {
      if (!(await pedirPermissoes())) return;
      await Location.startLocationUpdatesAsync(TAREFA_TRAJETO, {
        accuracy: Location.Accuracy.High,
        distanceInterval: 15,
        activityType: Location.ActivityType.Fitness,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
      });
    }
    recarregar();
  }

  async function criarAvisoAqui() {
    if (!(await pedirPermissoes())) return;
    const aqui = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    const centro = { latitude: aqui.coords.latitude, longitude: aqui.coords.longitude };
    await Location.startGeofencingAsync(TAREFA_AVISO, [
      { identifier: 'teste', ...centro, radius: 100, notifyOnEnter: true, notifyOnExit: true },
    ]);
    setAviso(centro);
    Alert.alert('Aviso criado', 'Afaste-se uns 200 m e volte. O iPhone deve avisar ao sair e ao voltar.');
  }

  function apagarTrajeto() {
    Alert.alert('Apagar trajeto?', 'Os pontos gravados neste teste serão apagados.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          await AsyncStorage.removeItem(CHAVE_PONTOS);
          recarregar();
        },
      },
    ]);
  }

  const linha = pontos.map((p) => ({ latitude: p.lat, longitude: p.lng }));

  return (
    <View style={s.tela}>
      <MapView
        ref={mapa}
        style={StyleSheet.absoluteFill}
        provider={temGoogle ? PROVIDER_GOOGLE : undefined}
        initialRegion={{ ...SHOPPING_ALBRAS, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
        showsUserLocation
        showsMyLocationButton
      >
        {linha.length > 1 && <Polyline coordinates={linha} strokeColor="#7F77DD" strokeWidth={5} />}
        {aviso && (
          <Circle center={aviso} radius={100} strokeColor="#1D9E75" fillColor="rgba(29,158,117,0.15)" />
        )}
      </MapView>

      <View style={s.topo}>
        <Text style={s.info}>
          {gravando ? '● Gravando' : 'Parado'} · {distanciaKm(pontos).toFixed(2)} km · {pontos.length} pontos
        </Text>
        <Text style={s.mini}>Mapa: {temGoogle ? 'Google' : 'Apple (sem chave do Google)'}</Text>
      </View>

      <View style={s.base}>
        <Pressable style={[s.botao, gravando && s.botaoParar]} onPress={alternarGravacao}>
          <Text style={s.textoBotao}>{gravando ? 'Parar gravação' : 'Começar a gravar trajeto'}</Text>
        </Pressable>
        <View style={s.linhaBotoes}>
          <Pressable style={[s.botao, s.secundario]} onPress={criarAvisoAqui}>
            <Text style={s.textoSec}>Criar aviso aqui</Text>
          </Pressable>
          <Pressable style={[s.botao, s.secundario]} onPress={apagarTrajeto}>
            <Text style={s.textoSec}>Apagar trajeto</Text>
          </Pressable>
        </View>
      </View>
      <StatusBar style="dark" />
    </View>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1 },
  topo: {
    position: 'absolute', top: 60, left: 16, right: 16,
    backgroundColor: 'white', borderRadius: 14, padding: 12,
  },
  info: { fontSize: 16, fontWeight: '600' },
  mini: { fontSize: 12, color: '#666', marginTop: 2 },
  base: { position: 'absolute', bottom: 40, left: 16, right: 16, gap: 10 },
  linhaBotoes: { flexDirection: 'row', gap: 10 },
  botao: {
    flex: 1, height: 54, borderRadius: 14, backgroundColor: '#191919',
    alignItems: 'center', justifyContent: 'center',
  },
  botaoParar: { backgroundColor: '#A32D2D' },
  textoBotao: { color: 'white', fontSize: 16, fontWeight: '600' },
  secundario: { backgroundColor: 'white' },
  textoSec: { color: '#191919', fontSize: 15, fontWeight: '500' },
});
