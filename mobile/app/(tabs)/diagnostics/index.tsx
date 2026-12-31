import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert, Modal, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { diagnosticsApi, Diagnostic, CreateDiagnosticInput } from '../../../services/api';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius, Shadow } from '../../../constants/Layout';

export default function DiagnosticsScreen() {
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<Partial<CreateDiagnosticInput>>({ vehicleId: undefined, reportedSymptoms: '' });
  const [saving, setSaving] = useState(false);

  const setF = (k: keyof CreateDiagnosticInput) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  const fetch = useCallback(async () => {
    try { const { data } = await diagnosticsApi.list(); setDiagnostics(data); }
    catch { } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const handleSave = async () => {
    if (!form.vehicleId || !form.reportedSymptoms) {
      Alert.alert('Requis', 'ID véhicule et symptômes requis');
      return;
    }
    setSaving(true);
    try {
      await diagnosticsApi.create(form as CreateDiagnosticInput);
      setShowAdd(false); setForm({ vehicleId: undefined, reportedSymptoms: '' });
      fetch();
    } catch (e: unknown) { Alert.alert('Erreur', e instanceof Error ? e.message : 'Erreur'); }
    finally { setSaving(false); }
  };

  const renderItem = ({ item }: { item: Diagnostic }) => (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.vehId}>Véhicule #{item.vehicleId}</Text>
        <StatusBadge status={item.status} size="sm" />
      </View>
      <Text style={styles.symptoms} numberOfLines={2}>{item.reportedSymptoms}</Text>
      {item.obdCodes && <Text style={styles.obd}>OBD: {item.obdCodes}</Text>}
      {item.estimatedCost && <Text style={styles.cost}>Coût estimé: {Number(item.estimatedCost).toLocaleString('fr-MA')} DH</Text>}
      <Text style={styles.date}>{new Date(item.diagnosticDate).toLocaleDateString('fr-MA')}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Diagnostics</Text>
        <TouchableOpacity onPress={() => setShowAdd(true)} style={styles.addBtn}>
          <Ionicons name="add" size={22} color={Colors.textInverse} />
        </TouchableOpacity>
      </View>
      <FlatList
        data={diagnostics} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetch(); }} tintColor={Colors.accent} />}
        ListEmptyComponent={!loading ? <EmptyState icon="medkit-outline" title="Aucun diagnostic" actionLabel="Créer" onAction={() => setShowAdd(true)} /> : undefined}
      />
      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAdd(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouveau diagnostic</Text>
            <TouchableOpacity onPress={() => setShowAdd(false)}><Ionicons name="close" size={24} color={Colors.textSecondary} /></TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Input label="ID Véhicule" placeholder="ID du véhicule" value={String(form.vehicleId || '')} onChangeText={v => setForm(f => ({ ...f, vehicleId: Number(v) as unknown as undefined }))} keyboardType="numeric" required />
            <Input label="Symptômes signalés" placeholder="Le client signale des bruits de freinage, voyants allumés..." value={form.reportedSymptoms} onChangeText={setF('reportedSymptoms')} multiline numberOfLines={3} required />
            <Input label="Problèmes constatés" placeholder="Après inspection..." value={form.observedProblems} onChangeText={setF('observedProblems')} multiline numberOfLines={3} />
            <Input label="Codes OBD" placeholder="P0300, P0171..." value={form.obdCodes} onChangeText={setF('obdCodes')} />
            <Input label="Coût estimé (DH)" placeholder="500" value={String(form.estimatedCost || '')} onChangeText={v => setForm(f => ({ ...f, estimatedCost: Number(v) as unknown as undefined }))} keyboardType="numeric" />
            <Button title="Créer le diagnostic" onPress={handleSave} loading={saving} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
          </ScrollView>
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
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, ...Shadow.sm, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  vehId: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  symptoms: { fontSize: 14, color: Colors.textPrimary, lineHeight: 20 },
  obd: { fontSize: 12, color: Colors.warning, fontFamily: 'monospace' },
  cost: { fontSize: 13, fontWeight: '600', color: Colors.success },
  date: { fontSize: 11, color: Colors.textMuted },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  modalBody: { padding: Spacing.lg },
});
