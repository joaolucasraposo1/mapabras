import { Pressable, Text, View } from 'react-native';

/** Estrelas de 1 a 5. Tocar na estrela atual apaga a nota. */
export function StarRating({ value, onChange, size = 32 }: { value: number | null; onChange: (v: number | null) => void; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable
          key={n}
          onPress={() => onChange(value === n ? null : n)}
          hitSlop={6}
          accessibilityLabel={`${n} estrela${n > 1 ? 's' : ''}`}
        >
          <Text style={{ fontSize: size, color: value != null && n <= value ? '#EF9F27' : '#ccc' }}>★</Text>
        </Pressable>
      ))}
    </View>
  );
}
