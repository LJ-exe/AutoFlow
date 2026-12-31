import React, { useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNotificationStore } from '../../../stores/notificationStore';
import { Notification } from '../../../services/api';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius } from '../../../constants/Layout';

const NOTIF_ICONS: Record<string, { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  APPOINTMENT_CONFIRMATION: { icon: 'calendar-check-outline' as never, color: Colors.success },
  APPOINTMENT_REMINDER: { icon: 'alarm-outline', color: Colors.warning },
  QUOTE_AVAILABLE: { icon: 'document-text-outline', color: Colors.info },
  QUOTE_ACCEPTED: { icon: 'checkmark-circle-outline', color: Colors.success },
  QUOTE_REJECTED: { icon: 'close-circle-outline', color: Colors.error },
  REPAIR_STATUS_UPDATE: { icon: 'build-outline', color: Colors.accent },
  VEHICLE_READY: { icon: 'car-outline', color: Colors.success },
  LOW_STOCK: { icon: 'warning-outline', color: Colors.warning },
  OUT_OF_STOCK: { icon: 'alert-circle-outline', color: Colors.error },
  UNPAID_INVOICE: { icon: 'receipt-outline', color: Colors.error },
  MAINTENANCE_REMINDER: { icon: 'construct-outline', color: Colors.warning },
  TASK_ASSIGNED: { icon: 'hammer-outline', color: Colors.primary },
  GENERAL: { icon: 'notifications-outline', color: Colors.textSecondary },
};

export default function NotificationsScreen() {
  const { notifications, unreadCount, load, markRead, markAllRead } = useNotificationStore();

  useEffect(() => { load(); }, []);

  const renderItem = ({ item }: { item: Notification }) => {
    const icon = NOTIF_ICONS[item.type] || NOTIF_ICONS.GENERAL;
    return (
      <TouchableOpacity
        style={[styles.item, !item.isRead && styles.unread]}
        onPress={() => !item.isRead && markRead(item.id)}
      >
        <View style={[styles.iconWrap, { backgroundColor: icon.color + '20' }]}>
          <Ionicons name={icon.icon} size={22} color={icon.color} />
        </View>
        <View style={styles.content}>
          <Text style={[styles.title, !item.isRead && styles.titleUnread]}>{item.title}</Text>
          <Text style={styles.message}>{item.message}</Text>
          <Text style={styles.time}>{new Date(item.createdAt).toLocaleString('fr-MA')}</Text>
        </View>
        {!item.isRead && <View style={styles.dot} />}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={markAllRead} style={styles.markAllBtn}>
            <Text style={styles.markAllText}>Tout lire</Text>
          </TouchableOpacity>
        )}
      </View>
      {unreadCount > 0 && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{unreadCount} notification(s) non lue(s)</Text>
        </View>
      )}
      <FlatList
        data={notifications}
        keyExtractor={i => String(i.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState icon="notifications-outline" title="Aucune notification" description="Vous êtes à jour !" />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.textInverse },
  markAllBtn: { backgroundColor: Colors.accent, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full },
  markAllText: { color: Colors.textInverse, fontSize: 13, fontWeight: '600' },
  banner: { backgroundColor: Colors.infoLight, padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  bannerText: { fontSize: 13, color: Colors.info, fontWeight: '500', textAlign: 'center' },
  list: { flexGrow: 1 },
  item: { flexDirection: 'row', alignItems: 'flex-start', padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.borderLight, gap: Spacing.md },
  unread: { backgroundColor: Colors.infoLight },
  iconWrap: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  content: { flex: 1 },
  title: { fontSize: 14, fontWeight: '500', color: Colors.textSecondary },
  titleUnread: { fontWeight: '700', color: Colors.textPrimary },
  message: { fontSize: 13, color: Colors.textSecondary, marginTop: 2, lineHeight: 20 },
  time: { fontSize: 11, color: Colors.textMuted, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.accent, marginTop: 6 },
});
