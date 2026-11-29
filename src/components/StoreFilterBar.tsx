import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StoreFilter, StoreSort } from '../lib/storeFilter';
import { CategoryPicker } from './CategoryPicker';

const SORTS: [StoreSort, string][] = [
  ['recent', 'Recentes'],
  ['stars', 'Estrelas'],
  ['visits', 'Mais visitadas'],
];

function Chip({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable style={[s.chip, on && s.on]} onPress={onPress}>
      <Text style={[s.text, on && s.textOn]}>{label}</Text>
    </Pressable>
  );
}

export function StoreFilterBar({
  filter,
  sort,
  categories,
  onFilter,
  onSort,
}: {
  filter: StoreFilter;
  sort?: StoreSort;
  categories: string[];
  onFilter: (f: StoreFilter) => void;
  onSort?: (s: StoreSort) => void;
}) {
  return (
    <View style={{ gap: 10 }}>
      {categories.length > 0 && (
        <CategoryPicker
          selected={filter.categories}
          suggestions={categories}
          onChange={(c) => onFilter({ ...filter, categories: c })}
          allowCreate={false}
        />
      )}
      <View style={s.row}>
        {[null, 3, 4, 5].map((n) => (
          <Chip
            key={String(n)}
            on={filter.minStars === n}
            label={n == null ? 'Qualquer nota' : `${n}★ ou mais`}
            onPress={() => onFilter({ ...filter, minStars: n })}
          />
        ))}
      </View>
      <View style={s.row}>
        <Chip on={filter.shared === 'all'} label="Todas" onPress={() => onFilter({ ...filter, shared: 'all' })} />
        <Chip on={filter.shared === 'mine'} label="Minhas" onPress={() => onFilter({ ...filter, shared: 'mine' })} />
        <Chip
          on={filter.shared === 'shared'}
          label="Compartilhadas"
          onPress={() => onFilter({ ...filter, shared: 'shared' })}
        />
        <Chip
          on={filter.showExcluded}
          label="Mostrar excluídas"
          onPress={() => onFilter({ ...filter, showExcluded: !filter.showExcluded })}
        />
      </View>
      {sort && onSort && (
        <View style={s.row}>
          {SORTS.map(([k, label]) => (
            <Chip key={k} on={sort === k} label={label} onPress={() => onSort(k)} />
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 16, backgroundColor: '#eee' },
  on: { backgroundColor: '#185FA5' },
  text: { fontSize: 14 },
  textOn: { color: 'white', fontWeight: '600' },
});
