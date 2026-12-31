import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { invoicesApi, InvoiceDetail } from '../../../services/api';
import { useApiRecord } from '../../../hooks/useApiRecord';
import { RecordDetailScreen, RecordDetailSection } from '../../../components/ui/RecordDetailScreen';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { useRole } from '../../../stores/authStore';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius } from '../../../constants/Layout';

export default function InvoiceDetailsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { record, loading, error, reload } = useApiRecord<InvoiceDetail>(id, invoicesApi.getById);
  const role = useRole();
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState('CASH');
  const [saving, setSaving] = useState(false);
  const remaining = record ? Number(record.totalAmount) - Number(record.paidAmount) : 0;
  const canRecordPayment = ['ADMIN', 'RECEPTIONIST'].includes(role || '') && remaining > 0;

  const handleRecordPayment = async () => {
    const paymentAmount = Number(amount);
    if (!id || !Number.isFinite(paymentAmount) || paymentAmount <= 0 || paymentAmount > remaining) {
      Alert.alert('Montant invalide', 'Saisissez un montant supérieur à 0 et inférieur ou égal au solde.');
      return;
    }

    setSaving(true);
    try {
      await invoicesApi.recordPayment(Number(id), { amount: paymentAmount, mode });
      setAmount('');
      reload();
      Alert.alert('Paiement enregistré', 'Le solde de la facture a été mis à jour.');
    } catch (cause: unknown) {
      Alert.alert('Erreur', cause instanceof Error ? cause.message : 'Impossible d’enregistrer le paiement.');
    } finally {
      setSaving(false);
    }
  };

  const sections: RecordDetailSection[] = record ? [
    {
      title: 'Facture',
      fields: [
        { label: 'Numéro', value: record.invoiceNumber },
        { label: 'Statut', value: record.status },
        { label: 'Créée le', value: new Date(record.createdAt).toLocaleDateString('fr-MA') },
        { label: 'Client', value: `${record.client.firstName} ${record.client.lastName}` },
        { label: 'Téléphone', value: record.client.phone },
        { label: 'Réparation', value: record.repair.orderNumber },
        { label: 'Véhicule', value: `${record.repair.vehicle.brand} ${record.repair.vehicle.model} — ${record.repair.vehicle.licensePlate}` },
      ],
    },
    {
      title: 'Montants',
      fields: [
        { label: 'Sous-total', value: `${Number(record.subtotal).toLocaleString('fr-MA')} DH` },
        { label: 'Remise', value: `${Number(record.discount).toLocaleString('fr-MA')} DH` },
        { label: 'Taxes', value: `${Number(record.taxAmount).toLocaleString('fr-MA')} DH` },
        { label: 'Total TTC', value: `${Number(record.totalAmount).toLocaleString('fr-MA')} DH` },
        { label: 'Payé', value: `${Number(record.paidAmount).toLocaleString('fr-MA')} DH` },
      ],
    },
    {
      title: 'Paiements',
      fields: record.payments.map(payment => ({
        label: `${payment.notes?.startsWith('SIMULATION') ? 'Carte (simulation)' : payment.mode} — ${new Date(payment.paidAt).toLocaleDateString('fr-MA')}`,
        value: `${Number(payment.amount).toLocaleString('fr-MA')} DH`,
      })),
      emptyMessage: 'Aucun paiement enregistré.',
    },
  ] : [];

  return (
    <View style={styles.page}>
      <RecordDetailScreen
        title={record?.invoiceNumber || 'Fiche facture'}
        subtitle={record?.status}
        loading={loading}
        error={error}
        sections={sections}
      />
      {canRecordPayment && (
        <View style={styles.paymentForm}>
          <Text style={styles.formTitle}>Enregistrer un paiement reçu</Text>
          <Text style={styles.remaining}>Reste à payer : {remaining.toLocaleString('fr-MA')} DH</Text>
          <Input label="Montant reçu (DH)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
          <View style={styles.modes}>
            {[
              { value: 'CASH', label: 'Espèces' },
              { value: 'CARD', label: 'Carte' },
              { value: 'BANK_TRANSFER', label: 'Virement' },
            ].map(option => (
              <TouchableOpacity
                key={option.value}
                style={[styles.mode, mode === option.value && styles.modeActive]}
                onPress={() => setMode(option.value)}
              >
                <Text style={[styles.modeText, mode === option.value && styles.modeTextActive]}>{option.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Button title="Confirmer le paiement reçu" onPress={handleRecordPayment} loading={saving} fullWidth />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.background },
  paymentForm: { padding: Spacing.md, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border },
  formTitle: { fontSize: 15, fontWeight: '700', color: Colors.primary, marginBottom: Spacing.xs },
  remaining: { fontSize: 13, color: Colors.textSecondary, marginBottom: Spacing.sm },
  modes: { flexDirection: 'row', gap: Spacing.xs, marginBottom: Spacing.sm },
  mode: { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md },
  modeActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  modeText: { fontSize: 12, color: Colors.textSecondary },
  modeTextActive: { color: Colors.textInverse, fontWeight: '600' },
});
