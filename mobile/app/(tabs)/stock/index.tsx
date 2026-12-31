import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, Alert, Modal, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { stockApi, Part, CreatePartInput } from '../../../services/api';
import { SearchBar } from '../../../components/ui/SearchBar';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius, Shadow } from '../../../constants/Layout';

export default function StockScreen() {
  const router = useRouter();
  const [parts, setParts] = useState<Part[]>([]);
  const [search, setSearch] = useState('');
  const [showLowStock, setShowLowStock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<Partial<CreatePartInput>>({
    reference: '', name: '', purchasePrice: 0, salePrice: 0, minimumStock: 5, quantityInStock: 0,
  });
  const [saving, setSaving] = useState(false);
  const [selectedPart, setSelectedPart] = useState<Part | null>(null);
  const [adjustType, setAdjustType] = useState<'ENTRY' | 'EXIT'>('ENTRY');
  const [adjustQuantity, setAdjustQuantity] = useState('1');
  const [savingAdjust, setSavingAdjust] = useState(false);
  const [archivePart, setArchivePart] = useState<Part | null>(null);
  const [savingArchive, setSavingArchive] = useState(false);

  const setF = (k: keyof CreatePartInput) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  const fetchParts = useCallback(async () => {
    try {
      const { data } = await stockApi.list({ search: search || undefined, lowStock: showLowStock || undefined });
      setParts(data);
    } catch { } finally { setLoading(false); setRefreshing(false); }
  }, [search, showLowStock]);

  useEffect(() => { fetchParts(); }, [fetchParts]);

  const handleSave = async () => {
    if (!form.reference || !form.name || !form.salePrice) {
      Alert.alert('Champs requis', 'Référence, nom et prix de vente sont obligatoires.');
      return;
    }
    setSaving(true);
    try {
      await stockApi.create(form as CreatePartInput);
      setShowAdd(false);
      setForm({ reference: '', name: '', purchasePrice: 0, salePrice: 0, minimumStock: 5, quantityInStock: 0 });
      fetchParts();
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Erreur');
    } finally { setSaving(false); }
  };

  const handleAdjustStock = async () => {
    const quantity = Number(adjustQuantity);
    if (!selectedPart || !Number.isInteger(quantity) || quantity < 1) {
      Alert.alert('Quantité invalide', 'Saisissez une quantité entière supérieure à zéro.');
      return;
    }
    setSavingAdjust(true);
    try {
      await stockApi.adjust(selectedPart.id, quantity, adjustType, 'Ajustement depuis le stock');
      setSelectedPart(null);
      fetchParts();
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible de modifier le stock');
    } finally { setSavingAdjust(false); }
  };

  const handleArchivePart = async () => {
    if (!archivePart) return;
    setSavingArchive(true);
    try {
      await stockApi.archive(archivePart.id);
      setArchivePart(null);
      fetchParts();
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible de retirer cette pièce');
    } finally { setSavingArchive(false); }
  };

  const renderItem = ({ item }: { item: Part }) => (
    <View style={styles.card}>
      <View style={[styles.stockIndicator, { backgroundColor: item.isOutOfStock ? Colors.error : item.isLowStock ? Colors.warning : Colors.success }]} />
      <TouchableOpacity
        style={styles.info}
        onPress={() => router.push({ pathname: '/(tabs)/stock/[id]', params: { id: item.id } } as never)}
      >
          <View style={styles.row}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.ref}>{item.reference}</Text>
          </View>
          <Text style={styles.category}>{item.category?.name}</Text>
          <View style={styles.row}>
            <View style={[styles.qtyBadge, { backgroundColor: item.isOutOfStock ? Colors.errorLight : item.isLowStock ? Colors.warningLight : Colors.successLight }]}>
              <Text style={[styles.qty, { color: item.isOutOfStock ? Colors.error : item.isLowStock ? Colors.warning : Colors.success }]}>
                {item.quantityInStock} {item.unit}
              </Text>
            </View>
            <Text style={styles.price}>{Number(item.salePrice).toLocaleString('fr-MA')} DH</Text>
          </View>
      </TouchableOpacity>
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionButton}
          accessibilityLabel={`Ajouter du stock pour ${item.name}`}
          onPress={() => {
            setSelectedPart(item);
            setAdjustType('ENTRY');
            setAdjustQuantity('1');
          }}
        >
          <Ionicons name="add" size={18} color={Colors.success} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          accessibilityLabel={`Diminuer le stock pour ${item.name}`}
          onPress={() => {
            setSelectedPart(item);
            setAdjustType('EXIT');
            setAdjustQuantity('1');
          }}
        >
          <Ionicons name="remove" size={18} color={Colors.warning} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          accessibilityLabel={`Retirer ${item.name} du stock`}
          onPress={() => setArchivePart(item)}
        >
          <Ionicons name="trash-outline" size={17} color={Colors.error} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Stock</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => setShowLowStock(!showLowStock)}
            style={[styles.filterBtn, showLowStock && styles.filterBtnActive]}
          >
            <Ionicons name="warning-outline" size={18} color={showLowStock ? Colors.textInverse : Colors.textInverse} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowAdd(true)} style={styles.addBtn}>
            <Ionicons name="add" size={22} color={Colors.textInverse} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Nom, référence, code-barres..." />
        {showLowStock && (
          <View style={styles.alertBanner}>
            <Ionicons name="warning" size={16} color={Colors.warning} />
            <Text style={styles.alertText}>Affichage : stock faible uniquement</Text>
          </View>
        )}
      </View>

      <FlatList
        data={parts}
        keyExtractor={i => String(i.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchParts(); }} tintColor={Colors.accent} />}
        ListEmptyComponent={!loading ? <EmptyState icon="cube-outline" title="Aucune pièce" actionLabel="Ajouter une pièce" onAction={() => setShowAdd(true)} /> : undefined}
      />

      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAdd(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouvelle pièce</Text>
            <TouchableOpacity onPress={() => setShowAdd(false)}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <View style={styles.rowInput}>
              <Input label="Référence" placeholder="FR-001" value={form.reference} onChangeText={setF('reference')} required containerStyle={styles.half} />
              <Input label="Seuil min." placeholder="5" value={String(form.minimumStock || '')} onChangeText={v => setForm(f => ({ ...f, minimumStock: Number(v) }))} keyboardType="numeric" containerStyle={styles.half} />
            </View>
            <Input label="Désignation" placeholder="Plaquettes de frein avant" value={form.name} onChangeText={setF('name')} required />
            <Input label="Description" placeholder="Description courte..." value={form.description} onChangeText={setF('description')} multiline />
            <Input label="Quantité initiale" placeholder="0" value={String(form.quantityInStock ?? 0)} onChangeText={v => setForm(f => ({ ...f, quantityInStock: Number(v) }))} keyboardType="numeric" />
            <View style={styles.rowInput}>
              <Input label="Prix achat (DH)" placeholder="120" value={String(form.purchasePrice || '')} onChangeText={v => setForm(f => ({ ...f, purchasePrice: Number(v) }))} keyboardType="numeric" containerStyle={styles.half} />
              <Input label="Prix vente (DH)" placeholder="220" value={String(form.salePrice || '')} onChangeText={v => setForm(f => ({ ...f, salePrice: Number(v) }))} keyboardType="numeric" containerStyle={styles.half} required />
            </View>
            <Input label="Code-barres (optionnel)" placeholder="1234567890" value={form.barcode} onChangeText={setF('barcode')} leftIcon="barcode-outline" />
            <Button title="Ajouter la pièce" onPress={handleSave} loading={saving} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={!!selectedPart} animationType="slide" transparent onRequestClose={() => setSelectedPart(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.actionModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{adjustType === 'ENTRY' ? 'Ajouter au stock' : 'Diminuer le stock'}</Text>
              <TouchableOpacity onPress={() => setSelectedPart(null)}>
                <Ionicons name="close" size={24} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.currentStock}>
                {selectedPart?.name} — stock actuel : {selectedPart?.quantityInStock} {selectedPart?.unit}
              </Text>
              <Input label="Quantité" value={adjustQuantity} onChangeText={setAdjustQuantity} keyboardType="numeric" required />
              <Button title="Valider le mouvement" onPress={handleAdjustStock} loading={savingAdjust} fullWidth size="lg" />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={!!archivePart} animationType="fade" transparent onRequestClose={() => setArchivePart(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.actionModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Retirer la pièce</Text>
              <TouchableOpacity onPress={() => setArchivePart(null)}>
                <Ionicons name="close" size={24} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.currentStock}>
                {archivePart?.name} sera retirée du stock actif. Son historique de mouvements et de réparations sera conservé.
              </Text>
              <Button title="Retirer du stock" onPress={handleArchivePart} loading={savingArchive} fullWidth size="lg" />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.textInverse },
  headerActions: { flexDirection: 'row', gap: Spacing.sm },
  filterBtn: { width: 36, height: 36, backgroundColor: Colors.warning, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  filterBtnActive: { backgroundColor: Colors.error },
  addBtn: { width: 36, height: 36, backgroundColor: Colors.accent, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  searchWrap: { padding: Spacing.md, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: Spacing.sm },
  alertBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.warningLight, padding: Spacing.sm, borderRadius: Radius.sm },
  alertText: { fontSize: 13, color: Colors.warning, fontWeight: '500' },
  list: { padding: Spacing.md, gap: Spacing.sm, flexGrow: 1 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, ...Shadow.sm, gap: Spacing.sm, overflow: 'hidden' },
  stockIndicator: { width: 4, height: '100%', position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 2 },
  info: { flex: 1, paddingLeft: Spacing.sm },
  actions: { flexDirection: 'row', gap: 2 },
  actionButton: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.sm, backgroundColor: Colors.background },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  name: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, flex: 1 },
  ref: { fontSize: 12, color: Colors.textMuted, fontFamily: 'monospace' },
  category: { fontSize: 12, color: Colors.textSecondary, marginBottom: 6 },
  qtyBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  qty: { fontSize: 13, fontWeight: '700' },
  price: { fontSize: 13, fontWeight: '600', color: Colors.primary },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  modalBody: { padding: Spacing.lg },
  rowInput: { flexDirection: 'row', gap: Spacing.md },
  half: { flex: 1 },
  modalBackdrop: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.45)', padding: Spacing.lg },
  actionModal: { backgroundColor: Colors.surface, borderRadius: Radius.lg, overflow: 'hidden' },
  currentStock: { fontSize: 14, color: Colors.textSecondary, marginBottom: Spacing.md },
});
