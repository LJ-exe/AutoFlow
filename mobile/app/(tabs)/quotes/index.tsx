import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { quotesApi, Quote } from '../../../services/api';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius, Shadow } from '../../../constants/Layout';
import { useRouter } from 'expo-router';

export default function QuotesScreen() {
  const router = useRouter();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetch = useCallback(async () => {
    try { const { data } = await quotesApi.list(); setQuotes(data); }
    catch { } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const handleRespond = async (id: number, accepted: boolean) => {
    try {
      await quotesApi.respond(id, accepted);
      Alert.alert('Succès', accepted ? 'Devis accepté — réparation démarrée' : 'Devis refusé');
      fetch();
    } catch (e: unknown) { Alert.alert('Erreur', e instanceof Error ? e.message : 'Erreur'); }
  };

  const renderItem = ({ item }: { item: Quote }) => (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.row}
        onPress={() => router.push({ pathname: '/(tabs)/quotes/[id]', params: { id: item.id } } as never)}
      >
        <Text style={styles.number}>{item.quoteNumber}</Text>
        <StatusBadge status={item.status} size="sm" />
      </TouchableOpacity>
      <Text style={styles.total}>Total TTC: {Number(item.totalAmount).toLocaleString('fr-MA')} DH</Text>
      <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString('fr-MA')}</Text>
      {item.status === 'SENT' && (
        <View style={styles.actions}>
          <TouchableOpacity style={styles.acceptBtn} onPress={() => handleRespond(item.id, true)}>
            <Text style={styles.acceptText}>Accepter</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.rejectBtn} onPress={() => handleRespond(item.id, false)}>
            <Text style={styles.rejectText}>Refuser</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Devis</Text>
      </View>
      <FlatList
        data={quotes} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetch(); }} tintColor={Colors.accent} />}
        ListEmptyComponent={!loading ? <EmptyState icon="document-text-outline" title="Aucun devis" description="Les devis apparaîtront ici." /> : undefined}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, padding: Spacing.lg },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.textInverse },
  list: { padding: Spacing.md, gap: Spacing.sm, flexGrow: 1 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, ...Shadow.sm, gap: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  number: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  total: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  date: { fontSize: 12, color: Colors.textMuted },
  actions: { flexDirection: 'row', gap: Spacing.md },
  acceptBtn: { flex: 1, backgroundColor: Colors.successLight, padding: Spacing.sm, borderRadius: Radius.sm, alignItems: 'center' },
  acceptText: { color: Colors.success, fontWeight: '600', fontSize: 13 },
  rejectBtn: { flex: 1, backgroundColor: Colors.errorLight, padding: Spacing.sm, borderRadius: Radius.sm, alignItems: 'center' },
  rejectText: { color: Colors.error, fontWeight: '600', fontSize: 13 },
});
