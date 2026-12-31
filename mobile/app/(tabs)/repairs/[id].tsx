import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { repairsApi } from '../../../services/api';
import { useApiRecord } from '../../../hooks/useApiRecord';
import { RecordDetailScreen, RecordDetailSection } from '../../../components/ui/RecordDetailScreen';
import { Button } from '../../../components/ui/Button';
import { useRole } from '../../../stores/authStore';
import { Colors } from '../../../constants/Colors';
import { Spacing } from '../../../constants/Layout';

export default function RepairDetailsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { record, loading, error, reload } = useApiRecord(id, repairsApi.getById);
  const role = useRole();
  const [completing, setCompleting] = useState(false);
  const vehicle = record?.vehicle;
  const canComplete = ['ADMIN', 'MECHANIC'].includes(role || '')
    && !!record && !['COMPLETED', 'DELIVERED'].includes(record.status);

  const handleComplete = async () => {
    if (!id) return;
    setCompleting(true);
    try {
      await repairsApi.updateStatus(Number(id), 'COMPLETED');
      reload();
      Alert.alert('Réparation validée', 'La facture est maintenant disponible dans l’espace admin et l’espace client.');
    } catch (cause: unknown) {
      Alert.alert('Erreur', cause instanceof Error ? cause.message : 'Impossible de valider la réparation.');
    } finally {
      setCompleting(false);
    }
  };

  const sections: RecordDetailSection[] = record ? [
    {
      title: 'Ordre de réparation',
      fields: [
        { label: 'Ordre', value: record.orderNumber },
        { label: 'Statut', value: record.status },
        { label: 'Priorité', value: record.priority },
        { label: 'Véhicule', value: vehicle ? `${vehicle.brand} ${vehicle.model} — ${vehicle.licensePlate}` : '' },
        { label: 'Client', value: `${vehicle?.client?.firstName || ''} ${vehicle?.client?.lastName || ''}`.trim() },
        { label: 'Description', value: record.description || '' },
        { label: 'Créé le', value: new Date(record.createdAt).toLocaleDateString('fr-MA') },
      ],
    },
    {
      title: 'Mécanicien(s) affecté(s)',
      fields: (record.assignments || []).map(assignment => ({
        label: `${assignment.employee?.firstName || ''} ${assignment.employee?.lastName || ''}`.trim() || `Mécanicien ${assignment.employeeId}`,
        value: assignment.employee?.specialty || 'Affecté',
      })),
      emptyMessage: 'Aucun mécanicien affecté.',
    },
    {
      title: 'Coûts',
      fields: [
        { label: 'Pièces', value: `${Number(record.partsCostTotal).toLocaleString('fr-MA')} DH` },
        { label: 'Main-d’œuvre', value: `${Number(record.laborCostTotal).toLocaleString('fr-MA')} DH` },
      ],
    },
    {
      title: 'Tâches',
      fields: record.tasks.map(task => ({ label: task.title, value: task.status })),
      emptyMessage: 'Aucune tâche enregistrée.',
    },
    {
      title: 'Pièces utilisées',
      fields: record.usedParts.map(usedPart => ({
        label: usedPart.part?.name || `Pièce ${usedPart.partId}`,
        value: `${usedPart.quantity} × ${Number(usedPart.unitPrice).toLocaleString('fr-MA')} DH`,
      })),
      emptyMessage: 'Aucune pièce utilisée.',
    },
    ...(record.invoice ? [{
      title: 'Facture',
      fields: [
        { label: 'Numéro', value: record.invoice.invoiceNumber },
        { label: 'Statut', value: record.invoice.status },
        { label: 'Total TTC', value: `${Number(record.invoice.totalAmount).toLocaleString('fr-MA')} DH` },
        { label: 'Payé', value: `${Number(record.invoice.paidAmount).toLocaleString('fr-MA')} DH` },
      ],
    }] : []),
  ] : [];

  return (
    <View style={styles.page}>
      <RecordDetailScreen
        title={record?.orderNumber || 'Fiche réparation'}
        subtitle={record?.status}
        loading={loading}
        error={error}
        sections={sections}
      />
      {canComplete && (
        <View style={styles.footer}>
          <Text style={styles.footerHint}>La facture finale sera créée et rendue payable après validation.</Text>
          <Button title="Terminer et valider" onPress={handleComplete} loading={completing} fullWidth size="lg" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.background },
  footer: { padding: Spacing.md, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border },
  footerHint: { fontSize: 12, color: Colors.textSecondary, marginBottom: Spacing.sm, textAlign: 'center' },
});
