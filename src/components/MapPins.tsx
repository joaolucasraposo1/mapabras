import { StyleSheet, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';
import type { LatLng, StoreSummary } from '../db/types';

export const PIN = {
  visitada: '#D85A30',
  queroIr: '#1D9E75',
  galeria: '#7F77DD',
};

export function pinColor(s: StoreSummary): string {
  if (s.wantToGo && !s.excluded) return PIN.queroIr;
  if (s.kind === 'galeria') return PIN.galeria;
  return PIN.visitada;
}

type Group = { center: LatLng; items: StoreSummary[] };

export function MapPins({ groups, onPress }: { groups: Group[]; onPress: (g: Group) => void }) {
  return (
    <>
      {groups.map((g) => {
        const first = g.items[0];
        const coordinate = { latitude: g.center.lat, longitude: g.center.lng };
        if (g.items.length === 1) {
          return (
            <Marker
              key={first.id}
              coordinate={coordinate}
              pinColor={pinColor(first)}
              onPress={() => onPress(g)}
            />
          );
        }
        return (
          <Marker key={`g-${first.id}`} coordinate={coordinate} onPress={() => onPress(g)} tracksViewChanges={false}>
            <View style={[s.group, { backgroundColor: pinColor(first) }]}>
              <Text style={s.groupText}>{g.items.length}</Text>
            </View>
          </Marker>
        );
      })}
    </>
  );
}

const s = StyleSheet.create({
  group: {
    minWidth: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: 'white', paddingHorizontal: 6,
  },
  groupText: { color: 'white', fontWeight: '700', fontSize: 15 },
});
