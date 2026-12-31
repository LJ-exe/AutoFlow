import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert, Modal, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { appointmentsApi, Appointment, CreateAppointmentInput } from '../../../services/api';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius, Shadow } from '../../../constants/Layout';

export default function AppointmentsScreen() {
  const { create } = useLocalSearchParams<{ create?: string }>();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<Partial<CreateAppointmentInput>>({ interventionType: '', description: '' });
  const [saving, setSaving] = useState(false);

  const setF = (k: string) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  const fetch = useCallback(async () => {
    try {
      const { data } = await appointmentsApi.list();
      setAppointments(data);
    } catch { } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);
  useEffect(() => {
    if (create === '1') setShowAdd(true);
  }, [create]);

  const handleSave = async () => {
    if (!form.clientId || !form.vehicleId || !form.appointmentDate || !form.interventionType) {
      Alert.alert('Champs requis', 'Client, véhicule, date et type sont obligatoires.');
      return;
    }
    setSaving(true);
    try {
      await appointmentsApi.create(form as CreateAppointmentInput);
      setShowAdd(false);
      fetch();
    } catch (e: unknown) { Alert.alert('Erreur', e instanceof Error ? e.message : 'Erreur'); }
    finally { setSaving(false); }
  };

  const handleCancel = async (id: number) => {
    Alert.alert('Annuler', 'Confirmer l\'annulation ?', [
      { text: 'Non' },
      { text: 'Oui', style: 'destructive', onPress: async () => {
        try { await appointmentsApi.cancel(id); fetch(); }
        catch (e: unknown) { Alert.alert('Erreur', e instanceof Error ? e.message : 'Erreur'); }
      }},
    ]);
  };

  const renderItem = ({ item }: { item: Appointment }) => (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View>
          <Text style={styles.type}>{item.interventionType}</Text>
          <Text style={styles.client}>{item.client?.firstName} {item.client?.lastName}</Text>
        </View>
        <StatusBadge status={item.status} size="sm" />
      </View>
      <View style={styles.cardMid}>
        <Ionicons name="car-outline" size={14} color={Colors.textMuted} />
        <Text style={styles.vehicle}>{item.vehicle?.brand} {item.vehicle?.model} — {item.vehicle?.licensePlate}</Text>
      </View>
      <View style={styles.cardBottom}>
        <View style={styles.dateRow}>
          <Ionicons name="calendar-outline" size={14} color={Colors.accent} />
          <Text style={styles.date}>{new Date(item.appointmentDate).toLocaleString('fr-MA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</Text>
        </View>
        {item.status !== 'CANCELLED' && item.status !== 'COMPLETED' && (
          <TouchableOpacity onPress={() => handleCancel(item.id)} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Annuler</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Rendez-vous</Text>
        <TouchableOpacity onPress={() => setShowAdd(true)} style={styles.addBtn}>
          <Ionicons name="add" size={22} color={Colors.textInverse} />
        </TouchableOpacity>
      </View>
      <FlatList
        data={appointments}
        keyExtractor={i => String(i.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetch(); }} tintColor={Colors.accent} />}
        ListEmptyComponent={!loading ? <EmptyState icon="calendar-outline" title="Aucun rendez-vous" actionLabel="Prendre RDV" onAction={() => setShowAdd(true)} /> : undefined}
      />
      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAdd(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouveau rendez-vous</Text>
            <TouchableOpacity onPress={() => setShowAdd(false)}><Ionicons name="close" size={24} color={Colors.textSecondary} /></TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Input label="ID Client" placeholder="ID du client" value={String(form.clientId || '')} onChangeText={v => setForm(f => ({ ...f, clientId: Number(v) }))} keyboardType="numeric" required />
            <Input label="ID Véhicule" placeholder="ID du véhicule" value={String(form.vehicleId || '')} onChangeText={v => setForm(f => ({ ...f, vehicleId: Number(v) }))} keyboardType="numeric" required />
            <Input label="Type d'intervention" placeholder="Vidange, révision, réparation..." value={form.interventionType} onChangeText={setF('interventionType')} required />
            <Input label="Date et heure (ISO 8601)" placeholder="2027-01-15T09:00:00" value={form.appointmentDate} onChangeText={setF('appointmentDate')} hint="Format: YYYY-MM-DDTHH:MM:SS" required />
            <Input label="Description" placeholder="Détails supplémentaires..." value={form.description} onChangeText={setF('description')} multiline />
            <Button title="Créer le rendez-vous" onPress={handleSave} loading={saving} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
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
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, ...Shadow.sm, gap: Spacing.sm },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  type: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  client: { fontSize: 13, color: Colors.textSecondary },
  cardMid: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  vehicle: { fontSize: 13, color: Colors.textSecondary },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  date: { fontSize: 13, color: Colors.accent, fontWeight: '500' },
  cancelBtn: { backgroundColor: Colors.errorLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  cancelText: { fontSize: 12, color: Colors.error, fontWeight: '600' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  modalBody: { padding: Spacing.lg },
});
