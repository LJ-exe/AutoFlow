import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/Colors';
import { Radius, Shadow, Spacing } from '../../constants/Layout';

interface KpiCardProps {
  label: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  iconBg?: string;
  trend?: { value: number; label?: string };
  style?: ViewStyle;
}

export function KpiCard({ label, value, icon, iconColor = Colors.accent, iconBg = Colors.infoLight, trend, style }: KpiCardProps) {
  return (
    <View style={[styles.card, Shadow.md, style]}>
      <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
      {trend && (
        <View style={styles.trend}>
          <Ionicons
            name={trend.value >= 0 ? 'trending-up' : 'trending-down'}
            size={14}
            color={trend.value >= 0 ? Colors.success : Colors.error}
          />
          <Text style={[styles.trendText, { color: trend.value >= 0 ? Colors.success : Colors.error }]}>
            {trend.value >= 0 ? '+' : ''}{trend.value}%{trend.label ? ` ${trend.label}` : ''}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    flex: 1,
    minWidth: 140,
  },
  iconWrap: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.sm },
  value: { fontSize: 24, fontWeight: '700', color: Colors.textPrimary, marginBottom: 2 },
  label: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
  trend: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 6 },
  trendText: { fontSize: 12, fontWeight: '600' },
});
