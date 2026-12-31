import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl, Alert,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../../stores/authStore';
import { useNotificationStore } from '../../../stores/notificationStore';
import { dashboardApi, AdminStats, MechanicStats } from '../../../services/api';
import { KpiCard } from '../../../components/ui/KpiCard';
import { Card } from '../../../components/ui/Card';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Colors } from '../../../constants/Colors';
import { Spacing } from '../../../constants/Layout';

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const logout = useAuthStore(state => state.logout);
  const { load: loadNotifs, unreadCount } = useNotificationStore();
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  const [mechStats, setMechStats] = useState<MechanicStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);

  const isAdmin = user?.role === 'ADMIN';
  const isMechanic = user?.role === 'MECHANIC';
  const firstName = user?.profile?.firstName ?? 'Utilisateur';

  const fetchStats = useCallback(async () => {
    try {
      if (isAdmin) {
        const { data } = await dashboardApi.getAdminStats();
        setAdminStats(data);
      } else if (isMechanic) {
        const { data } = await dashboardApi.getMechanicStats();
        setMechStats(data);
      }
      await loadNotifs();
      setStatsError(null);
    } catch (e) {
      console.error('Dashboard fetch error', e);
      setStatsError('Impossible de mettre à jour le tableau de bord. Vérifiez la connexion puis réessayez.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAdmin, isMechanic, loadNotifs]);

  useFocusEffect(useCallback(() => {
    let active = true;
    const refresh = () => {
      if (active) void fetchStats();
    };

    refresh();
    const interval = setInterval(refresh, 30_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [fetchStats]));

  const onRefresh = () => { setRefreshing(true); fetchStats(); };
  const handleLogout = async () => {
    try {
      await logout();
      router.replace('/(auth)/login');
    } catch (error) {
      console.error('Logout error', error);
      Alert.alert('Déconnexion impossible', 'Une erreur est survenue. Réessayez.');
    }
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Bonjour';
    if (h < 18) return 'Bon après-midi';
    return 'Bonsoir';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{greeting()}, {firstName} 👋</Text>
            <Text style={styles.date}>{new Date().toLocaleDateString('fr-MA', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={() => router.push('/notifications')} style={styles.notifBtn} accessibilityLabel="Notifications">
              <Ionicons name="notifications-outline" size={24} color={Colors.textInverse} />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={handleLogout} style={styles.notifBtn} accessibilityLabel="Se déconnecter">
              <Ionicons name="log-out-outline" size={24} color={Colors.textInverse} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.content}>
          {statsError && <Text style={styles.errorText}>{statsError}</Text>}
          {/* Admin Dashboard */}
          {isAdmin && adminStats && (
            <>
              <Text style={styles.sectionTitle}>Vue d'ensemble du mois</Text>
              <View style={styles.kpiRow}>
                <KpiCard
                  label="Chiffre d'affaires"
                  value={`${adminStats.kpis.monthlyRevenue.toLocaleString('fr-MA')} DH`}
                  icon="cash-outline"
                  iconColor={Colors.success}
                  iconBg={Colors.successLight}
                  trend={{ value: adminStats.kpis.revenueGrowth }}
                  style={{ flex: 1 }}
                />
                <KpiCard
                  label="Réparations actives"
                  value={adminStats.kpis.activeRepairs}
                  icon="build-outline"
                  iconColor={Colors.accent}
                  iconBg={Colors.infoLight}
                  style={{ flex: 1 }}
                />
              </View>
              <View style={styles.kpiRow}>
                <KpiCard
                  label="RDV aujourd'hui"
                  value={adminStats.kpis.todayAppointments}
                  icon="calendar-outline"
                  iconColor="#8B5CF6"
                  iconBg="#EDE9FE"
                  style={{ flex: 1 }}
                />
                <KpiCard
                  label="Alertes stock"
                  value={adminStats.kpis.lowStockAlerts}
                  icon="warning-outline"
                  iconColor={Colors.warning}
                  iconBg={Colors.warningLight}
                  style={{ flex: 1 }}
                />
              </View>
              <View style={styles.kpiRow}>
                <KpiCard
                  label="Clients"
                  value={adminStats.kpis.totalClients}
                  icon="people-outline"
                  iconColor={Colors.primary}
                  iconBg={Colors.infoLight}
                  style={{ flex: 1 }}
                />
                <KpiCard
                  label={`À payer (${adminStats.kpis.unpaidInvoices} factures)`}
                  value={`${adminStats.kpis.unpaidInvoiceBalance.toLocaleString('fr-MA')} DH`}
                  icon="receipt-outline"
                  iconColor={Colors.error}
                  iconBg={Colors.errorLight}
                  style={{ flex: 1 }}
                />
              </View>

              {/* Quick actions */}
              <Text style={styles.sectionTitle}>Actions rapides</Text>
              <View style={styles.quickActions}>
                {[
                  { label: 'Nouveau RDV', icon: 'calendar-outline' as const, route: '/appointments?create=1' },
                  { label: 'Nouveau client', icon: 'person-add-outline' as const, route: '/clients?create=1' },
                  { label: 'Réparations', icon: 'build-outline' as const, route: '/repairs' },
                  { label: 'Stock', icon: 'cube-outline' as const, route: '/stock' },
                  { label: 'Devis', icon: 'document-text-outline' as const, route: '/quotes' },
                  { label: 'Factures', icon: 'receipt-outline' as const, route: '/invoices' },
                  { label: 'Scanner', icon: 'scan-outline' as const, route: '/scanner' },
                  { label: 'Finances', icon: 'stats-chart-outline' as const, route: '/finances' },
                  { label: 'Équipe', icon: 'people-circle-outline' as const, route: '/employees' },
                ].map(action => (
                  <TouchableOpacity
                    key={action.label}
                    style={styles.quickAction}
                    onPress={() => router.push(action.route as never)}
                  >
                    <View style={styles.qaIconWrap}>
                      <Ionicons name={action.icon} size={22} color={Colors.primary} />
                    </View>
                    <Text style={styles.qaLabel}>{action.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Revenue chart placeholder */}
              {adminStats.charts.revenueByMonth.length > 0 && (
                <Card style={styles.chartCard}>
                  <Text style={styles.chartTitle}>Évolution du CA (6 derniers mois)</Text>
                  <View style={styles.chartBars}>
                    {adminStats.charts.revenueByMonth.map((item, i) => {
                      const max = Math.max(...adminStats.charts.revenueByMonth.map(x => Number(x.revenue)));
                      const height = max > 0 ? (Number(item.revenue) / max) * 80 : 10;
                      return (
                        <View key={i} style={styles.barItem}>
                          <Text style={styles.barValue}>{Math.round(Number(item.revenue) / 1000)}k</Text>
                          <View style={[styles.bar, { height }]} />
                          <Text style={styles.barLabel}>{item.month.slice(5)}</Text>
                        </View>
                      );
                    })}
                  </View>
                </Card>
              )}
            </>
          )}

          {/* Mechanic Dashboard */}
          {isMechanic && mechStats && (
            <>
              <Text style={styles.sectionTitle}>Mon activité</Text>
              <View style={styles.kpiRow}>
                <KpiCard
                  label="Réparations actives"
                  value={mechStats.myRepairs.length}
                  icon="build-outline"
                  iconColor={Colors.accent}
                  iconBg={Colors.infoLight}
                  style={{ flex: 1 }}
                />
                <KpiCard
                  label="Heures travaillées"
                  value={`${mechStats.totalHoursWorked}h`}
                  icon="time-outline"
                  iconColor={Colors.success}
                  iconBg={Colors.successLight}
                  style={{ flex: 1 }}
                />
              </View>
              <Text style={styles.sectionTitle}>Tâches détaillées</Text>
              {mechStats.myTasks.map(task => (
                <TouchableOpacity
                  key={task.id}
                  style={styles.repairItem}
                  onPress={() => router.push('/repairs' as never)}
                >
                  <View style={styles.repairLeft}>
                    <Ionicons name="checkbox-outline" size={20} color={Colors.accent} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.repairOrder}>{task.title}</Text>
                      <Text style={styles.repairCar}>
                        {task.repair.orderNumber} — {task.repair.vehicle?.brand} {task.repair.vehicle?.model} {task.repair.vehicle?.licensePlate}
                      </Text>
                    </View>
                  </View>
                  <StatusBadge status={task.status} size="sm" />
                </TouchableOpacity>
              ))}
              {mechStats.myTasks.length === 0 && (
                <Card>
                  <Text style={{ color: Colors.textSecondary, textAlign: 'center' }}>Aucune tâche détaillée pour le moment</Text>
                </Card>
              )}
              <Text style={styles.sectionTitle}>Réparations assignées</Text>
              {mechStats.myRepairs.map(r => (
                <TouchableOpacity
                  key={r.id}
                  style={styles.repairItem}
                  onPress={() => router.push('/repairs' as never)}
                >
                  <View style={styles.repairLeft}>
                    <Ionicons name="build-outline" size={20} color={Colors.accent} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.repairOrder}>{r.orderNumber}</Text>
                      <Text style={styles.repairCar}>{r.vehicle?.brand} {r.vehicle?.model} — {r.vehicle?.licensePlate}</Text>
                      {r.description && <Text style={styles.repairCar}>{r.description}</Text>}
                    </View>
                  </View>
                  <StatusBadge status={r.status} size="sm" />
                </TouchableOpacity>
              ))}
              {mechStats.myRepairs.length === 0 && (
                <Card>
                  <Text style={{ color: Colors.textSecondary, textAlign: 'center' }}>Aucune réparation assignée</Text>
                </Card>
              )}
            </>
          )}

          {/* Receptionist / Stock */}
          {(user?.role === 'RECEPTIONIST' || user?.role === 'STOCK_MANAGER') && (
            <>
              <Text style={styles.sectionTitle}>Navigation rapide</Text>
              <View style={styles.quickActions}>
                {[
                  { label: 'Rendez-vous', icon: 'calendar-outline' as const, route: '/appointments' },
                  { label: 'Clients', icon: 'people-outline' as const, route: '/clients' },
                  { label: 'Véhicules', icon: 'car-outline' as const, route: '/vehicles' },
                  { label: 'Stock', icon: 'cube-outline' as const, route: '/stock' },
                  { label: 'Fournisseurs', icon: 'business-outline' as const, route: '/suppliers' },
                  { label: 'Devis', icon: 'document-text-outline' as const, route: '/quotes' },
                ].map(action => (
                  <TouchableOpacity key={action.label} style={styles.quickAction} onPress={() => router.push(action.route as never)}>
                    <View style={styles.qaIconWrap}>
                      <Ionicons name={action.icon} size={22} color={Colors.primary} />
                    </View>
                    <Text style={styles.qaLabel}>{action.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.primary },
  scroll: { flex: 1, backgroundColor: Colors.background },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.primary,
    padding: Spacing.xl,
    paddingTop: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  greeting: { fontSize: 20, fontWeight: '700', color: Colors.textInverse },
  date: { fontSize: 13, color: Colors.accentLight, marginTop: 2, textTransform: 'capitalize' },
  notifBtn: { position: 'relative', padding: Spacing.sm },
  badge: {
    position: 'absolute', top: 0, right: 0,
    backgroundColor: Colors.error, borderRadius: 10,
    minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3,
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  content: { padding: Spacing.lg, gap: Spacing.md },
  errorText: { color: Colors.error, textAlign: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginTop: Spacing.md, marginBottom: Spacing.sm },
  kpiRow: { flexDirection: 'row', gap: Spacing.md },
  quickActions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  quickAction: { alignItems: 'center', width: '30%', gap: Spacing.xs },
  qaIconWrap: {
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 4, elevation: 2,
  },
  qaLabel: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500', textAlign: 'center' },
  chartCard: { marginTop: Spacing.sm },
  chartTitle: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, marginBottom: Spacing.lg },
  chartBars: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.md, height: 100 },
  barItem: { flex: 1, alignItems: 'center', gap: 4 },
  bar: { width: '100%', backgroundColor: Colors.accent, borderRadius: 4, minHeight: 4 },
  barValue: { fontSize: 10, color: Colors.textSecondary, fontWeight: '500' },
  barLabel: { fontSize: 10, color: Colors.textMuted },
  repairItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, borderRadius: 10, padding: Spacing.md,
    marginBottom: Spacing.sm,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
  },
  repairLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, flex: 1 },
  repairOrder: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  repairCar: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
});
