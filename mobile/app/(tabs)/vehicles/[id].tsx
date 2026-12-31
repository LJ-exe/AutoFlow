import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { vehiclesApi } from '../../../services/api';
import { useApiRecord } from '../../../hooks/useApiRecord';
import { RecordDetailScreen, RecordDetailSection } from '../../../components/ui/RecordDetailScreen';

export default function VehicleDetailsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { record, loading, error } = useApiRecord(id, vehiclesApi.getById);

  const sections: RecordDetailSection[] = record ? [
    {
      title: 'Véhicule',
      fields: [
        { label: 'Immatriculation', value: record.licensePlate },
        { label: 'Marque et modèle', value: `${record.brand} ${record.model}` },
        { label: 'Année', value: String(record.year) },
        { label: 'Propriétaire', value: `${record.client?.firstName || ''} ${record.client?.lastName || ''}`.trim() },
        { label: 'Téléphone', value: record.client?.phone || '' },
        { label: 'Carburant', value: record.fuelType },
        { label: 'Kilométrage', value: `${Number(record.mileage).toLocaleString('fr-MA')} km` },
        { label: 'VIN', value: record.vin || '' },
        { label: 'Couleur', value: record.color || '' },
      ],
    },
    {
      title: 'Réparations',
      fields: record.repairs.map(repair => ({
        label: repair.orderNumber,
        value: `${repair.status} — ${new Date(repair.createdAt).toLocaleDateString('fr-MA')}`,
      })),
      emptyMessage: 'Aucune réparation enregistrée.',
    },
    {
      title: 'Entretiens',
      fields: record.maintenanceLogs.map(log => ({
        label: log.operation,
        value: `${Number(log.mileageAtService).toLocaleString('fr-MA')} km — ${new Date(log.serviceDate).toLocaleDateString('fr-MA')}`,
      })),
      emptyMessage: 'Aucun entretien enregistré.',
    },
  ] : [];

  return (
    <RecordDetailScreen
      title={record?.licensePlate || 'Fiche véhicule'}
      subtitle={record ? `${record.brand} ${record.model}` : undefined}
      loading={loading}
      error={error}
      sections={sections}
    />
  );
}
