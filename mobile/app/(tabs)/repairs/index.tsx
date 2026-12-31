import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, Alert, Modal, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useRole } from '../../../stores/authStore';
import { repairsApi, Repair, Part, Vehicle, stockApi, vehiclesApi, AssignableMechanic } from '../../../services/api';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius, Shadow } from '../../../constants/Layout';

const STATUSES = ['', 'PENDING', 'IN_PROGRESS', 'QUALITY_CHECK', 'COMPLETED', 'DELIVERED'];
const STATUS_LABELS: Record<string, string> = {
  '': 'Tous', PENDING: 'En attente', IN_PROGRESS: 'En cours',
  QUALITY_CHECK: 'Contrôle', COMPLETED: 'Terminé', DELIVERED: 'Livré',
};
const PRIORITIES = [
  { value: 'LOW', label: 'Basse' },
  { value: 'NORMAL', label: 'Normale' },
  { value: 'HIGH', label: 'Haute' },
  { value: 'URGENT', label: 'Urgente' },
];

export default function RepairsScreen() {
  const router = useRouter();
  const role = useRole();
  const canCreate = role === 'ADMIN' || role === 'RECEPTIONIST';
  const [repairs, setRepairs] = useState<Repair[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [mechanics, setMechanics] = useState<AssignableMechanic[]>([]);
  const [selectedMechanic, setSelectedMechanic] = useState<number | null>(null);
  const [loadingMechanics, setLoadingMechanics] = useState(false);
  const [parts, setParts] = useState<Part[]>([]);
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [partSearch, setPartSearch] = useState('');
  const [selectedParts, setSelectedParts] = useState<{ part: Part; quantity: number }[]>([]);
  const [laborCost, setLaborCost] = useState('0');
  const [priority, setPriority] = useState('NORMAL');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchRepairs = useCallback(async () => {
    try {
      const { data } = await repairsApi.list({ status: status || undefined });
      setRepairs(data);
    } catch { } finally { setLoading(false); setRefreshing(false); }
  }, [status]);

  useEffect(() => { fetchRepairs(); }, [fetchRepairs]);

  useEffect(() => {
    if (!showAdd) return;
    setLoadingMechanics(true);
    Promise.all([vehiclesApi.list({ limit: 100 }), stockApi.list({ limit: 100 }), repairsApi.getMechanics()])
      .then(([vehicleResult, partResult, mechanicResult]) => {
        setVehicles(vehicleResult.data);
        setParts(partResult.data);
        setMechanics(mechanicResult.data);
        setSelectedMechanic(current =>
          current && mechanicResult.data.some(mechanic => mechanic.id === current)
            ? current
            : mechanicResult.data.length === 1 ? mechanicResult.data[0].id : null
        );
      })
      .catch((error: unknown) => {
        Alert.alert('Erreur', error instanceof Error ? error.message : 'Impossible de charger les véhicules, pièces et mécaniciens');
      })
      .finally(() => setLoadingMechanics(false));
  }, [showAdd]);

  const handleCreate = async () => {
    if (!selectedVehicle) { Alert.alert('Requis', 'Sélectionnez le véhicule à réparer.'); return; }
    if (!selectedMechanic) { Alert.alert('Requis', 'Sélectionnez un mécanicien disponible pour cette réparation.'); return; }
    const laborCostTotal = Number(laborCost);
    if (!Number.isFinite(laborCostTotal) || laborCostTotal < 0) {
      Alert.alert('Montant invalide', 'Le coût de main-d’œuvre doit être positif ou nul.');
      return;
    }
    if (selectedParts.some(item => !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > item.part.quantityInStock)) {
      Alert.alert('Quantité invalide', 'Vérifiez les quantités sélectionnées et le stock disponible.');
      return;
    }
    if (laborCostTotal <= 0 && selectedParts.length === 0) {
      Alert.alert('Montant requis', 'Ajoutez au moins une pièce ou saisissez un coût de main-d’œuvre.');
      return;
    }
    setSaving(true);
    try {
      const { data: repair } = await repairsApi.create({
        vehicleId: selectedVehicle.id,
        employeeId: selectedMechanic,
        description,
        laborCostTotal,
        priority,
        parts: selectedParts.map(item => ({ partId: item.part.id, quantity: item.quantity })),
      });
      setShowAdd(false);
      setSelectedVehicle(null);
      setSelectedMechanic(null);
      setVehicleSearch('');
      setPartSearch('');
      setSelectedParts([]);
      setLaborCost('0');
      setPriority('NORMAL');
      setDescription('');
      fetchRepairs();
      const mechanicName = repair.assignments?.[0]?.employee;
      Alert.alert(
        'Ordre de réparation créé',
        `Affecté à ${mechanicName ? `${mechanicName.firstName} ${mechanicName.lastName}` : 'un mécanicien'}.\nLa facture sera générée après validation. Total HT actuel : ${(Number(repair.partsCostTotal) + Number(repair.laborCostTotal)).toLocaleString('fr-MA')} DH.`,
      );
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Erreur');
    } finally { setSaving(false); }
  };

  const renderItem = ({ item }: { item: Repair }) => (
    <TouchableOpacity style={styles.card} onPress={() => router.push({ pathname: '/(tabs)/repairs/[id]', params: { id: item.id } } as never)}>
      <View style={styles.cardTop}>
        <Text style={styles.orderNum}>{item.orderNumber}</Text>
        <StatusBadge status={item.status} size="sm" />
      </View>
      <Text style={styles.vehicle}>{item.vehicle?.brand} {item.vehicle?.model} — {item.vehicle?.licensePlate}</Text>
      <Text style={styles.client}>{item.vehicle?.client?.firstName} {item.vehicle?.client?.lastName}</Text>
      {item.assignments?.[0]?.employee && (
        <Text style={styles.assignedMechanic}>
          Mécanicien : {item.assignments[0].employee.firstName} {item.assignments[0].employee.lastName}
        </Text>
      )}
      <View style={styles.cardBottom}>
        <View style={styles.costs}>
          <Text style={styles.cost}>Pièces: {Number(item.partsCostTotal).toLocaleString('fr-MA')} DH</Text>
          <Text style={styles.cost}>MO: {Number(item.laborCostTotal).toLocaleString('fr-MA')} DH</Text>
        </View>
        <StatusBadge status={item.priority} size="sm" />
      </View>
      <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString('fr-MA')}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Réparations</Text>
        {canCreate && (
          <TouchableOpacity onPress={() => setShowAdd(true)} style={styles.addBtn}>
            <Ionicons name="add" size={22} color={Colors.textInverse} />
          </TouchableOpacity>
        )}
      </View>

      {/* Status filter chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {STATUSES.map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.chip, status === s && styles.chipActive]}
            onPress={() => setStatus(s)}
          >
            <Text style={[styles.chipText, status === s && styles.chipTextActive]}>
              {STATUS_LABELS[s]}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={repairs}
        keyExtractor={i => String(i.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchRepairs(); }} tintColor={Colors.accent} />}
        ListEmptyComponent={!loading ? <EmptyState icon="build-outline" title="Aucune réparation" actionLabel="Créer un ordre" onAction={() => setShowAdd(true)} /> : undefined}
      />

      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAdd(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouvel ordre de réparation</Text>
            <TouchableOpacity onPress={() => setShowAdd(false)}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Input
              label="Véhicule"
              placeholder="Immatriculation, modèle ou client"
              value={vehicleSearch}
              onChangeText={value => {
                setVehicleSearch(value);
                setSelectedVehicle(null);
              }}
              leftIcon="car-outline"
              required
            />
            {!selectedVehicle && vehicleSearch.trim().length > 0 && vehicles
              .filter(vehicle => `${vehicle.licensePlate} ${vehicle.brand} ${vehicle.model} ${vehicle.client?.firstName} ${vehicle.client?.lastName}`.toLowerCase().includes(vehicleSearch.toLowerCase()))
              .slice(0, 6)
              .map(vehicle => (
                <TouchableOpacity
                  key={vehicle.id}
                  style={styles.suggestion}
                  onPress={() => {
                    setSelectedVehicle(vehicle);
                    setVehicleSearch(`${vehicle.licensePlate} — ${vehicle.brand} ${vehicle.model}`);
                  }}
                >
                  <Text style={styles.suggestionTitle}>{vehicle.licensePlate} — {vehicle.brand} {vehicle.model}</Text>
                  <Text style={styles.suggestionDetails}>{vehicle.client?.firstName} {vehicle.client?.lastName}</Text>
                </TouchableOpacity>
              ))}
            <Text style={styles.mechanicLabel}>Mécanicien responsable *</Text>
            {loadingMechanics ? (
              <Text style={styles.mechanicLoading}>Chargement des mécaniciens disponibles…</Text>
            ) : mechanics.length === 0 ? (
              <Text style={styles.noMechanics}>Aucun mécanicien disponible. Rendez un mécanicien disponible avant de créer la réparation.</Text>
            ) : (
              <View style={styles.mechanicOptions}>
                {mechanics.map(mechanic => {
                  const selected = selectedMechanic === mechanic.id;
                  return (
                    <TouchableOpacity
                      key={mechanic.id}
                      style={[styles.mechanicOption, selected && styles.mechanicOptionSelected]}
                      onPress={() => setSelectedMechanic(mechanic.id)}
                    >
                      <Ionicons name="person-circle-outline" size={20} color={selected ? Colors.textInverse : Colors.primary} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.mechanicName, selected && styles.mechanicNameSelected]}>
                          {mechanic.firstName} {mechanic.lastName}
                        </Text>
                        {mechanic.specialty && (
                          <Text style={[styles.mechanicSpecialty, selected && styles.mechanicNameSelected]}>{mechanic.specialty}</Text>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
            <Input label="Description de l’intervention" placeholder="Panne, travaux demandés..." value={description} onChangeText={setDescription} multiline numberOfLines={3} />
            <Input label="Main-d’œuvre (DH)" placeholder="0" value={laborCost} onChangeText={setLaborCost} keyboardType="numeric" />
            <Text style={styles.priorityLabel}>Ordre d’importance</Text>
            <View style={styles.priorityOptions}>
              {PRIORITIES.map(option => (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.priorityOption, priority === option.value && styles.priorityOptionSelected]}
                  onPress={() => setPriority(option.value)}
                >
                  <Text style={[styles.priorityText, priority === option.value && styles.priorityTextSelected]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Input label="Ajouter des pièces" placeholder="Nom ou référence" value={partSearch} onChangeText={setPartSearch} leftIcon="search-outline" />
            {partSearch.trim().length > 0 && parts
              .filter(part => part.isActive && part.quantityInStock > 0 && !selectedParts.some(item => item.part.id === part.id)
                && `${part.name} ${part.reference}`.toLowerCase().includes(partSearch.toLowerCase()))
              .slice(0, 5)
              .map(part => (
                <TouchableOpacity
                  key={part.id}
                  style={styles.suggestion}
                  onPress={() => {
                    setSelectedParts(current => [...current, { part, quantity: 1 }]);
                    setPartSearch('');
                  }}
                >
                  <Text style={styles.suggestionTitle}>{part.name} ({part.reference})</Text>
                  <Text style={styles.suggestionDetails}>
                    {part.quantityInStock} en stock · {Number(part.salePrice).toLocaleString('fr-MA')} DH / unité
                  </Text>
                </TouchableOpacity>
              ))}
            {selectedParts.map(({ part, quantity }) => (
              <View key={part.id} style={styles.selectedPart}>
                <View style={styles.selectedPartInfo}>
                  <Text style={styles.suggestionTitle}>{part.name}</Text>
                  <Text style={styles.suggestionDetails}>{Number(part.salePrice).toLocaleString('fr-MA')} DH / unité</Text>
                </View>
                <Input
                  label="Qté"
                  value={String(quantity)}
                  onChangeText={value => setSelectedParts(current =>
                    current.map(item => item.part.id === part.id ? { ...item, quantity: Number(value) || 0 } : item))}
                  keyboardType="numeric"
                  containerStyle={styles.quantityInput}
                />
                <TouchableOpacity onPress={() => setSelectedParts(current => current.filter(item => item.part.id !== part.id))}>
                  <Ionicons name="close-circle" size={22} color={Colors.error} />
                </TouchableOpacity>
              </View>
            ))}
            <Text style={styles.totalEstimate}>
              Total HT estimé : {(Number(laborCost || 0) + selectedParts.reduce((sum, item) => sum + Number(item.part.salePrice) * item.quantity, 0)).toLocaleString('fr-MA')} DH
              {'\n'}La facture TTC (TVA 20 %) sera émise après validation.
            </Text>
            <Button title="Créer et affecter la réparation" onPress={handleCreate} loading={saving} disabled={loadingMechanics || mechanics.length === 0} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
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
  filters: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, backgroundColor: Colors.surface, gap: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  chip: { paddingHorizontal: Spacing.md, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },
  chipTextActive: { color: Colors.textInverse },
  list: { padding: Spacing.md, gap: Spacing.sm, flexGrow: 1 },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, ...Shadow.sm, gap: 6 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  orderNum: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  vehicle: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  client: { fontSize: 13, color: Colors.textSecondary },
  assignedMechanic: { fontSize: 12, color: Colors.accent, fontWeight: '600' },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  costs: { gap: 2 },
  cost: { fontSize: 12, color: Colors.textSecondary },
  date: { fontSize: 11, color: Colors.textMuted },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  modalBody: { padding: Spacing.lg, paddingBottom: Spacing.xl },
  suggestion: { padding: Spacing.md, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, marginTop: -Spacing.sm, marginBottom: Spacing.sm },
  suggestionTitle: { fontSize: 14, color: Colors.textPrimary, fontWeight: '600' },
  suggestionDetails: { fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
  mechanicLabel: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing.xs },
  mechanicOptions: { gap: Spacing.xs, marginBottom: Spacing.md },
  mechanicOption: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, backgroundColor: Colors.surface },
  mechanicOptionSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  mechanicName: { fontSize: 13, color: Colors.textPrimary, fontWeight: '600' },
  mechanicNameSelected: { color: Colors.textInverse },
  mechanicSpecialty: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  mechanicLoading: { fontSize: 12, color: Colors.textMuted, marginBottom: Spacing.md },
  noMechanics: { color: Colors.error, fontSize: 12, marginBottom: Spacing.md },
  priorityLabel: { fontSize: 13, fontWeight: '500', color: Colors.textSecondary, marginBottom: Spacing.xs },
  priorityOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs, marginBottom: Spacing.md },
  priorityOption: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.full },
  priorityOptionSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  priorityText: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
  priorityTextSelected: { color: Colors.textInverse },
  selectedPart: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.sm, backgroundColor: Colors.surface, borderRadius: Radius.md, marginBottom: Spacing.sm },
  selectedPartInfo: { flex: 1 },
  quantityInput: { width: 75, marginBottom: 0 },
  totalEstimate: { fontSize: 13, lineHeight: 20, color: Colors.textSecondary, marginTop: Spacing.md },
});
