import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Alert, Modal, KeyboardAvoidingView, Platform, ActivityIndicator, Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  financesApi, MonthlyReport, Expense, CreateExpenseInput, ReceivableItem, DebtItem,
  RecurringExpense, CreateRecurringExpenseInput,
} from '../../../services/api';
import { Card } from '../../../components/ui/Card';
import { KpiCard } from '../../../components/ui/KpiCard';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius } from '../../../constants/Layout';

type Tab = 'overview' | 'expenses' | 'receivables' | 'debts';

const EXPENSE_CATEGORIES = [
  'PARTS_PURCHASE', 'SALARY', 'RENT', 'UTILITIES',
  'MAINTENANCE', 'MARKETING', 'TAXES', 'INSURANCE', 'OTHER',
];
const CAT_LABELS: Record<string, string> = {
  PARTS_PURCHASE: 'Achats pièces', SALARY: 'Salaires', RENT: 'Loyer',
  UTILITIES: 'Charges', MAINTENANCE: 'Maintenance', MARKETING: 'Marketing',
  TAXES: 'Impôts', INSURANCE: 'Assurance', OTHER: 'Autre',
};

export default function FinancesScreen() {
  const now = new Date();
  const [tab, setTab] = useState<Tab>('overview');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [receivables, setReceivables] = useState<ReceivableItem[]>([]);
  const [debts, setDebts] = useState<DebtItem[]>([]);
  const [recurringExpenses, setRecurringExpenses] = useState<RecurringExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<Partial<CreateExpenseInput>>({
    category: 'OTHER', description: '', amount: 0,
    expenseDate: now.toISOString().split('T')[0],
  });
  const [saving, setSaving] = useState(false);
  const [showRecurring, setShowRecurring] = useState(false);
  const [recurringForm, setRecurringForm] = useState<Partial<CreateRecurringExpenseInput>>({
    category: 'RENT', description: '', amount: 0, startsOn: now.toISOString().split('T')[0],
  });
  const [savingRecurring, setSavingRecurring] = useState(false);
  const [savingRecurringId, setSavingRecurringId] = useState<number | null>(null);
  const [selectedDebt, setSelectedDebt] = useState<DebtItem | null>(null);
  const [supplierPaymentAmount, setSupplierPaymentAmount] = useState('');
  const [supplierPaymentMode, setSupplierPaymentMode] = useState<'CASH' | 'CARD' | 'BANK_TRANSFER'>('CASH');
  const [savingSupplierPayment, setSavingSupplierPayment] = useState(false);

  const setF = (k: keyof CreateExpenseInput) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  const fetchAll = useCallback(async () => {
    try {
      const monthStart = `${year}-${String(month).padStart(2, '0')}-01`;
      const monthEnd = `${year}-${String(month).padStart(2, '0')}-${String(new Date(year, month, 0).getDate()).padStart(2, '0')}`;
      const [rep, exp, rec, deb, recurring] = await Promise.all([
        financesApi.getMonthlyReport(year, month),
        financesApi.listExpenses({ from: monthStart, to: monthEnd, limit: 100 }),
        financesApi.getReceivables(),
        financesApi.getDebts(),
        financesApi.listRecurringExpenses(),
      ]);
      setReport(rep.data);
      setExpenses(exp.data);
      setReceivables(rec.data);
      setDebts(deb.data);
      setRecurringExpenses(recurring.data);
      setLoadError(null);
    } catch (e) {
      console.error('Financial data refresh failed', e);
      setLoadError('Impossible de mettre à jour les données financières. Vérifiez la connexion puis réessayez.');
    }
    finally { setLoading(false); setRefreshing(false); }
  }, [year, month]);

  useFocusEffect(useCallback(() => {
    let active = true;
    const refresh = () => {
      if (active) void fetchAll();
    };

    refresh();
    const interval = setInterval(refresh, 30_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [fetchAll]));

  const handleAddExpense = async () => {
    if (!form.description || !form.amount || !form.expenseDate) {
      Alert.alert('Requis', 'Description, montant et date obligatoires');
      return;
    }
    setSaving(true);
    try {
      await financesApi.createExpense(form as CreateExpenseInput);
      setShowAdd(false);
      setForm({ category: 'OTHER', description: '', amount: 0, expenseDate: now.toISOString().split('T')[0] });
      await fetchAll();
    } catch (e: unknown) { Alert.alert('Erreur', e instanceof Error ? e.message : 'Erreur'); }
    finally { setSaving(false); }
  };

  const handleAddRecurring = async () => {
    if (!recurringForm.description?.trim() || !recurringForm.amount || recurringForm.amount <= 0 || !recurringForm.startsOn) {
      Alert.alert('Requis', 'Catégorie, description, montant positif et date de début sont obligatoires.');
      return;
    }
    setSavingRecurring(true);
    try {
      await financesApi.createRecurringExpense(recurringForm as CreateRecurringExpenseInput);
      setShowRecurring(false);
      setRecurringForm({ category: 'RENT', description: '', amount: 0, startsOn: now.toISOString().split('T')[0] });
      await fetchAll();
    } catch (error: unknown) {
      Alert.alert('Erreur', error instanceof Error ? error.message : 'Impossible de créer la charge récurrente.');
    } finally {
      setSavingRecurring(false);
    }
  };

  const handleToggleRecurring = async (rule: RecurringExpense, isActive: boolean) => {
    setSavingRecurringId(rule.id);
    try {
      await financesApi.setRecurringExpenseActive(rule.id, isActive);
      await fetchAll();
    } catch (error: unknown) {
      Alert.alert('Erreur', error instanceof Error ? error.message : 'Impossible de modifier la charge récurrente.');
    } finally {
      setSavingRecurringId(null);
    }
  };

  const handleSupplierPayment = async () => {
    const amount = Number(supplierPaymentAmount);
    if (!selectedDebt || !Number.isFinite(amount) || amount <= 0 || amount > selectedDebt.outstanding) {
      Alert.alert('Montant invalide', 'Saisissez un montant positif qui ne dépasse pas le solde fournisseur.');
      return;
    }
    setSavingSupplierPayment(true);
    try {
      await financesApi.recordSupplierPayment(selectedDebt.id, { amount, mode: supplierPaymentMode });
      setSelectedDebt(null);
      setSupplierPaymentAmount('');
      await fetchAll();
      Alert.alert('Paiement enregistré', 'Le paiement a été ajouté aux dépenses de pièces.');
    } catch (error: unknown) {
      Alert.alert('Erreur', error instanceof Error ? error.message : 'Impossible d’enregistrer le paiement.');
    } finally {
      setSavingSupplierPayment(false);
    }
  };

  const prevMonth = () => { if (month === 1) { setYear(y => y - 1); setMonth(12); } else setMonth(m => m - 1); };
  const nextMonth = () => { if (month === 12) { setYear(y => y + 1); setMonth(1); } else setMonth(m => m + 1); };

  const MONTH_NAMES = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];

  if (loading) return <View style={styles.loading}><ActivityIndicator size="large" color={Colors.accent} /></View>;

  const totalReceivables = receivables.reduce((s, r) => s + r.outstanding, 0);
  const totalDebts = debts.reduce((s, d) => s + d.outstanding, 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Gestion Financière</Text>
        <TouchableOpacity onPress={() => setShowAdd(true)} style={styles.addBtn}>
          <Ionicons name="add" size={22} color={Colors.textInverse} />
        </TouchableOpacity>
      </View>

      {/* Period selector */}
      <View style={styles.periodBar}>
        <TouchableOpacity onPress={prevMonth} style={styles.periodArrow}>
          <Ionicons name="chevron-back" size={20} color={Colors.primary} />
        </TouchableOpacity>
        <Text style={styles.periodLabel}>{MONTH_NAMES[month - 1]} {year}</Text>
        <TouchableOpacity onPress={nextMonth} style={styles.periodArrow}>
          <Ionicons name="chevron-forward" size={20} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Tab bar */}
      <View style={styles.tabBar}>
        {(['overview', 'expenses', 'receivables', 'debts'] as Tab[]).map(t => {
          const labels: Record<Tab, string> = { overview: 'Vue d\'ensemble', expenses: 'Dépenses', receivables: 'Créances', debts: 'Dettes' };
          return (
            <TouchableOpacity key={t} style={[styles.tabItem, tab === t && styles.tabActive]} onPress={() => setTab(t)}>
              <Text style={[styles.tabLabel, tab === t && styles.tabLabelActive]}>{labels[t]}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAll(); }} tintColor={Colors.accent} />}
      >
        {loadError && <Text style={styles.errorText}>{loadError}</Text>}

        {/* Overview */}
        {tab === 'overview' && report && (
          <>
            <View style={styles.kpiRow}>
              <KpiCard label="Chiffre d'affaires" value={`${report.revenue.total.toLocaleString('fr-MA')} DH`} icon="trending-up-outline" iconColor={Colors.success} iconBg={Colors.successLight} style={{ flex: 1 }} />
              <KpiCard label="Dépenses" value={`${report.expenses.total.toLocaleString('fr-MA')} DH`} icon="trending-down-outline" iconColor={Colors.error} iconBg={Colors.errorLight} style={{ flex: 1 }} />
            </View>
            <View style={styles.kpiRow}>
              <KpiCard
                label="Bénéfice net"
                value={`${report.profit.toLocaleString('fr-MA')} DH`}
                icon="cash-outline"
                iconColor={report.profit >= 0 ? Colors.success : Colors.error}
                iconBg={report.profit >= 0 ? Colors.successLight : Colors.errorLight}
                style={{ flex: 1 }}
              />
              <KpiCard label="Marge" value={`${report.margin}%`} icon="pie-chart-outline" iconColor={Colors.accent} iconBg={Colors.infoLight} style={{ flex: 1 }} />
            </View>

            {/* Profit visual bar */}
            <Card>
              <Text style={styles.barTitle}>Répartition du CA</Text>
              <View style={styles.profitBar}>
                <View style={[styles.profitSegment, { flex: report.expenses.total / (report.revenue.total || 1), backgroundColor: Colors.error + 'CC' }]} />
                <View style={[styles.profitSegment, { flex: Math.max(0, report.profit) / (report.revenue.total || 1), backgroundColor: Colors.success + 'CC' }]} />
              </View>
              <View style={styles.legend}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: Colors.error }]} />
                  <Text style={styles.legendText}>Dépenses {report.expenses.total.toLocaleString('fr-MA')} DH</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: Colors.success }]} />
                  <Text style={styles.legendText}>Bénéfice {Math.max(0, report.profit).toLocaleString('fr-MA')} DH</Text>
                </View>
              </View>
            </Card>

            {/* Expenses by category */}
            {report.expenses.byCategory.length > 0 && (
              <Card>
                <Text style={styles.sectionTitle}>Dépenses par catégorie</Text>
                {report.expenses.byCategory.map(cat => (
                  <View key={cat.category} style={styles.catRow}>
                    <Text style={styles.catName}>{CAT_LABELS[cat.category] || cat.category}</Text>
                    <Text style={styles.catCount}>{cat.count}×</Text>
                    <Text style={styles.catAmount}>{cat.total.toLocaleString('fr-MA')} DH</Text>
                  </View>
                ))}
              </Card>
            )}

            {/* Summary balances */}
            <View style={styles.kpiRow}>
              <KpiCard label="Créances clients" value={`${totalReceivables.toLocaleString('fr-MA')} DH`} icon="people-outline" iconColor={Colors.warning} iconBg={Colors.warningLight} style={{ flex: 1 }} />
              <KpiCard label="Dettes fournisseurs" value={`${totalDebts.toLocaleString('fr-MA')} DH`} icon="business-outline" iconColor={Colors.error} iconBg={Colors.errorLight} style={{ flex: 1 }} />
            </View>
          </>
        )}

        {/* Expenses list */}
        {tab === 'expenses' && (
          <>
            {report && (
              <Card>
                <Text style={styles.sectionTitle}>Total des dépenses du mois</Text>
                <Text style={styles.expenseTotal}>{report.expenses.total.toLocaleString('fr-MA')} DH</Text>
                <Text style={styles.expDate}>{report.expenses.count} dépense(s) enregistrée(s)</Text>
              </Card>
            )}
            <Card style={styles.recurringSection}>
              <View style={styles.recurringHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sectionTitle}>Charges mensuelles automatiques</Text>
                  <Text style={styles.expDate}>Générées une fois par mois à partir de leur date de début.</Text>
                </View>
                <TouchableOpacity onPress={() => setShowRecurring(true)} style={styles.smallAddBtn} accessibilityLabel="Ajouter une charge récurrente">
                  <Ionicons name="add" size={20} color={Colors.textInverse} />
                </TouchableOpacity>
              </View>
              {recurringExpenses.length === 0 && <Text style={styles.empty}>Aucune charge récurrente configurée</Text>}
              {recurringExpenses.map(rule => (
                <View key={rule.id} style={styles.recurringRow}>
                  <View style={styles.recurringInfo}>
                    <Text style={styles.expDesc}>{rule.description}</Text>
                    <Text style={styles.expDate}>
                      {CAT_LABELS[rule.category] || rule.category} · {Number(rule.amount).toLocaleString('fr-MA')} DH/mois
                    </Text>
                  </View>
                  <Switch
                    value={rule.isActive}
                    disabled={savingRecurringId === rule.id}
                    onValueChange={value => handleToggleRecurring(rule, value)}
                    trackColor={{ false: Colors.border, true: Colors.successLight }}
                    thumbColor={rule.isActive ? Colors.success : Colors.textMuted}
                    accessibilityLabel={`${rule.isActive ? 'Suspendre' : 'Activer'} ${rule.description}`}
                  />
                </View>
              ))}
            </Card>
            {expenses.length === 0 && <Card><Text style={styles.empty}>Aucune dépense ce mois</Text></Card>}
            {expenses.map(exp => (
              <Card key={exp.id} style={styles.expCard}>
                <View style={styles.expHeader}>
                  <View style={[styles.catBadge, { backgroundColor: Colors.errorLight }]}>
                    <Text style={[styles.catBadgeText, { color: Colors.error }]}>{CAT_LABELS[exp.category] || exp.category}</Text>
                  </View>
                  <Text style={styles.expAmount}>{Number(exp.amount).toLocaleString('fr-MA')} DH</Text>
                </View>
                <Text style={styles.expDesc}>{exp.description}</Text>
                <Text style={styles.expDate}>{new Date(exp.expenseDate).toLocaleDateString('fr-MA')}</Text>
              </Card>
            ))}
          </>
        )}

        {/* Receivables */}
        {tab === 'receivables' && (
          <>
            {receivables.length === 0 && <Card><Text style={styles.empty}>Aucune créance en attente</Text></Card>}
            {receivables.map(r => (
              <Card key={r.id} style={styles.recCard}>
                <View style={styles.recHeader}>
                  <Text style={styles.recNumber}>{r.invoiceNumber}</Text>
                  <StatusBadge status={r.status} size="sm" />
                </View>
                <Text style={styles.recClient}>{r.client.firstName} {r.client.lastName} · {r.client.phone}</Text>
                <View style={styles.recAmounts}>
                  <Text style={styles.recTotal}>Total : {Number(r.totalAmount).toLocaleString('fr-MA')} DH</Text>
                  <Text style={[styles.recOutstanding, { color: Colors.error }]}>
                    Restant : {r.outstanding.toLocaleString('fr-MA')} DH
                  </Text>
                </View>
              </Card>
            ))}
          </>
        )}

        {/* Debts */}
        {tab === 'debts' && (
          <>
            {debts.length === 0 && <Card><Text style={styles.empty}>Aucune dette fournisseur</Text></Card>}
            {debts.map(d => (
              <Card key={d.id} style={styles.recCard}>
                <View style={styles.recHeader}>
                  <Text style={styles.recNumber}>{d.orderNumber}</Text>
                  <StatusBadge status={d.status} size="sm" />
                </View>
                <Text style={styles.recClient}>{d.supplier.name}</Text>
                <View style={styles.recAmounts}>
                  <Text style={styles.recTotal}>Total : {Number(d.totalAmount).toLocaleString('fr-MA')} DH</Text>
                  <Text style={[styles.recOutstanding, { color: Colors.error }]}>
                    Restant : {d.outstanding.toLocaleString('fr-MA')} DH
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.payDebtBtn}
                  onPress={() => {
                    setSelectedDebt(d);
                    setSupplierPaymentAmount(String(d.outstanding));
                    setSupplierPaymentMode('CASH');
                  }}
                >
                  <Ionicons name="cash-outline" size={16} color={Colors.primary} />
                  <Text style={styles.payDebtText}>Enregistrer un paiement fournisseur</Text>
                </TouchableOpacity>
              </Card>
            ))}
          </>
        )}
      </ScrollView>

      {/* Add Expense Modal */}
      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAdd(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouvelle dépense</Text>
            <TouchableOpacity onPress={() => setShowAdd(false)}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Text style={styles.inputLabel}>Catégorie</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catPicker}>
              {EXPENSE_CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catChip, form.category === cat && styles.catChipActive]}
                  onPress={() => setForm(f => ({ ...f, category: cat }))}
                >
                  <Text style={[styles.catChipText, form.category === cat && styles.catChipTextActive]}>
                    {CAT_LABELS[cat]}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Input
              label="Description"
              placeholder={form.category === 'SALARY' ? 'Salaire versé — employé, période...' : 'Achat huile moteur, loyer mensuel...'}
              value={form.description}
              onChangeText={setF('description')}
              required
            />
            {form.category === 'SALARY' && (
              <Text style={styles.expDate}>Enregistrez chaque versement de salaire séparément, à sa date réelle.</Text>
            )}
            <Input label="Montant (DH)" placeholder="500" value={String(form.amount || '')} onChangeText={v => setForm(f => ({ ...f, amount: Number(v) }))} keyboardType="numeric" required />
            <Input label="Date" placeholder="2027-01-15" value={form.expenseDate} onChangeText={setF('expenseDate')} required />
            <Input label="Référence (optionnel)" placeholder="Facture F-2027-001" value={form.reference} onChangeText={setF('reference')} />
            <Button title="Enregistrer la dépense" onPress={handleAddExpense} loading={saving} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={showRecurring} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowRecurring(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Nouvelle charge mensuelle</Text>
            <TouchableOpacity onPress={() => setShowRecurring(false)}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Text style={styles.inputLabel}>Catégorie</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catPicker}>
              {EXPENSE_CATEGORIES.map(category => (
                <TouchableOpacity
                  key={category}
                  style={[styles.catChip, recurringForm.category === category && styles.catChipActive]}
                  onPress={() => setRecurringForm(value => ({ ...value, category }))}
                >
                  <Text style={[styles.catChipText, recurringForm.category === category && styles.catChipTextActive]}>
                    {CAT_LABELS[category]}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Input label="Description" placeholder="Loyer de l'atelier" value={recurringForm.description} onChangeText={value => setRecurringForm(formValue => ({ ...formValue, description: value }))} required />
            <Input label="Montant mensuel (DH)" placeholder="5000" value={String(recurringForm.amount || '')} onChangeText={value => setRecurringForm(formValue => ({ ...formValue, amount: Number(value) }))} keyboardType="numeric" required />
            <Input label="Date de début" placeholder="2027-01-01" value={recurringForm.startsOn} onChangeText={value => setRecurringForm(formValue => ({ ...formValue, startsOn: value }))} required />
            <Button title="Créer la charge récurrente" onPress={handleAddRecurring} loading={savingRecurring} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={selectedDebt !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSelectedDebt(null)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Paiement fournisseur</Text>
            <TouchableOpacity onPress={() => setSelectedDebt(null)}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Text style={styles.expDesc}>{selectedDebt?.supplier.name} · {selectedDebt?.orderNumber}</Text>
            <Text style={styles.expDate}>Reste dû : {Number(selectedDebt?.outstanding || 0).toLocaleString('fr-MA')} DH</Text>
            <Input label="Montant payé (DH)" value={supplierPaymentAmount} onChangeText={setSupplierPaymentAmount} keyboardType="decimal-pad" required />
            <Text style={styles.inputLabel}>Mode de paiement</Text>
            <View style={styles.modes}>
              {[
                { value: 'CASH' as const, label: 'Espèces' },
                { value: 'CARD' as const, label: 'Carte' },
                { value: 'BANK_TRANSFER' as const, label: 'Virement' },
              ].map(option => (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.mode, supplierPaymentMode === option.value && styles.modeActive]}
                  onPress={() => setSupplierPaymentMode(option.value)}
                >
                  <Text style={[styles.modeText, supplierPaymentMode === option.value && styles.modeTextActive]}>{option.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Button title="Confirmer le paiement" onPress={handleSupplierPayment} loading={savingSupplierPayment} fullWidth size="lg" />
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { backgroundColor: Colors.primary, padding: Spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 20, fontWeight: '700', color: Colors.textInverse },
  addBtn: { width: 36, height: 36, backgroundColor: Colors.accent, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  periodBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface, padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: Spacing.xl },
  periodArrow: { padding: Spacing.sm },
  periodLabel: { fontSize: 16, fontWeight: '700', color: Colors.primary, minWidth: 100, textAlign: 'center' },
  tabBar: { flexDirection: 'row', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tabItem: { flex: 1, paddingVertical: Spacing.md, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: Colors.accent },
  tabLabel: { fontSize: 11, color: Colors.textMuted, fontWeight: '500' },
  tabLabelActive: { color: Colors.accent },
  content: { padding: Spacing.md, gap: Spacing.md },
  errorText: { color: Colors.error, textAlign: 'center' },
  kpiRow: { flexDirection: 'row', gap: Spacing.md },
  barTitle: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, marginBottom: Spacing.md },
  profitBar: { flexDirection: 'row', height: 20, borderRadius: 10, overflow: 'hidden', backgroundColor: Colors.border },
  profitSegment: { height: '100%' },
  legend: { flexDirection: 'row', justifyContent: 'space-around', marginTop: Spacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 11, color: Colors.textSecondary },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, marginBottom: Spacing.md },
  catRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  catName: { flex: 1, fontSize: 13, color: Colors.textPrimary },
  catCount: { fontSize: 12, color: Colors.textMuted, marginRight: Spacing.md },
  catAmount: { fontSize: 13, fontWeight: '600', color: Colors.error },
  empty: { color: Colors.textSecondary, textAlign: 'center', paddingVertical: Spacing.md },
  expCard: { gap: Spacing.sm },
  recurringSection: { gap: Spacing.sm },
  recurringHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  recurringRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: Colors.borderLight, paddingTop: Spacing.sm },
  recurringInfo: { flex: 1, gap: 2 },
  smallAddBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  expHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  catBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  catBadgeText: { fontSize: 11, fontWeight: '600' },
  expAmount: { fontSize: 15, fontWeight: '700', color: Colors.error },
  expenseTotal: { fontSize: 22, fontWeight: '700', color: Colors.error },
  expDesc: { fontSize: 13, color: Colors.textPrimary },
  expDate: { fontSize: 11, color: Colors.textMuted },
  recCard: { gap: Spacing.sm },
  recHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  recNumber: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  recClient: { fontSize: 13, color: Colors.textSecondary },
  recAmounts: { flexDirection: 'row', justifyContent: 'space-between' },
  recTotal: { fontSize: 13, color: Colors.textSecondary },
  recOutstanding: { fontSize: 14, fontWeight: '700' },
  payDebtBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.xs, paddingVertical: Spacing.sm, backgroundColor: Colors.infoLight, borderRadius: Radius.md },
  payDebtText: { color: Colors.primary, fontSize: 12, fontWeight: '600' },
  modes: { flexDirection: 'row', gap: Spacing.xs, marginBottom: Spacing.sm },
  mode: { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md },
  modeActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  modeText: { fontSize: 12, color: Colors.textSecondary },
  modeTextActive: { color: Colors.textInverse, fontWeight: '600' },
  inputLabel: { fontSize: 13, fontWeight: '500', color: Colors.textSecondary, marginBottom: Spacing.xs },
  catPicker: { flexDirection: 'row', gap: Spacing.sm, paddingBottom: Spacing.md },
  catChip: { paddingHorizontal: Spacing.md, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border },
  catChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catChipText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },
  catChipTextActive: { color: Colors.textInverse },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  modalBody: { padding: Spacing.lg },
});
