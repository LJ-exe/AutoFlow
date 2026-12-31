import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { invoicesApi, Invoice } from '../../../services/api';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { useFocusEffect, useRouter } from 'expo-router';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius, Shadow } from '../../../constants/Layout';

export default function InvoicesScreen() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [repairId, setRepairId] = useState('');
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    try { const { data } = await invoicesApi.list(); setInvoices(data); }
    catch { } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => {
    let active = true;
    const refresh = () => {
      if (active) void fetch();
    };

    refresh();
    const interval = setInterval(refresh, 30_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [fetch]));

  const handleGenerate = async () => {
    if (!repairId) return;
    setSaving(true);
    try {
      await invoicesApi.generate(Number(repairId));
      setShowGenerate(false); setRepairId('');
      Alert.alert('Succès', 'Facture générée');
      fetch();
    } catch (e: unknown) { Alert.alert('Erreur', e instanceof Error ? e.message : 'Erreur'); }
    finally { setSaving(false); }
  };

  const renderItem = ({ item }: { item: Invoice }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push({ pathname: '/(tabs)/invoices/[id]', params: { id: item.id } } as never)}
    >
      <View style={styles.row}>
        <Text style={styles.number}>{item.invoiceNumber}</Text>
        <StatusBadge status={item.status} size="sm" />
      </View>
      <View style={styles.amounts}>
        <View>
          <Text style={styles.amountLabel}>Total TTC</Text>
          <Text style={styles.amount}>{Number(item.totalAmount).toLocaleString('fr-MA')} DH</Text>
        </View>
        <View>
          <Text style={styles.amountLabel}>Payé</Text>
          <Text style={[styles.amount, { color: Colors.success }]}>{Number(item.paidAmount).toLocaleString('fr-MA')} DH</Text>
        </View>
        <View>
          <Text style={styles.amountLabel}>Restant</Text>
          <Text style={[styles.amount, { color: Colors.error }]}>
            {(Number(item.totalAmount) - Number(item.paidAmount)).toLocaleString('fr-MA')} DH
          </Text>
        </View>
      </View>
      <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString('fr-MA')}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Factures</Text>
        <TouchableOpacity onPress={() => setShowGenerate(true)} style={styles.addBtn}>
          <Ionicons name="add" size={22} color={Colors.textInverse} />
        </TouchableOpacity>
      </View>
      <FlatList
        data={invoices} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetch(); }} tintColor={Colors.accent} />}
        ListEmptyComponent={!loading ? <EmptyState icon="receipt-outline" title="Aucune facture" /> : undefined}
      />
      <Modal visible={showGenerate} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowGenerate(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Générer une facture</Text>
            <TouchableOpacity onPress={() => setShowGenerate(false)}><Ionicons name="close" size={24} color={Colors.textSecondary} /></TouchableOpacity>
          </View>
          <View style={styles.modalBody}>
            <Input label="ID Réparation" placeholder="Numéro de l'ordre de réparation" value={repairId} onChangeText={setRepairId} keyboardType="numeric" required />
            <Button title="Générer" onPress={handleGenerate} loading={saving} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.textInverse },
  addBtn: { width: 36, height: 36, backgroundColor: Colors.accent, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  list: { padding: Spacing.md, gap: Spacing.sm, flexGrow: 1 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, ...Shadow.sm, gap: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  number: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  amounts: { flexDirection: 'row', justifyContent: 'space-between' },
  amountLabel: { fontSize: 11, color: Colors.textMuted },
  amount: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  date: { fontSize: 12, color: Colors.textMuted },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  modalBody: { padding: Spacing.lg },
});
