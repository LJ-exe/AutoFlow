import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/Colors';
import { useAuthStore } from '../../stores/authStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { View, Text, StyleSheet } from 'react-native';

function NotifBadge() {
  const count = useNotificationStore(s => s.unreadCount);
  if (!count) return null;
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
    </View>
  );
}

export default function TabsLayout() {
  const role = useAuthStore(s => s.user?.role);

  const isAdmin = role === 'ADMIN';
  const isReceptionist = role === 'RECEPTIONIST';
  const isMechanic = role === 'MECHANIC';
  const isStock = role === 'STOCK_MANAGER';
  const isClient = role === 'CLIENT';

  const showDashboard = isAdmin || isReceptionist || isMechanic || isStock;
  const showClients = isAdmin || isReceptionist;
  const showVehicles = isAdmin || isReceptionist || isMechanic;
  const showRepairs = isAdmin || isReceptionist || isMechanic;
  const showStock = isAdmin || isStock;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      }}
    >
      <Tabs.Screen
        name="dashboard/index"
        options={{
          title: 'Accueil',
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={typeof color === 'string' ? color : Colors.accent} />,
          href: showDashboard ? undefined : null,
        }}
      />

      <Tabs.Screen
        name="clients"
        options={{
          title: 'Clients',
          tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" size={size} color={typeof color === 'string' ? color : Colors.accent} />,
          href: showClients ? undefined : null,
        }}
      />

      <Tabs.Screen
        name="vehicles"
        options={{
          title: 'Véhicules',
          tabBarIcon: ({ color, size }) => <Ionicons name="car-outline" size={size} color={typeof color === 'string' ? color : Colors.accent} />,
          href: showVehicles ? undefined : null,
        }}
      />

      <Tabs.Screen
        name="repairs"
        options={{
          title: 'Réparations',
          tabBarIcon: ({ color, size }) => <Ionicons name="build-outline" size={size} color={typeof color === 'string' ? color : Colors.accent} />,
          href: showRepairs ? undefined : null,
        }}
      />

      <Tabs.Screen
        name="stock"
        options={{
          title: 'Stock',
          tabBarIcon: ({ color, size }) => <Ionicons name="cube-outline" size={size} color={typeof color === 'string' ? color : Colors.accent} />,
          href: showStock ? undefined : null,
        }}
      />

      <Tabs.Screen
        name="notifications/index"
        options={{
          title: 'Alertes',
          tabBarIcon: ({ color, size }) => (
            <View>
              <Ionicons name="notifications-outline" size={size} color={typeof color === 'string' ? color : Colors.accent} />
              <NotifBadge />
            </View>
          ),
        }}
      />

      {/* Hidden routes — still accessible via navigation */}
      <Tabs.Screen name="appointments/index" options={{ href: null }} />
      <Tabs.Screen name="diagnostics/index" options={{ href: null }} />
      <Tabs.Screen name="suppliers/index" options={{ href: null }} />
      <Tabs.Screen name="quotes" options={{ href: null }} />
      <Tabs.Screen name="invoices" options={{ href: null }} />
      <Tabs.Screen name="employees/index" options={{ href: null }} />

      {/* V2 hidden routes */}
      <Tabs.Screen name="client-space/index" options={{ href: isClient ? undefined : null, title: 'Mon espace',
        tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" size={size} color={typeof color === 'string' ? color : Colors.accent} /> }} />
      <Tabs.Screen name="finances/index" options={{ href: null }} />
      <Tabs.Screen name="logbook/index" options={{ href: null }} />
      <Tabs.Screen name="scanner/index" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute', top: -4, right: -8,
    backgroundColor: Colors.error, borderRadius: 10,
    minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
});
