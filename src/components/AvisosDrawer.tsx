import { useEffect, useState } from 'react';
import { Animated, Dimensions, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import type { StoreSummary } from '../db/types';
import { storeTitle } from '../lib/display';
import { googlePlaceUrl } from '../lib/route';

const WIDTH = Math.min(340, Dimensions.get('window').width * 0.86);

export function AvisosDrawer({
  open,
  stores,
  top,
  onClose,
  onFocus,
  onToggle,
  onPlan,
}: {
  open: boolean;
  stores: StoreSummary[];
  top: number;
  onClose: () => void;
  onFocus: (s: StoreSummary) => void;
  onToggle: (s: StoreSummary, on: boolean) => void;
  onPlan: () => void;
}) {
  const [x] = useState(() => new Animated.Value(WIDTH));

  useEffect(() => {
    Animated.timing(x, { toValue: open ? 0 : WIDTH, duration: 220, useNativeDriver: true }).start();
  }, [open, x]);

  return (
    <>
      {open && <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar avisos" />}
      <Animated.View
        pointerEvents={open ? 'auto' : 'none'}
        style={[s.panel, { width: WIDTH, paddingTop: top + 12, transform: [{ translateX: x }] }]}
      >
        <View style={s.head}>
          <Text style={s.title}>Avisos · Quero ir</Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <Text style={s.close}>✕</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 40 }}>
          {stores.length === 0 && (
            <Pressable onPress={onPlan}>
              <Text style={s.empty}>Nenhuma loja planejada. Toque para planejar a próxima viagem.</Text>
            </Pressable>
          )}
          {stores.map((st) => (
            <View key={st.id} style={s.item}>
              <Pressable style={{ flex: 1 }} onPress={() => onFocus(st)}>
                <Text style={s.name} numberOfLines={2}>{storeTitle(st)}</Text>
                {st.innerLocation ? <Text style={s.sub}>{st.innerLocation}</Text> : null}
                <Pressable onPress={() => Linking.openURL(googlePlaceUrl(st))} hitSlop={6}>
                  <Text style={s.link}>Ir com Google Maps</Text>
                </Pressable>
              </Pressable>
              <Switch value={st.alertOn} onValueChange={(v) => onToggle(st, v)} accessibilityLabel="Aviso" />
            </View>
          ))}
        </ScrollView>
      </Animated.View>
    </>
  );
}

const s = StyleSheet.create({
  panel: {
    position: 'absolute', right: 0, top: 0, bottom: 0, backgroundColor: 'white', paddingHorizontal: 14,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 19, fontWeight: '600' },
  close: { fontSize: 20, color: '#555' },
  empty: { fontSize: 15, color: '#185FA5' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#f6f6f6', borderRadius: 12, padding: 10 },
  name: { fontSize: 16, fontWeight: '600' },
  sub: { fontSize: 13, color: '#555' },
  link: { fontSize: 14, color: '#185FA5', marginTop: 4 },
});
