import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert, Modal, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { suppliersApi, Supplier, CreateSupplierInput } from '../../../services/api';
import { SearchBar } from '../../../components/ui/SearchBar';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius, Shadow } from '../../../constants/Layout';

export default function SuppliersScreen() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<Partial<CreateSupplierInput>>({ name: '', phone: '', email: '', address: '' });
  const [saving, setSaving] = useState(false);

  const setF = (k: keyof CreateSupplierInput) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  const fetch = useCallback(async () => {
    try { const { data } = await suppliersApi.list({ search: search || undefined }); setSuppliers(data); }
    catch { } finally { setLoading(false); setRefreshing(false); }
  }, [search]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleSave = async () => {
    if (!form.name) { Alert.alert('Requis', 'Nom du fournisseur requis'); return; }
    setSaving(true);
    try { await suppliersApi.create(form as CreateSupplierInput); setShowAdd(false); fetch(); }
    catch (e: unknown) { Alert.alert('Erreur', e instanceof Error ? e.message : 'Erreur'); }
    finally { setSaving(false); }
  };

  const renderItem = ({ item }: { item: Supplier }) => (
    <View style={styles.card}>
      <View style={styles.iconWrap}>
        <Ionicons name="business-outline" size={24} color={Colors.primary} />
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        {item.phone && <Text style={styles.detail}>{item.phone}</Text>}
        {item.email && <Text style={styles.detail}>{item.email}</Text>}
        {item.address && <Text style={styles.detail}>{item.address}</Text>}
      </View>
      {item.rating && (
        <View style={styles.ratingWrap}>
          <Ionicons name="star" size={14} color={Colors.warning} />
          <Text style={styles.rating}>{item.rating}</Text>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Fournisseurs</Text>
        <TouchableOpacity onPress={() => setShowAdd(true)} style={styles.addBtn}>
          <Ionicons name="add" size={22} color={Colors.textInverse} />
        </TouchableOpacity>
      </View>
      <View style={styles.searchWrap}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Nom, email..." />
      </View>
      <FlatList
        data={suppliers} keyExtractor={i => String(i.id)} renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetch(); }} tintColor={Colors.accent} />}
        ListEmptyComponent={!loading ? <EmptyState icon="business-outline" title="Aucun fournisseur" actionLabel="Ajouter" onAction={() => setShowAdd(true)} /> : undefined}
      />
      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAdd(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouveau fournisseur</Text>
            <TouchableOpacity onPress={() => setShowAdd(false)}><Ionicons name="close" size={24} color={Colors.textSecondary} /></TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Input label="Nom" placeholder="AutoParts Maroc" value={form.name} onChangeText={setF('name')} required />
            <Input label="Téléphone" placeholder="0522334455" value={form.phone} onChangeText={setF('phone')} keyboardType="phone-pad" />
            <Input label="Email" placeholder="commandes@fournisseur.ma" value={form.email} onChangeText={setF('email')} keyboardType="email-address" />
            <Input label="Adresse" placeholder="Zone Industrielle, Casablanca" value={form.address} onChangeText={setF('address')} />
            <Button title="Enregistrer" onPress={handleSave} loading={saving} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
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
  iconWrap: { width: 48, height: 48, borderRadius: Radius.md, backgroundColor: Colors.infoLight, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  detail: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  ratingWrap: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  rating: { fontSize: 13, fontWeight: '600', color: Colors.warning },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  modalBody: { padding: Spacing.lg },
});
