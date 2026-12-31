import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, Alert, Modal, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { clientsApi, Client, CreateClientInput, CreateVehicleInput, Vehicle, vehiclesApi } from '../../../services/api';
import { SearchBar } from '../../../components/ui/SearchBar';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Card } from '../../../components/ui/Card';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius, Shadow } from '../../../constants/Layout';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function ClientsScreen() {
  const router = useRouter();
  const { create } = useLocalSearchParams<{ create?: string }>();
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<CreateClientInput>({ email: '', firstName: '', lastName: '', phone: '', address: '' });
  const [vehicleMode, setVehicleMode] = useState<'none' | 'existing' | 'new'>('none');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [transferConfirmed, setTransferConfirmed] = useState(false);
  const [vehicleForm, setVehicleForm] = useState<Omit<CreateVehicleInput, 'clientId'>>({
    licensePlate: '', brand: '', model: '', year: 2020, fuelType: 'GASOLINE', mileage: 0, vin: '', color: '',
  });
  const [saving, setSaving] = useState(false);

  const setF = (k: keyof CreateClientInput) => (v: string) => setForm(f => ({ ...f, [k]: v }));
  const setVehicleF = (k: keyof Omit<CreateVehicleInput, 'clientId'>) => (v: string) =>
    setVehicleForm(f => ({ ...f, [k]: k === 'year' || k === 'mileage' ? Number(v) : v }));

  const fetchClients = useCallback(async () => {
    try {
      const { data } = await clientsApi.list({ search: search || undefined });
      setClients(data);
    } catch { } finally {
      setLoading(false); setRefreshing(false);
    }
  }, [search]);

  useEffect(() => { fetchClients(); }, [fetchClients]);
  useEffect(() => {
    if (create === '1') setShowAdd(true);
  }, [create]);

  useEffect(() => {
    if (showAdd && vehicleMode === 'existing' && vehicles.length === 0) {
      vehiclesApi.list({ limit: 100 }).then(({ data }) => setVehicles(data)).catch((error: unknown) => {
        Alert.alert('Erreur', error instanceof Error ? error.message : 'Impossible de charger les véhicules');
      });
    }
  }, [showAdd, vehicleMode, vehicles.length]);

  const handleSave = async () => {
    if (!form.firstName || !form.lastName || !form.phone || !form.email) {
      Alert.alert('Champs requis', 'Veuillez remplir tous les champs obligatoires.');
      return;
    }
    if (vehicleMode === 'existing' && !selectedVehicle) {
      Alert.alert('Véhicule requis', 'Sélectionnez un véhicule existant ou choisissez une autre option.');
      return;
    }
    if (vehicleMode === 'new' && (!vehicleForm.licensePlate || !vehicleForm.brand || !vehicleForm.model)) {
      Alert.alert('Véhicule incomplet', 'L’immatriculation, la marque et le modèle sont requis.');
      return;
    }
    if (vehicleMode === 'new' && (!Number.isInteger(vehicleForm.year) || vehicleForm.year < 1900 || vehicleForm.year > 2100)) {
      Alert.alert('Année invalide', 'Saisissez une année comprise entre 1900 et 2100.');
      return;
    }
    if (vehicleMode === 'existing' && selectedVehicle && !transferConfirmed) {
      setTransferConfirmed(true);
      return;
    }

    setSaving(true);
    try {
      await clientsApi.create({
        ...form,
        password: 'client123',
        ...(vehicleMode === 'existing' && selectedVehicle ? { existingVehicleId: selectedVehicle.id } : {}),
        ...(vehicleMode === 'new' ? { vehicle: vehicleForm } : {}),
      });
      setShowAdd(false);
      setForm({ email: '', firstName: '', lastName: '', phone: '', address: '' });
      setVehicleMode('none');
      setSelectedVehicle(null);
      setTransferConfirmed(false);
      setVehicleForm({ licensePlate: '', brand: '', model: '', year: 2020, fuelType: 'GASOLINE', mileage: 0, vin: '', color: '' });
      fetchClients();
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible d\'ajouter le client');
    } finally { setSaving(false); }
  };

  const renderItem = ({ item }: { item: Client }) => (
    <TouchableOpacity style={styles.card} onPress={() => router.push({ pathname: '/(tabs)/clients/[id]', params: { id: item.id } } as never)}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.firstName[0]}{item.lastName[0]}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{item.firstName} {item.lastName}</Text>
        <Text style={styles.phone}>{item.phone}</Text>
        <Text style={styles.email}>{item.user?.email}</Text>
      </View>
      <View style={styles.stats}>
        <Text style={styles.stat}>{item._count?.vehicles ?? 0} véhicule(s)</Text>
        <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Clients</Text>
        <TouchableOpacity onPress={() => setShowAdd(true)} style={styles.addBtn}>
          <Ionicons name="add" size={22} color={Colors.textInverse} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Nom, téléphone..." />
      </View>

      {/* List */}
      <FlatList
        data={clients}
        keyExtractor={i => String(i.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchClients(); }} tintColor={Colors.accent} />}
        ListEmptyComponent={
          loading ? undefined : (
            <EmptyState
              icon="people-outline"
              title="Aucun client"
              description="Ajoutez votre premier client pour commencer."
              actionLabel="Ajouter un client"
              onAction={() => setShowAdd(true)}
            />
          )
        }
      />

      {/* Add Client Modal */}
      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAdd(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouveau client</Text>
            <TouchableOpacity onPress={() => setShowAdd(false)}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <View style={styles.row}>
              <Input label="Prénom" placeholder="Ahmed" value={form.firstName} onChangeText={setF('firstName')} required containerStyle={styles.half} />
              <Input label="Nom" placeholder="Benali" value={form.lastName} onChangeText={setF('lastName')} required containerStyle={styles.half} />
            </View>
            <Input label="Email" placeholder="ahmed@email.ma" value={form.email} onChangeText={setF('email')} keyboardType="email-address" leftIcon="mail-outline" required />
            <Text style={styles.loginHint}>Connexion à l’espace client : cet email et le mot de passe client123.</Text>
            <Input label="Téléphone" placeholder="0612345678" value={form.phone} onChangeText={setF('phone')} keyboardType="phone-pad" leftIcon="call-outline" required />
            <Input label="Adresse" placeholder="12 Rue Hassan II, Casablanca" value={form.address} onChangeText={setF('address')} leftIcon="location-outline" />
            <Text style={styles.vehicleLabel}>Véhicule du client</Text>
            <View style={styles.vehicleModes}>
              {([
                ['none', 'Plus tard'],
                ['existing', 'Existant'],
                ['new', 'Nouveau'],
              ] as const).map(([mode, label]) => (
                <TouchableOpacity
                  key={mode}
                  style={[styles.vehicleMode, vehicleMode === mode && styles.vehicleModeActive]}
                  onPress={() => {
                    setVehicleMode(mode);
                    setTransferConfirmed(false);
                  }}
                >
                  <Text style={[styles.vehicleModeText, vehicleMode === mode && styles.vehicleModeTextActive]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {vehicleMode === 'existing' && (
              <>
                <Input
                  label="Rechercher un véhicule"
                  placeholder="Immatriculation, marque ou propriétaire"
                  value={vehicleSearch}
                  onChangeText={value => {
                    setVehicleSearch(value);
                    setSelectedVehicle(null);
                    setTransferConfirmed(false);
                  }}
                  leftIcon="search-outline"
                />
                {vehicles
                  .filter(vehicle => `${vehicle.licensePlate} ${vehicle.brand} ${vehicle.model} ${vehicle.client?.firstName} ${vehicle.client?.lastName}`.toLowerCase().includes(vehicleSearch.toLowerCase()))
                  .slice(0, 6)
                  .map(vehicle => (
                    <TouchableOpacity
                      key={vehicle.id}
                      style={[styles.vehicleOption, selectedVehicle?.id === vehicle.id && styles.vehicleOptionSelected]}
                      onPress={() => {
                        setSelectedVehicle(vehicle);
                        setTransferConfirmed(false);
                      }}
                    >
                      <Text style={styles.vehicleOptionTitle}>{vehicle.licensePlate} — {vehicle.brand} {vehicle.model}</Text>
                      <Text style={styles.vehicleOptionOwner}>
                        Propriétaire actuel : {vehicle.client?.firstName} {vehicle.client?.lastName}
                      </Text>
                    </TouchableOpacity>
                  ))}
                {selectedVehicle && (
                  <Text style={styles.transferWarning}>
                    Le véhicule et son historique seront transférés au nouveau client.
                  </Text>
                )}
              </>
            )}
            {vehicleMode === 'new' && (
              <>
                <Input label="Immatriculation" placeholder="12345-A-1" value={vehicleForm.licensePlate} onChangeText={setVehicleF('licensePlate')} required />
                <View style={styles.row}>
                  <Input label="Marque" placeholder="Volkswagen" value={vehicleForm.brand} onChangeText={setVehicleF('brand')} required containerStyle={styles.half} />
                  <Input label="Modèle" placeholder="Golf" value={vehicleForm.model} onChangeText={setVehicleF('model')} required containerStyle={styles.half} />
                </View>
                <View style={styles.row}>
                  <Input label="Année" value={String(vehicleForm.year)} onChangeText={setVehicleF('year')} keyboardType="numeric" required containerStyle={styles.half} />
                  <Input label="Kilométrage" value={String(vehicleForm.mileage || 0)} onChangeText={setVehicleF('mileage')} keyboardType="numeric" containerStyle={styles.half} />
                </View>
                <Input label="VIN (optionnel)" value={vehicleForm.vin} onChangeText={setVehicleF('vin')} />
                <Input label="Couleur (optionnel)" value={vehicleForm.color} onChangeText={setVehicleF('color')} />
              </>
            )}
            <Button
              title={transferConfirmed ? 'Confirmer le transfert et créer' : 'Enregistrer'}
              onPress={handleSave}
              loading={saving}
              fullWidth
              size="lg"
              style={{ marginTop: Spacing.md }}
            />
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
  avatar: { width: 48, height: 48, borderRadius: Radius.full, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: Colors.textInverse, fontSize: 16, fontWeight: '700' },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  phone: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  email: { fontSize: 12, color: Colors.textMuted },
  stats: { alignItems: 'flex-end', gap: 4 },
  stat: { fontSize: 12, color: Colors.accent, fontWeight: '500' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  modalBody: { padding: Spacing.lg },
  row: { flexDirection: 'row', gap: Spacing.md },
  half: { flex: 1 },
  vehicleLabel: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, marginBottom: Spacing.sm },
  vehicleModes: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  vehicleMode: { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md },
  vehicleModeActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  vehicleModeText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },
  vehicleModeTextActive: { color: Colors.textInverse },
  vehicleOption: { padding: Spacing.md, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, marginBottom: Spacing.xs },
  vehicleOptionSelected: { borderColor: Colors.accent, backgroundColor: Colors.infoLight },
  vehicleOptionTitle: { fontSize: 14, color: Colors.textPrimary, fontWeight: '600' },
  vehicleOptionOwner: { fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
  transferWarning: { fontSize: 12, color: Colors.warning, marginBottom: Spacing.sm },
  loginHint: { fontSize: 12, color: Colors.textSecondary, marginTop: -Spacing.sm, marginBottom: Spacing.md },
});
