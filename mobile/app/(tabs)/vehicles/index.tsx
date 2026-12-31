import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, Alert, Modal, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useRole } from '../../../stores/authStore';
import { clientsApi, vehiclesApi, Client, Vehicle, CreateVehicleInput } from '../../../services/api';
import { SearchBar } from '../../../components/ui/SearchBar';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { EmptyState } from '../../../components/ui/EmptyState';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius, Shadow } from '../../../constants/Layout';

const FUEL_TYPES = ['GASOLINE', 'DIESEL', 'HYBRID', 'ELECTRIC', 'LPG', 'OTHER'];
const FUEL_LABELS: Record<string, string> = {
  GASOLINE: 'Essence', DIESEL: 'Diesel', HYBRID: 'Hybride', ELECTRIC: 'Électrique', LPG: 'GPL', OTHER: 'Autre',
};

export default function VehiclesScreen() {
  const router = useRouter();
  const role = useRole();
  const canCreate = role === 'ADMIN' || role === 'RECEPTIONIST';
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<Partial<CreateVehicleInput & { clientEmail: string }>>({
    licensePlate: '', brand: '', model: '', year: 2020, fuelType: 'GASOLINE', mileage: 0, vin: '', color: '',
  });
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [saving, setSaving] = useState(false);

  const setF = (k: string) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  const fetchVehicles = useCallback(async () => {
    try {
      const { data } = await vehiclesApi.list({ search: search || undefined });
      setVehicles(data);
    } catch { } finally { setLoading(false); setRefreshing(false); }
  }, [search]);

  useEffect(() => { fetchVehicles(); }, [fetchVehicles]);
  useEffect(() => {
    clientsApi.list({ limit: 100 }).then(({ data }) => setClients(data)).catch((error: unknown) => {
      Alert.alert('Erreur', error instanceof Error ? error.message : 'Impossible de charger les clients');
    });
  }, []);

  const handleSave = async () => {
    if (!form.licensePlate || !form.brand || !form.model || !selectedClient) {
      Alert.alert('Champs requis', 'Immatriculation, marque, modèle et client sont obligatoires.');
      return;
    }
    setSaving(true);
    try {
      await vehiclesApi.create({ ...form as CreateVehicleInput, clientId: selectedClient.id });
      setShowAdd(false);
      setClientSearch('');
      setSelectedClient(null);
      fetchVehicles();
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible d\'ajouter le véhicule');
    } finally { setSaving(false); }
  };

  const renderItem = ({ item }: { item: Vehicle }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push({ pathname: '/(tabs)/vehicles/[id]', params: { id: item.id } } as never)}
    >
      <View style={styles.iconWrap}>
        <Ionicons name="car-sport-outline" size={28} color={Colors.primary} />
      </View>
      <View style={styles.info}>
        <Text style={styles.plate}>{item.licensePlate}</Text>
        <Text style={styles.name}>{item.brand} {item.model} — {item.year}</Text>
        <Text style={styles.client}>{item.client?.firstName} {item.client?.lastName}</Text>
        <View style={styles.row}>
          <Text style={styles.fuel}>{FUEL_LABELS[item.fuelType] || item.fuelType}</Text>
          <Text style={styles.mileage}>{item.mileage.toLocaleString('fr-MA')} km</Text>
        </View>
      </View>
      <View style={styles.right}>
        {item._count && <Text style={styles.repairCount}>{item._count.repairs} répar.</Text>}
        <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Véhicules</Text>
        {canCreate && (
          <TouchableOpacity onPress={() => setShowAdd(true)} style={styles.addBtn}>
            <Ionicons name="add" size={22} color={Colors.textInverse} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.searchWrap}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Immatriculation, marque..." />
      </View>

      <FlatList
        data={vehicles}
        keyExtractor={i => String(i.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchVehicles(); }} tintColor={Colors.accent} />}
        ListEmptyComponent={!loading ? <EmptyState icon="car-outline" title="Aucun véhicule" actionLabel="Ajouter" onAction={() => setShowAdd(true)} /> : undefined}
      />

      {/* Add Vehicle Modal */}
      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAdd(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouveau véhicule</Text>
            <TouchableOpacity onPress={() => setShowAdd(false)}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Input
              label="Client propriétaire"
              placeholder="Nom, téléphone ou ID client"
              value={clientSearch}
              onChangeText={value => {
                setClientSearch(value);
                setSelectedClient(null);
              }}
              leftIcon="person-outline"
              required
            />
            {!selectedClient && clientSearch.trim().length > 0 && clients
              .filter(client => `${client.id} ${client.firstName} ${client.lastName} ${client.phone}`.toLowerCase().includes(clientSearch.toLowerCase()))
              .slice(0, 6)
              .map(client => (
                <TouchableOpacity
                  key={client.id}
                  style={styles.clientSuggestion}
                  onPress={() => {
                    setSelectedClient(client);
                    setClientSearch(`#${client.id} — ${client.firstName} ${client.lastName}`);
                  }}
                >
                  <Text style={styles.clientSuggestionName}>{client.firstName} {client.lastName}</Text>
                  <Text style={styles.clientSuggestionDetails}>ID {client.id} · {client.phone}</Text>
                </TouchableOpacity>
              ))}
            <Input label="Immatriculation" placeholder="12345-A-1" value={form.licensePlate} onChangeText={setF('licensePlate')} leftIcon="pricetag-outline" required />
            <View style={styles.rowInput}>
              <Input label="Marque" placeholder="Volkswagen" value={form.brand} onChangeText={setF('brand')} containerStyle={styles.half} required />
              <Input label="Modèle" placeholder="Golf 7" value={form.model} onChangeText={setF('model')} containerStyle={styles.half} required />
            </View>
            <View style={styles.rowInput}>
              <Input label="Année" placeholder="2020" value={String(form.year)} onChangeText={v => setForm(f => ({ ...f, year: Number(v) }))} keyboardType="numeric" containerStyle={styles.half} />
              <Input label="Kilométrage" placeholder="50000" value={String(form.mileage || 0)} onChangeText={v => setForm(f => ({ ...f, mileage: Number(v) }))} keyboardType="numeric" containerStyle={styles.half} />
            </View>
            <Input label="VIN (optionnel)" placeholder="WVWZZZ1KZAW123456" value={form.vin} onChangeText={setF('vin')} />
            <Input label="Couleur" placeholder="Gris" value={form.color} onChangeText={setF('color')} />
            <Button title="Enregistrer le véhicule" onPress={handleSave} loading={saving} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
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
  searchWrap: { padding: Spacing.md, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  list: { padding: Spacing.md, gap: Spacing.sm, flexGrow: 1 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, ...Shadow.sm, gap: Spacing.md },
  iconWrap: { width: 56, height: 56, borderRadius: 14, backgroundColor: Colors.infoLight, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1 },
  plate: { fontSize: 16, fontWeight: '700', color: Colors.primary, letterSpacing: 0.5 },
  name: { fontSize: 14, color: Colors.textPrimary, marginTop: 2 },
  client: { fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  row: { flexDirection: 'row', gap: Spacing.sm, marginTop: 4 },
  fuel: { fontSize: 11, color: Colors.accent, fontWeight: '500', backgroundColor: Colors.infoLight, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  mileage: { fontSize: 11, color: Colors.textMuted },
  right: { alignItems: 'flex-end', gap: 4 },
  repairCount: { fontSize: 11, color: Colors.textSecondary },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  modalBody: { padding: Spacing.lg },
  rowInput: { flexDirection: 'row', gap: Spacing.md },
  half: { flex: 1 },
  clientSuggestion: { padding: Spacing.md, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, marginTop: -Spacing.sm, marginBottom: Spacing.sm },
  clientSuggestionName: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  clientSuggestionDetails: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
});
