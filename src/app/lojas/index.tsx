import { useCallback, useMemo, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useDb } from '../../lib/dbContext';
import { listCategoryNames, listStores } from '../../db/stores';
import type { StoreSummary } from '../../db/types';
import { EMPTY_FILTER, filterSortStores, type StoreFilter, type StoreSort } from '../../lib/storeFilter';
import { starsText, storeTitle } from '../../lib/display';
import { photoUri } from '../../lib/photos';
import { StoreFilterBar } from '../../components/StoreFilterBar';

export default function LojasScreen() {
  const db = useDb();
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [cats, setCats] = useState<string[]>([]);
  const [filter, setFilter] = useState<StoreFilter>(EMPTY_FILTER);
  const [sort, setSort] = useState<StoreSort>('recent');
  const [showFilters, setShowFilters] = useState(false);

  useFocusEffect(
    useCallback(() => {
      listStores(db).then(setStores);
      listCategoryNames(db).then(setCats);
    }, [db]),
  );

  const list = useMemo(() => filterSortStores(stores, filter, sort), [stores, filter, sort]);

  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      data={list}
      keyExtractor={(s) => s.id}
      contentContainerStyle={{ padding: 12, gap: 8 }}
      ListHeaderComponent={
        <View style={{ gap: 10, marginBottom: 6 }}>
          <Pressable onPress={() => setShowFilters(!showFilters)}>
            <Text style={s.link}>{showFilters ? 'Esconder filtros' : 'Filtrar e ordenar'} ({list.length} lojas)</Text>
          </Pressable>
          {showFilters && (
            <StoreFilterBar filter={filter} sort={sort} categories={cats} onFilter={setFilter} onSort={setSort} />
          )}
        </View>
      }
      ListEmptyComponent={
        <Text style={s.empty}>
          {stores.length ? 'Nenhuma loja com esses filtros.' : 'Marque a primeira loja no mapa com "Marcar loja aqui".'}
        </Text>
      }
      renderItem={({ item }) => (
        <Pressable style={[s.row, item.excluded && { opacity: 0.5 }]} onPress={() => router.push(`/lojas/${item.id}`)}>
          {item.lastPhoto ? (
            <Image source={{ uri: photoUri(item.lastPhoto) }} style={s.thumb} />
          ) : (
            <View style={[s.thumb, s.noThumb]}>
              <Text style={{ fontSize: 22 }}>{item.kind === 'galeria' ? '🏬' : '🏪'}</Text>
            </View>
          )}
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.title} numberOfLines={1}>{storeTitle(item)}</Text>
            {item.stars ? <Text style={s.stars}>{starsText(item.stars)}</Text> : null}
            <Text style={s.sub} numberOfLines={1}>
              {[item.categories.join(', '), `${item.visitCount}x`, item.sharedFrom && 'Compartilhada', item.excluded && 'Excluída']
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        </Pressable>
      )}
    />
  );
}

const s = StyleSheet.create({
  link: { color: '#185FA5', fontSize: 16, fontWeight: '500' },
  empty: { fontSize: 16, color: '#555', textAlign: 'center', marginTop: 40, paddingHorizontal: 24 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#f6f6f6', borderRadius: 12, padding: 10 },
  thumb: { width: 56, height: 56, borderRadius: 10 },
  noThumb: { backgroundColor: '#e6e6e6', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '600' },
  stars: { color: '#EF9F27', fontSize: 14 },
  sub: { color: '#555', fontSize: 13 },
});
