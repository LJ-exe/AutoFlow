import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { clientsApi } from '../../../services/api';
import { useApiRecord } from '../../../hooks/useApiRecord';
import { RecordDetailScreen, RecordDetailSection } from '../../../components/ui/RecordDetailScreen';

export default function ClientDetailsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { record, loading, error } = useApiRecord(id, clientsApi.getById);

  const sections: RecordDetailSection[] = record ? [
    {
      title: 'Coordonnées',
      fields: [
        { label: 'Nom', value: `${record.firstName} ${record.lastName}` },
        { label: 'Email', value: record.user?.email || '' },
        { label: 'Téléphone', value: record.phone },
        { label: 'Adresse', value: record.address || '' },
        { label: 'Statut', value: record.isActive ? 'Actif' : 'Archivé' },
      ],
    },
    {
      title: 'Totaux',
      fields: [
        { label: 'Facturé', value: `${Number(record.totalInvoiced).toLocaleString('fr-MA')} DH` },
        { label: 'Payé', value: `${Number(record.totalPaid).toLocaleString('fr-MA')} DH` },
        { label: 'À payer', value: `${Number(record.outstanding).toLocaleString('fr-MA')} DH` },
      ],
    },
    {
      title: 'Véhicules',
      fields: record.vehicles.map(vehicle => ({
        label: vehicle.licensePlate,
        value: `${vehicle.brand} ${vehicle.model} (${vehicle.year})`,
      })),
      emptyMessage: 'Aucun véhicule enregistré.',
    },
    {
      title: 'Factures',
      fields: record.invoices.map(invoice => ({
        label: invoice.invoiceNumber,
        value: `${invoice.status} — ${Number(invoice.totalAmount).toLocaleString('fr-MA')} DH`,
      })),
      emptyMessage: 'Aucune facture.',
    },
  ] : [];

  return (
    <RecordDetailScreen
      title={record ? `${record.firstName} ${record.lastName}` : 'Fiche client'}
      subtitle={record?.user?.email}
      loading={loading}
      error={error}
      sections={sections}
    />
  );
}
