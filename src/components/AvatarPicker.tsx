import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar, AVATAR_IDS, type AvatarId } from './Avatar';

export function AvatarPicker({ onPick, current }: { onPick: (id: AvatarId) => void; current?: AvatarId | null }) {
  return (
    <View style={s.wrap}>
      <Text style={s.title}>Escolha o seu avatar</Text>
      <Text style={s.sub}>Ele mostra onde você está no mapa. Dá para trocar depois em Ajustes.</Text>
      <View style={s.grid}>
        {AVATAR_IDS.map((id) => (
          <Pressable
            key={id}
            onPress={() => onPick(id)}
            style={[s.cell, current === id && s.selected]}
            accessibilityLabel={`Avatar ${id}`}
          >
            <Avatar id={id} size={84} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: '600' },
  sub: { fontSize: 15, color: '#555' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center', marginTop: 12 },
  cell: { padding: 8, borderRadius: 16, borderWidth: 2, borderColor: 'transparent' },
  selected: { borderColor: '#185FA5' },
});
