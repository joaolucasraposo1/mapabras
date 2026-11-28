// Tarefas que o iPhone executa mesmo com o app fechado ou a tela apagada.
// Precisam ser definidas fora de qualquer componente (escopo global).
import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const TAREFA_TRAJETO = 'gravar-trajeto';
export const TAREFA_AVISO = 'aviso-perto';
export const CHAVE_PONTOS = 'pontos';

export type Ponto = { lat: number; lng: number; t: number };

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(
  TAREFA_TRAJETO,
  async ({ data, error }) => {
    if (error || !data) return;
    const novos: Ponto[] = data.locations.map((l) => ({
      lat: l.coords.latitude,
      lng: l.coords.longitude,
      t: l.timestamp,
    }));
    const salvo = await AsyncStorage.getItem(CHAVE_PONTOS);
    const pontos: Ponto[] = salvo ? JSON.parse(salvo) : [];
    await AsyncStorage.setItem(CHAVE_PONTOS, JSON.stringify(pontos.concat(novos)));
  },
);

TaskManager.defineTask<{ eventType: Location.GeofencingEventType; region: Location.LocationRegion }>(
  TAREFA_AVISO,
  async ({ data, error }) => {
    if (error || !data) return;
    const chegou = data.eventType === Location.GeofencingEventType.Enter;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: chegou ? 'Você está perto da loja marcada' : 'Você saiu da área da loja',
        body: chegou ? 'Teste do aviso: entrou na área de 100 m.' : 'Teste do aviso: saiu da área de 100 m.',
      },
      trigger: null,
    });
  },
);
