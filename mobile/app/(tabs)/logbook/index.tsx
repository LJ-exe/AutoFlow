import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Alert, Modal, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { clientSpaceApi, logbookApi, Logbook, MaintenanceLogInput } from '../../../services/api';
import { useAuthStore } from '../../../stores/authStore';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius } from '../../../constants/Layout';

export default function LogbookScreen() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
  const isClient = useAuthStore(state => state.user?.role === 'CLIENT');
  const [logbook, setLogbook] = useState<Logbook | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<'logs' | 'reminders' | 'repairs'>('logs');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<Partial<MaintenanceLogInput>>({ operation: '', mileageAtService: 0, serviceDate: new Date().toISOString().split('T')[0] });
  const [saving, setSaving] = useState(false);

  const setF = (k: keyof MaintenanceLogInput) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  const fetch = useCallback(async () => {
    if (!vehicleId) return;
    try {
      const { data } = isClient
        ? await clientSpaceApi.getMaintenanceLogbook(Number(vehicleId))
        : await logbookApi.get(Number(vehicleId));
      setLogbook(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  }, [isClient, vehicleId]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleAddLog = async () => {
    if (isClient) return;
    if (!form.operation || !form.serviceDate) {
      Alert.alert('Requis', 'Opération et date sont obligatoires');
      return;
    }
    setSaving(true);
    try {
      await logbookApi.addLog(Number(vehicleId), form as MaintenanceLogInput);
      setShowAdd(false);
      setForm({ operation: '', mileageAtService: 0, serviceDate: new Date().toISOString().split('T')[0] });
      fetch();
    } catch (e: unknown) { Alert.alert('Erreur', e instanceof Error ? e.message : 'Erreur'); }
    finally { setSaving(false); }
  };

  if (loading) return (
    <View style={styles.loadingWrap}><ActivityIndicator size="large" color={Colors.accent} /></View>
  );

  if (!logbook) return (
    <View style={styles.loadingWrap}><Text style={styles.errorText}>Carnet introuvable</Text></View>
  );

  const { vehicle, logs, reminders, repairs } = logbook;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Carnet d'entretien</Text>
          <Text style={styles.vehicleInfo}>{vehicle.brand} {vehicle.model} — {vehicle.licensePlate}</Text>
        </View>
        {!isClient && (
          <TouchableOpacity onPress={() => setShowAdd(true)} style={styles.addBtn}>
            <Ionicons name="add" size={22} color={Colors.textInverse} />
          </TouchableOpacity>
        )}
      </View>

      {/* Vehicle info card */}
      <View style={styles.vehicleBanner}>
        <View style={styles.bannerItem}>
          <Ionicons name="speedometer-outline" size={16} color={Colors.accent} />
          <Text style={styles.bannerValue}>{vehicle.mileage.toLocaleString('fr-MA')} km</Text>
        </View>
        <View style={styles.bannerItem}>
          <Ionicons name="calendar-outline" size={16} color={Colors.accent} />
          <Text style={styles.bannerValue}>{vehicle.year}</Text>
        </View>
        <View style={styles.bannerItem}>
          <Ionicons name="flame-outline" size={16} color={Colors.accent} />
          <Text style={styles.bannerValue}>{vehicle.fuelType}</Text>
        </View>
        {vehicle.vin && (
          <View style={styles.bannerItem}>
            <Ionicons name="pricetag-outline" size={16} color={Colors.accent} />
            <Text style={styles.bannerValue} numberOfLines={1}>{vehicle.vin}</Text>
          </View>
        )}
      </View>

      {/* Reminders alert */}
      {reminders.length > 0 && (
        <View style={styles.reminderBanner}>
          <Ionicons name="warning-outline" size={16} color={Colors.warning} />
          <Text style={styles.reminderText}>
            {reminders.length} entretien(s) à prévoir : {reminders.map(r => r.operation).join(', ')}
          </Text>
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabBar}>
        {[
          { key: 'logs' as const, label: `Entrées (${logs.length})` },
          { key: 'reminders' as const, label: `Rappels (${reminders.length})` },
          { key: 'repairs' as const, label: `Réparations (${repairs.length})` },
        ].map(t => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tabItem, tab === t.key && styles.tabActive]}
            onPress={() => setTab(t.key)}
          >
            <Text style={[styles.tabLabel, tab === t.key && styles.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetch(); }} tintColor={Colors.accent} />}
      >
        {/* Logs */}
        {tab === 'logs' && (
          <>
            {logs.length === 0 && (
              <Card><Text style={styles.empty}>Aucune entrée d'entretien</Text></Card>
            )}
            {logs.map(log => (
              <Card key={log.id} style={styles.logCard}>
                <View style={styles.logHeader}>
                  <Text style={styles.logOp}>{log.operation}</Text>
                  <Text style={styles.logDate}>{new Date(log.serviceDate).toLocaleDateString('fr-MA')}</Text>
                </View>
                <View style={styles.logDetails}>
                  <View style={styles.logDetail}>
                    <Ionicons name="speedometer-outline" size={14} color={Colors.textMuted} />
                    <Text style={styles.logDetailText}>{log.mileageAtService.toLocaleString('fr-MA')} km</Text>
                  </View>
                  {log.nextMileage && (
                    <View style={styles.logDetail}>
                      <Ionicons name="arrow-forward-outline" size={14} color={Colors.accent} />
                      <Text style={styles.logDetailText}>Prochain : {log.nextMileage.toLocaleString('fr-MA')} km</Text>
                    </View>
                  )}
                  {log.nextDate && (
                    <View style={styles.logDetail}>
                      <Ionicons name="calendar-outline" size={14} color={Colors.accent} />
                      <Text style={styles.logDetailText}>Date : {new Date(log.nextDate).toLocaleDateString('fr-MA')}</Text>
                    </View>
                  )}
                </View>
                {log.notes && <Text style={styles.logNotes}>{log.notes}</Text>}
              </Card>
            ))}
          </>
        )}

        {/* Reminders */}
        {tab === 'reminders' && (
          <>
            {reminders.length === 0 && (
              <Card><Text style={styles.empty}>Aucun rappel en attente</Text></Card>
            )}
            {reminders.map(r => (
              <Card key={r.id} style={styles.reminderCard}>
                <View style={styles.reminderHeader}>
                  <Ionicons name="alarm-outline" size={20} color={Colors.warning} />
                  <Text style={styles.reminderOp}>{r.operation}</Text>
                </View>
                {r.dueMileage && (
                  <Text style={styles.reminderInfo}>
                    <Ionicons name="speedometer-outline" size={12} /> Échéance : {r.dueMileage.toLocaleString('fr-MA')} km
                  </Text>
                )}
                {r.dueDate && (
                  <Text style={styles.reminderInfo}>
                    <Ionicons name="calendar-outline" size={12} /> Date limite : {new Date(r.dueDate).toLocaleDateString('fr-MA')}
                  </Text>
                )}
              </Card>
            ))}
          </>
        )}

        {/* Completed repairs */}
        {tab === 'repairs' && (
          <>
            {repairs.length === 0 && (
              <Card><Text style={styles.empty}>Aucune réparation terminée</Text></Card>
            )}
            {repairs.map(r => (
              <Card key={r.id} style={styles.repairCard}>
                <View style={styles.repairHeader}>
                  <Text style={styles.repairOrder}>{r.orderNumber}</Text>
                  <StatusBadge status={r.status} size="sm" />
                </View>
                {r.endDate && (
                  <Text style={styles.repairDate}>Terminée le {new Date(r.endDate).toLocaleDateString('fr-MA')}</Text>
                )}
                {/* Used parts */}
                {r.usedParts && r.usedParts.length > 0 && (
                  <View style={styles.partsList}>
                    <Text style={styles.partsTitle}>Pièces remplacées :</Text>
                    {r.usedParts.map((p, i) => (
                      <Text key={i} style={styles.partItem}>
                        • {p.part?.name || 'Pièce'} × {p.quantity}
                      </Text>
                    ))}
                  </View>
                )}
                <Text style={styles.repairCost}>
                  Coût total : {(Number(r.partsCostTotal) + Number(r.laborCostTotal)).toLocaleString('fr-MA')} DH
                </Text>
              </Card>
            ))}
          </>
        )}
      </ScrollView>

      {/* Add log modal */}
      <Modal visible={showAdd && !isClient} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAdd(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouvelle entrée d'entretien</Text>
            <TouchableOpacity onPress={() => setShowAdd(false)}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Input label="Opération" placeholder="Vidange moteur, filtre à air..." value={form.operation} onChangeText={setF('operation')} required />
            <Input label="Kilométrage actuel" placeholder="85000" value={String(form.mileageAtService || '')} onChangeText={v => setForm(f => ({ ...f, mileageAtService: Number(v) }))} keyboardType="numeric" required />
            <Input label="Date du service" placeholder="2027-01-15" value={form.serviceDate} onChangeText={setF('serviceDate')} hint="Format YYYY-MM-DD" required />
            <Input label="Prochain kilométrage" placeholder="90000" value={String(form.nextMileage || '')} onChangeText={v => setForm(f => ({ ...f, nextMileage: Number(v) || undefined }))} keyboardType="numeric" />
            <Input label="Prochaine date" placeholder="2027-07-15" value={form.nextDate} onChangeText={setF('nextDate')} />
            <Input label="Notes" placeholder="Remarques supplémentaires..." value={form.notes} onChangeText={setF('notes')} multiline />
            <Button title="Enregistrer" onPress={handleAddLog} loading={saving} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: Colors.error, fontSize: 16 },
  header: { backgroundColor: Colors.primary, padding: Spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 20, fontWeight: '700', color: Colors.textInverse },
  vehicleInfo: { fontSize: 13, color: Colors.accentLight, marginTop: 2 },
  addBtn: { width: 36, height: 36, backgroundColor: Colors.accent, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  vehicleBanner: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: Colors.primaryLight, padding: Spacing.md, gap: Spacing.md },
  bannerItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bannerValue: { fontSize: 12, color: Colors.textInverse, fontWeight: '500' },
  reminderBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.warningLight, padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.warning + '40' },
  reminderText: { fontSize: 13, color: Colors.warning, flex: 1 },
  tabBar: { flexDirection: 'row', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tabItem: { flex: 1, paddingVertical: Spacing.md, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: Colors.accent },
  tabLabel: { fontSize: 12, color: Colors.textMuted, fontWeight: '500' },
  tabLabelActive: { color: Colors.accent },
  list: { padding: Spacing.md, gap: Spacing.sm },
  empty: { color: Colors.textSecondary, textAlign: 'center', paddingVertical: Spacing.md },
  logCard: { gap: Spacing.sm },
  logHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logOp: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary, flex: 1 },
  logDate: { fontSize: 12, color: Colors.textMuted },
  logDetails: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  logDetail: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  logDetailText: { fontSize: 12, color: Colors.textSecondary },
  logNotes: { fontSize: 12, color: Colors.textMuted, fontStyle: 'italic' },
  reminderCard: { gap: Spacing.sm },
  reminderHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  reminderOp: { fontSize: 15, fontWeight: '600', color: Colors.warning },
  reminderInfo: { fontSize: 13, color: Colors.textSecondary },
  repairCard: { gap: Spacing.sm },
  repairHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  repairOrder: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  repairDate: { fontSize: 12, color: Colors.textSecondary },
  partsList: { gap: 4 },
  partsTitle: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  partItem: { fontSize: 12, color: Colors.textSecondary },
  repairCost: { fontSize: 13, fontWeight: '600', color: Colors.success },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  modalBody: { padding: Spacing.lg },
});
