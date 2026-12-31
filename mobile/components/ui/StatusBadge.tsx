import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../constants/Colors';
import { Radius } from '../../constants/Layout';

const STATUS_MAP: Record<string, { label: string; color: string; bg: string }> = {
  // Appointments
  PENDING:          { label: 'En attente',       color: Colors.warning,   bg: Colors.warningLight },
  CONFIRMED:        { label: 'Confirmé',          color: Colors.info,      bg: Colors.infoLight },
  IN_PROGRESS:      { label: 'En cours',          color: '#8B5CF6',        bg: '#EDE9FE' },
  COMPLETED:        { label: 'Terminé',           color: Colors.success,   bg: Colors.successLight },
  CANCELLED:        { label: 'Annulé',            color: Colors.error,     bg: Colors.errorLight },
  // Repairs
  DIAGNOSED:        { label: 'Diagnostiqué',      color: Colors.info,      bg: Colors.infoLight },
  QUOTED:           { label: 'Devis créé',        color: Colors.warning,   bg: Colors.warningLight },
  QUOTE_ACCEPTED:   { label: 'Devis accepté',     color: Colors.success,   bg: Colors.successLight },
  QUOTE_REJECTED:   { label: 'Devis refusé',      color: Colors.error,     bg: Colors.errorLight },
  QUALITY_CHECK:    { label: 'Contrôle qualité',  color: '#8B5CF6',        bg: '#EDE9FE' },
  DELIVERED:        { label: 'Livré',             color: Colors.success,   bg: Colors.successLight },
  // Quotes / Invoices
  DRAFT:            { label: 'Brouillon',         color: Colors.textMuted, bg: Colors.surfaceAlt },
  SENT:             { label: 'Envoyé',            color: Colors.info,      bg: Colors.infoLight },
  ACCEPTED:         { label: 'Accepté',           color: Colors.success,   bg: Colors.successLight },
  REJECTED:         { label: 'Refusé',            color: Colors.error,     bg: Colors.errorLight },
  EXPIRED:          { label: 'Expiré',            color: Colors.error,     bg: Colors.errorLight },
  CONVERTED:        { label: 'Converti',          color: Colors.success,   bg: Colors.successLight },
  PARTIALLY_PAID:   { label: 'Partiel',           color: Colors.warning,   bg: Colors.warningLight },
  PAID:             { label: 'Payé',              color: Colors.success,   bg: Colors.successLight },
  OVERDUE:          { label: 'En retard',         color: Colors.error,     bg: Colors.errorLight },
  // Stock
  LOW_STOCK:        { label: 'Stock faible',      color: Colors.warning,   bg: Colors.warningLight },
  OUT_OF_STOCK:     { label: 'Rupture',           color: Colors.error,     bg: Colors.errorLight },
  // Priority
  LOW:              { label: 'Faible',            color: Colors.textMuted, bg: Colors.surfaceAlt },
  NORMAL:           { label: 'Normal',            color: Colors.info,      bg: Colors.infoLight },
  HIGH:             { label: 'Haute',             color: Colors.warning,   bg: Colors.warningLight },
  URGENT:           { label: 'Urgent',            color: Colors.error,     bg: Colors.errorLight },
};

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const config = STATUS_MAP[status] ?? { label: status, color: Colors.textSecondary, bg: Colors.surfaceAlt };
  return (
    <View style={[styles.badge, { backgroundColor: config.bg }, size === 'sm' && styles.badgeSm]}>
      <Text style={[styles.text, { color: config.color }, size === 'sm' && styles.textSm]}>
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full },
  badgeSm: { paddingHorizontal: 7, paddingVertical: 2 },
  text: { fontSize: 12, fontWeight: '600' },
  textSm: { fontSize: 11 },
});
