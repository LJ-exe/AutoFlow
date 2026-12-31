import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { quotesApi } from '../../../services/api';
import { useApiRecord } from '../../../hooks/useApiRecord';
import { RecordDetailScreen, RecordDetailSection } from '../../../components/ui/RecordDetailScreen';

export default function QuoteDetailsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { record, loading, error } = useApiRecord(id, quotesApi.getById);

  const sections: RecordDetailSection[] = record ? [
    {
      title: 'Devis',
      fields: [
        { label: 'Numéro', value: record.quoteNumber },
        { label: 'Statut', value: record.status },
        { label: 'Véhicule', value: `${record.repair.vehicle.brand} ${record.repair.vehicle.model} — ${record.repair.vehicle.licensePlate}` },
        { label: 'Client', value: `${record.repair.vehicle.client?.firstName || ''} ${record.repair.vehicle.client?.lastName || ''}`.trim() },
        { label: 'Créé le', value: new Date(record.createdAt).toLocaleDateString('fr-MA') },
        { label: 'Valide jusqu’au', value: record.validUntil ? new Date(record.validUntil).toLocaleDateString('fr-MA') : '' },
      ],
    },
    {
      title: 'Montants',
      fields: [
        { label: 'Sous-total', value: `${Number(record.subtotal).toLocaleString('fr-MA')} DH` },
        { label: 'Remise', value: `${Number(record.discount).toLocaleString('fr-MA')} DH` },
        { label: 'Taxes', value: `${Number(record.taxAmount).toLocaleString('fr-MA')} DH` },
        { label: 'Total TTC', value: `${Number(record.totalAmount).toLocaleString('fr-MA')} DH` },
      ],
    },
    {
      title: 'Lignes du devis',
      fields: record.lines.map(line => ({
        label: line.description,
        value: `${line.quantity} × ${Number(line.unitPrice).toLocaleString('fr-MA')} DH`,
      })),
      emptyMessage: 'Aucune ligne dans ce devis.',
    },
  ] : [];

  return (
    <RecordDetailScreen
      title={record?.quoteNumber || 'Fiche devis'}
      subtitle={record?.status}
      loading={loading}
      error={error}
      sections={sections}
    />
  );
}
