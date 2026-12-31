import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl,
  Alert, Modal, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { employeesApi, Employee, CreateMechanicInput } from '../../../services/api';
import { SearchBar } from '../../../components/ui/SearchBar';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius, Shadow } from '../../../constants/Layout';
import { useAuthStore } from '../../../stores/authStore';

const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Admin', RECEPTIONIST: 'Réceptionniste',
  MECHANIC: 'Mécanicien', STOCK_MANAGER: 'Responsable Stock',
};

export default function EmployeesScreen() {
  const isAdmin = useAuthStore(state => state.user?.role === 'ADMIN');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<CreateMechanicInput>({
    email: '', firstName: '', lastName: '', phone: '', specialty: '',
  });

  const fetch = useCallback(async () => {
    try { const { data } = await employeesApi.list({ search: search || undefined }); setEmployees(data); }
    catch { } finally { setLoading(false); setRefreshing(false); }
  }, [search]);

  useEffect(() => { fetch(); }, [fetch]);

  const setField = (field: keyof CreateMechanicInput) => (value: string) => {
    setForm(current => ({ ...current, [field]: value }));
  };

  const handleCreate = async () => {
    if (!form.email.trim() || !form.firstName.trim() || !form.lastName.trim()) {
      Alert.alert('Champs requis', 'Saisissez le prénom, le nom et l’adresse e-mail du mécanicien.');
      return;
    }

    setSaving(true);
    try {
      const { data: employee } = await employeesApi.createMechanic(form);
      setShowCreate(false);
      setForm({ email: '', firstName: '', lastName: '', phone: '', specialty: '' });
      await fetch();
      Alert.alert(
        'Compte mécanicien créé',
        `${employee.firstName} ${employee.lastName} peut se connecter avec ${employee.user?.email || form.email} et le mot de passe provisoire macnicien123.`,
      );
    } catch (error: unknown) {
      Alert.alert('Erreur', error instanceof Error ? error.message : 'Impossible de créer le compte mécanicien.');
    } finally {
      setSaving(false);
    }
  };

  const renderItem = ({ item }: { item: Employee }) => (
    <View style={styles.card}>
      <View style={[styles.avatar, { backgroundColor: item.isAvailable ? Colors.primary : Colors.textMuted }]}>
        <Text style={styles.avatarText}>{item.firstName[0]}{item.lastName[0]}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{item.firstName} {item.lastName}</Text>
        <Text style={styles.role}>{ROLE_LABELS[item.user?.role ?? ''] ?? item.user?.role}</Text>
        {item.specialty && <Text style={styles.specialty}>{item.specialty}</Text>}
        {item.user?.email && <Text style={styles.email}>{item.user.email}</Text>}
      </View>
      <View style={[styles.avail, { backgroundColor: item.isAvailable ? Colors.successLight : Colors.errorLight }]}>
        <Text style={[styles.availText, { color: item.isAvailable ? Colors.success : Colors.error }]}>
          {item.isAvailable ? 'Disponible' : 'Occupé'}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Employés</Text>
        {isAdmin && (
          <TouchableOpacity onPress={() => setShowCreate(true)} style={styles.addBtn} accessibilityLabel="Créer un mécanicien">
            <Ionicons name="person-add-outline" size={20} color={Colors.textInverse} />
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.searchWrap}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Nom, spécialité..." />
      </View>
      <FlatList
        data={employees} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetch(); }} tintColor={Colors.accent} />}
        ListEmptyComponent={!loading ? <EmptyState icon="people-circle-outline" title="Aucun employé" /> : undefined}
      />
      <Modal visible={showCreate} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowCreate(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouveau mécanicien</Text>
            <TouchableOpacity onPress={() => setShowCreate(false)} accessibilityLabel="Fermer">
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Input label="Prénom" placeholder="Prénom" value={form.firstName} onChangeText={setField('firstName')} required />
            <Input label="Nom" placeholder="Nom" value={form.lastName} onChangeText={setField('lastName')} required />
            <Input label="Adresse e-mail de connexion" placeholder="mecanicien@garage.ma" value={form.email} onChangeText={setField('email')} keyboardType="email-address" autoCapitalize="none" required />
            <Input label="Téléphone" placeholder="06..." value={form.phone} onChangeText={setField('phone')} keyboardType="phone-pad" />
            <Input label="Spécialité (facultatif)" placeholder="Moteur, diagnostic..." value={form.specialty} onChangeText={setField('specialty')} />
            <Text style={styles.passwordHint}>
              Mot de passe provisoire : macnicien123. Nous recommandons de le remplacer après la première connexion.
            </Text>
            <Button title="Créer le compte" onPress={handleCreate} loading={saving} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, padding: Spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.textInverse },
  addBtn: { width: 36, height: 36, backgroundColor: Colors.accent, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  searchWrap: { padding: Spacing.md, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  list: { padding: Spacing.md, gap: Spacing.sm, flexGrow: 1 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, ...Shadow.sm, gap: Spacing.md },
  avatar: { width: 48, height: 48, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: Colors.textInverse, fontSize: 16, fontWeight: '700' },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  role: { fontSize: 12, color: Colors.accent, fontWeight: '500', marginTop: 2 },
  specialty: { fontSize: 12, color: Colors.textSecondary },
  email: { fontSize: 11, color: Colors.textMuted },
  avail: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  availText: { fontSize: 11, fontWeight: '600' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  modalBody: { padding: Spacing.lg },
  passwordHint: { fontSize: 12, color: Colors.warning, lineHeight: 18 },
});
