import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuthStore } from '../../../stores/authStore';
import { clientSpaceApi, ClientDashboard, RepairDetail, InvoiceDetail, Appointment } from '../../../services/api';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { KpiCard } from '../../../components/ui/KpiCard';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius, Shadow } from '../../../constants/Layout';

type Tab = 'dashboard' | 'repairs' | 'invoices' | 'appointments';

export default function ClientSpaceScreen() {
  const router = useRouter();
  const logout = useAuthStore(state => state.logout);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [dashboard, setDashboard] = useState<ClientDashboard | null>(null);
  const [repairs, setRepairs] = useState<RepairDetail[]>([]);
  const [invoices, setInvoices] = useState<InvoiceDetail[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [showReview, setShowReview] = useState(false);
  const [payingInvoiceId, setPayingInvoiceId] = useState<number | null>(null);

  const fetchAll = useCallback(async () => {
    try {
      const [dash, rep, inv, appt] = await Promise.all([
        clientSpaceApi.getDashboard(),
        clientSpaceApi.getMyRepairs(),
        clientSpaceApi.getMyInvoices(),
        clientSpaceApi.getMyAppointments(),
      ]);
      setDashboard(dash.data);
      setRepairs(rep.data);
      setInvoices(inv.data);
      setAppointments(appt.data);
      setLoadError(null);
    } catch (e) {
      console.error(e);
      setLoadError('Impossible de mettre à jour votre espace. Vérifiez la connexion puis réessayez.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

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

  const handleRespondQuote = async (quoteId: number, accepted: boolean) => {
    try {
      await clientSpaceApi.respondToQuote(quoteId, accepted);
      Alert.alert('Succès', accepted ? 'Devis accepté !' : 'Devis refusé.');
      fetchAll();
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Erreur');
    }
  };

  const submitReview = async () => {
    if (rating === 0) { Alert.alert('Requis', 'Choisissez une note'); return; }
    try {
      await clientSpaceApi.submitReview(rating);
      Alert.alert('Merci !', 'Votre avis a été enregistré.');
      setShowReview(false);
      setRating(0);
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Erreur');
    }
  };

  const handleSimulateInvoicePayment = async (invoiceId: number) => {
    setPayingInvoiceId(invoiceId);
    try {
      await clientSpaceApi.simulateInvoicePayment(invoiceId);
      await fetchAll();
      Alert.alert('Paiement simulé', 'La facture est marquée payée. Aucun débit réel n’a été effectué.');
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible de payer cette facture.');
    } finally {
      setPayingInvoiceId(null);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      router.replace('/(auth)/login');
    } catch (error) {
      console.error('Logout error', error);
      Alert.alert('Déconnexion impossible', 'Une erreur est survenue. Réessayez.');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  const TABS: { key: Tab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: 'dashboard', label: 'Accueil', icon: 'home-outline' },
    { key: 'repairs', label: 'Réparations', icon: 'build-outline' },
    { key: 'invoices', label: 'Factures', icon: 'receipt-outline' },
    { key: 'appointments', label: 'RDV', icon: 'calendar-outline' },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>
            Bonjour, {dashboard?.client.firstName} 👋
          </Text>
          <Text style={styles.subtitle}>Espace client AutoFlow</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => setShowReview(true)} style={styles.reviewBtn} accessibilityLabel="Laisser un avis">
            <Ionicons name="star-outline" size={22} color={Colors.textInverse} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleLogout} style={styles.reviewBtn} accessibilityLabel="Se déconnecter">
            <Ionicons name="log-out-outline" size={22} color={Colors.textInverse} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tab bar */}
      <View style={styles.tabBar}>
        {TABS.map(t => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tabItem, tab === t.key && styles.tabItemActive]}
            onPress={() => setTab(t.key)}
          >
            <Ionicons name={t.icon} size={18} color={tab === t.key ? Colors.accent : Colors.textMuted} />
            <Text style={[styles.tabLabel, tab === t.key && styles.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAll(); }} tintColor={Colors.accent} />}
      >
        {loadError && (
          <View style={styles.errorNotice}>
            <Text style={styles.errorText}>{loadError}</Text>
            <Button title="Réessayer" variant="ghost" onPress={fetchAll} />
          </View>
        )}
        {/* ─── Dashboard Tab ─── */}
        {tab === 'dashboard' && dashboard && (
          <View style={styles.content}>
            {/* KPIs */}
            <View style={styles.kpiRow}>
              <KpiCard label="Réparations actives" value={dashboard.kpis.activeRepairs} icon="build-outline" iconColor={Colors.accent} iconBg={Colors.infoLight} style={{ flex: 1 }} />
              <KpiCard label="Rendez-vous" value={dashboard.kpis.pendingAppointments} icon="calendar-outline" iconColor="#8B5CF6" iconBg="#EDE9FE" style={{ flex: 1 }} />
            </View>
            <View style={styles.kpiRow}>
              <KpiCard label="Factures en attente" value={dashboard.kpis.unpaidInvoices} icon="receipt-outline" iconColor={Colors.error} iconBg={Colors.errorLight} style={{ flex: 1 }} />
              <KpiCard label="Notifications" value={dashboard.kpis.unreadNotifs} icon="notifications-outline" iconColor={Colors.warning} iconBg={Colors.warningLight} style={{ flex: 1 }} />
            </View>

            {/* Mes véhicules */}
            <Text style={styles.sectionTitle}>Mes véhicules</Text>
            {dashboard.vehicles.map(v => (
              <TouchableOpacity
                key={v.id}
                style={styles.vehicleCard}
                onPress={() => router.push({ pathname: '/(tabs)/logbook', params: { vehicleId: v.id } } as never)}
              >
                <View style={styles.vehicleIcon}>
                  <Ionicons name="car-sport-outline" size={26} color={Colors.primary} />
                </View>
                <View style={styles.vehicleInfo}>
                  <Text style={styles.vehiclePlate}>{v.licensePlate}</Text>
                  <Text style={styles.vehicleName}>{v.brand} {v.model} — {v.year}</Text>
                  <Text style={styles.vehicleMileage}>{v.mileage.toLocaleString('fr-MA')} km</Text>
                </View>
                <View style={styles.vehicleRight}>
                  <Ionicons name="book-outline" size={18} color={Colors.accent} />
                  <Text style={styles.logbookLabel}>Carnet</Text>
                </View>
              </TouchableOpacity>
            ))}

            {dashboard.vehicles.length === 0 && (
              <Card>
                <Text style={styles.emptyText}>Aucun véhicule enregistré</Text>
              </Card>
            )}
          </View>
        )}

        {/* ─── Repairs Tab ─── */}
        {tab === 'repairs' && (
          <View style={styles.content}>
            {repairs.length === 0 && (
              <Card><Text style={styles.emptyText}>Aucune réparation</Text></Card>
            )}
            {repairs.map(r => (
              <Card key={r.id} style={styles.repairCard}>
                <View style={styles.repairHeader}>
                  <Text style={styles.orderNum}>{r.orderNumber}</Text>
                  <StatusBadge status={r.status} size="sm" />
                </View>
                <Text style={styles.repairVehicle}>{r.vehicle?.brand} {r.vehicle?.model} — {r.vehicle?.licensePlate}</Text>

                {/* Progress bar */}
                <View style={styles.progressWrap}>
                  {['PENDING', 'DIAGNOSED', 'QUOTED', 'IN_PROGRESS', 'QUALITY_CHECK', 'COMPLETED'].map((s, i) => (
                    <View
                      key={s}
                      style={[
                        styles.progressStep,
                        ['PENDING', 'DIAGNOSED', 'QUOTED', 'QUOTE_ACCEPTED', 'IN_PROGRESS', 'QUALITY_CHECK', 'COMPLETED', 'DELIVERED'].indexOf(r.status) >= i
                          ? styles.progressStepDone
                          : null,
                      ]}
                    />
                  ))}
                </View>

                {/* Tasks */}
                {r.tasks && r.tasks.length > 0 && (
                  <View style={styles.tasks}>
                    {r.tasks.slice(0, 3).map((t, i) => (
                      <View key={i} style={styles.taskItem}>
                        <Ionicons
                          name={t.status === 'COMPLETED' ? 'checkmark-circle' : 'ellipse-outline'}
                          size={16}
                          color={t.status === 'COMPLETED' ? Colors.success : Colors.textMuted}
                        />
                        <Text style={[styles.taskText, t.status === 'COMPLETED' && styles.taskDone]}>
                          {t.title}
                        </Text>
                      </View>
                    ))}
                    {r.tasks.length > 3 && (
                      <Text style={styles.moreTasks}>+{r.tasks.length - 3} autres tâches</Text>
                    )}
                  </View>
                )}

                {/* Quote action */}
                {r.quote && r.quote.status === 'SENT' && (
                  <View style={styles.quoteActions}>
                    <Text style={styles.quoteTitle}>Devis en attente — {Number(r.quote.totalAmount).toLocaleString('fr-MA')} DH</Text>
                    <View style={styles.quoteButtons}>
                      <TouchableOpacity
                        style={styles.acceptBtn}
                        onPress={() => handleRespondQuote(r.quote!.id as never as number, true)}
                      >
                        <Ionicons name="checkmark" size={16} color={Colors.success} />
                        <Text style={styles.acceptText}>Accepter</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.rejectBtn}
                        onPress={() => handleRespondQuote(r.quote!.id as never as number, false)}
                      >
                        <Ionicons name="close" size={16} color={Colors.error} />
                        <Text style={styles.rejectText}>Refuser</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Invoice status */}
                {r.invoice && (
                  <View style={styles.invoiceStatus}>
                    <Ionicons name="receipt-outline" size={14} color={Colors.textSecondary} />
                    <Text style={styles.invoiceText}>
                      Facture : {Number(r.invoice.totalAmount).toLocaleString('fr-MA')} DH —{' '}
                      <Text style={{ color: r.invoice.status === 'PAID' ? Colors.success : Colors.warning }}>
                        {r.invoice.status === 'PAID' ? 'Payée' : 'En attente'}
                      </Text>
                    </Text>
                  </View>
                )}

                <Text style={styles.repairDate}>
                  {new Date(r.createdAt).toLocaleDateString('fr-MA')}
                </Text>
              </Card>
            ))}
          </View>
        )}

        {/* ─── Invoices Tab ─── */}
        {tab === 'invoices' && (
          <View style={styles.content}>
            {invoices.some(invoice => ['SENT', 'PARTIALLY_PAID', 'OVERDUE'].includes(invoice.status)
              && Number(invoice.totalAmount) > Number(invoice.paidAmount)) && (
              <Card style={styles.paymentNotice}>
                <Text style={styles.paymentNoticeText}>
                  Mode simulation : le paiement met à jour la facture, sans débit réel.
                </Text>
              </Card>
            )}
            {invoices.length === 0 && (
              <Card><Text style={styles.emptyText}>Aucune facture</Text></Card>
            )}
            {invoices.map(inv => (
              <Card key={inv.id} style={styles.invoiceCard}>
                <View style={styles.invoiceHeader}>
                  <Text style={styles.invoiceNum}>{inv.invoiceNumber}</Text>
                  <StatusBadge status={inv.status} size="sm" />
                </View>
                <Text style={styles.invoiceVehicle}>{inv.repair?.vehicle?.brand} {inv.repair?.vehicle?.model}</Text>
                <View style={styles.invoiceAmounts}>
                  <View style={styles.amountBlock}>
                    <Text style={styles.amountLabel}>Total TTC</Text>
                    <Text style={styles.amountValue}>{Number(inv.totalAmount).toLocaleString('fr-MA')} DH</Text>
                  </View>
                  <View style={styles.amountBlock}>
                    <Text style={styles.amountLabel}>Payé</Text>
                    <Text style={[styles.amountValue, { color: Colors.success }]}>{Number(inv.paidAmount).toLocaleString('fr-MA')} DH</Text>
                  </View>
                  <View style={styles.amountBlock}>
                    <Text style={styles.amountLabel}>Restant</Text>
                    <Text style={[styles.amountValue, { color: (Number(inv.totalAmount) - Number(inv.paidAmount)) > 0 ? Colors.error : Colors.success }]}>
                      {(Number(inv.totalAmount) - Number(inv.paidAmount)).toLocaleString('fr-MA')} DH
                    </Text>
                  </View>
                </View>
                <Text style={styles.invoiceDate}>{new Date(inv.createdAt).toLocaleDateString('fr-MA')}</Text>
                {['SENT', 'PARTIALLY_PAID', 'OVERDUE'].includes(inv.status)
                  && Number(inv.totalAmount) > Number(inv.paidAmount) && (
                  <Button
                    title={`Payer en simulation — ${(Number(inv.totalAmount) - Number(inv.paidAmount)).toLocaleString('fr-MA')} DH`}
                    onPress={() => handleSimulateInvoicePayment(inv.id)}
                    loading={payingInvoiceId === inv.id}
                    disabled={payingInvoiceId !== null}
                    fullWidth
                  />
                )}
              </Card>
            ))}
          </View>
        )}

        {/* ─── Appointments Tab ─── */}
        {tab === 'appointments' && (
          <View style={styles.content}>
            {appointments.length === 0 && (
              <Card><Text style={styles.emptyText}>Aucun rendez-vous</Text></Card>
            )}
            {appointments.map(a => (
              <Card key={a.id} style={styles.apptCard}>
                <View style={styles.apptHeader}>
                  <Text style={styles.apptType}>{a.interventionType}</Text>
                  <StatusBadge status={a.status} size="sm" />
                </View>
                <View style={styles.apptRow}>
                  <Ionicons name="car-outline" size={14} color={Colors.textMuted} />
                  <Text style={styles.apptVehicle}>{a.vehicle?.brand} {a.vehicle?.model} — {a.vehicle?.licensePlate}</Text>
                </View>
                {a.employee && (
                  <View style={styles.apptRow}>
                    <Ionicons name="person-outline" size={14} color={Colors.textMuted} />
                    <Text style={styles.apptVehicle}>{a.employee.firstName} {a.employee.lastName}</Text>
                  </View>
                )}
                <View style={styles.apptRow}>
                  <Ionicons name="calendar-outline" size={14} color={Colors.accent} />
                  <Text style={styles.apptDate}>
                    {new Date(a.appointmentDate).toLocaleString('fr-MA', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* ─── Review Modal ─── */}
        {showReview && (
          <Card style={styles.reviewCard}>
            <Text style={styles.reviewTitle}>Évaluer nos prestations</Text>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map(s => (
                <TouchableOpacity key={s} onPress={() => setRating(s)}>
                  <Ionicons
                    name={s <= rating ? 'star' : 'star-outline'}
                    size={36}
                    color={s <= rating ? Colors.warning : Colors.border}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.reviewActions}>
              <Button title="Annuler" variant="ghost" onPress={() => { setShowReview(false); setRating(0); }} style={{ flex: 1 }} />
              <Button title="Envoyer" onPress={submitReview} style={{ flex: 1 }} />
            </View>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    backgroundColor: Colors.primary, padding: Spacing.lg,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  greeting: { fontSize: 20, fontWeight: '700', color: Colors.textInverse },
  subtitle: { fontSize: 13, color: Colors.accentLight, marginTop: 2 },
  reviewBtn: { padding: Spacing.sm },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  tabBar: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: Spacing.md, gap: 4 },
  tabItemActive: { borderBottomWidth: 2, borderBottomColor: Colors.accent },
  tabLabel: { fontSize: 11, color: Colors.textMuted, fontWeight: '500' },
  tabLabelActive: { color: Colors.accent },
  scroll: { flex: 1 },
  errorNotice: { margin: Spacing.md, padding: Spacing.md, backgroundColor: Colors.errorLight, borderRadius: Radius.md, alignItems: 'center', gap: Spacing.xs },
  errorText: { color: Colors.error, textAlign: 'center', fontSize: 13 },
  content: { padding: Spacing.md, gap: Spacing.md },
  kpiRow: { flexDirection: 'row', gap: Spacing.md },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, marginTop: Spacing.sm },
  vehicleCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: Spacing.md, ...Shadow.sm, gap: Spacing.md,
  },
  vehicleIcon: { width: 52, height: 52, borderRadius: 14, backgroundColor: Colors.infoLight, alignItems: 'center', justifyContent: 'center' },
  vehicleInfo: { flex: 1 },
  vehiclePlate: { fontSize: 16, fontWeight: '700', color: Colors.primary },
  vehicleName: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  vehicleMileage: { fontSize: 12, color: Colors.textMuted },
  vehicleRight: { alignItems: 'center', gap: 4 },
  logbookLabel: { fontSize: 11, color: Colors.accent, fontWeight: '500' },
  emptyText: { color: Colors.textSecondary, textAlign: 'center', paddingVertical: Spacing.md },
  repairCard: { gap: Spacing.sm },
  repairHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  orderNum: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  repairVehicle: { fontSize: 13, color: Colors.textSecondary },
  progressWrap: { flexDirection: 'row', gap: 4, marginVertical: Spacing.sm },
  progressStep: { flex: 1, height: 4, borderRadius: 2, backgroundColor: Colors.border },
  progressStepDone: { backgroundColor: Colors.accent },
  tasks: { gap: 6 },
  taskItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  taskText: { fontSize: 13, color: Colors.textSecondary },
  taskDone: { textDecorationLine: 'line-through', color: Colors.textMuted },
  moreTasks: { fontSize: 12, color: Colors.textMuted },
  quoteActions: { backgroundColor: Colors.warningLight, borderRadius: Radius.sm, padding: Spacing.md, gap: Spacing.sm },
  quoteTitle: { fontSize: 14, fontWeight: '600', color: Colors.warning },
  quoteButtons: { flexDirection: 'row', gap: Spacing.md },
  acceptBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: Colors.successLight, padding: Spacing.sm, borderRadius: Radius.sm },
  acceptText: { color: Colors.success, fontWeight: '600', fontSize: 13 },
  rejectBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: Colors.errorLight, padding: Spacing.sm, borderRadius: Radius.sm },
  rejectText: { color: Colors.error, fontWeight: '600', fontSize: 13 },
  invoiceStatus: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  invoiceText: { fontSize: 12, color: Colors.textSecondary },
  repairDate: { fontSize: 11, color: Colors.textMuted },
  invoiceCard: { gap: Spacing.sm },
  paymentNotice: { backgroundColor: Colors.warningLight },
  paymentNoticeText: { color: Colors.warning, fontSize: 13, textAlign: 'center' },
  invoiceHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  invoiceNum: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  invoiceVehicle: { fontSize: 13, color: Colors.textSecondary },
  invoiceAmounts: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  amountBlock: { alignItems: 'center' },
  amountLabel: { fontSize: 11, color: Colors.textMuted },
  amountValue: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, marginTop: 2 },
  invoiceDate: { fontSize: 11, color: Colors.textMuted },
  apptCard: { gap: Spacing.sm },
  apptHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  apptType: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  apptRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  apptVehicle: { fontSize: 13, color: Colors.textSecondary },
  apptDate: { fontSize: 13, color: Colors.accent, fontWeight: '500' },
  reviewCard: { margin: Spacing.md, gap: Spacing.lg },
  reviewTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, textAlign: 'center' },
  stars: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.sm },
  reviewActions: { flexDirection: 'row', gap: Spacing.md },
});
