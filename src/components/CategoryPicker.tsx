import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

/** Marca categorias com um toque; as já usadas aparecem como sugestão e dá para criar nova digitando. */
export function CategoryPicker({
  selected,
  suggestions,
  onChange,
  allowCreate = true,
}: {
  selected: string[];
  suggestions: string[];
  onChange: (names: string[]) => void;
  allowCreate?: boolean;
}) {
  const [text, setText] = useState('');
  const has = (n: string) => selected.some((s) => s.toLowerCase() === n.toLowerCase());
  const all = [...selected, ...suggestions.filter((s) => !has(s))];

  function toggle(n: string) {
    onChange(has(n) ? selected.filter((s) => s.toLowerCase() !== n.toLowerCase()) : [...selected, n]);
  }

  function add() {
    const n = text.trim();
    if (n && !has(n)) onChange([...selected, n]);
    setText('');
  }

  return (
    <View style={{ gap: 8 }}>
      <View style={s.wrap}>
        {all.map((n) => (
          <Pressable key={n} style={[s.chip, has(n) && s.on]} onPress={() => toggle(n)}>
            <Text style={[s.text, has(n) && s.textOn]}>{n}</Text>
          </Pressable>
        ))}
      </View>
      {allowCreate && (
        <TextInput
          style={s.input}
          value={text}
          onChangeText={setText}
          onSubmitEditing={add}
          placeholder="Nova categoria (ex.: jeans)"
          returnKeyType="done"
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 18, backgroundColor: '#eee' },
  on: { backgroundColor: '#0F6E56' },
  text: { fontSize: 15 },
  textOn: { color: 'white', fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 12, padding: 10, fontSize: 16 },
});
