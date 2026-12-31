import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { stockApi } from '../../../services/api';
import { useApiRecord } from '../../../hooks/useApiRecord';
import { RecordDetailScreen, RecordDetailSection } from '../../../components/ui/RecordDetailScreen';

export default function PartDetailsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { record, loading, error } = useApiRecord(id, stockApi.getById);

  const sections: RecordDetailSection[] = record ? [
    {
      title: 'Pièce',
      fields: [
        { label: 'Référence', value: record.reference },
        { label: 'Désignation', value: record.name },
        { label: 'Catégorie', value: record.category?.name || '' },
        { label: 'Code-barres', value: record.barcode || '' },
        { label: 'Description', value: record.description || '' },
      ],
    },
    {
      title: 'Stock et prix',
      fields: [
        { label: 'Quantité disponible', value: `${record.quantityInStock} ${record.unit}` },
        { label: 'Seuil minimum', value: `${record.minimumStock} ${record.unit}` },
        { label: 'Prix d’achat', value: `${Number(record.purchasePrice).toLocaleString('fr-MA')} DH` },
        { label: 'Prix de vente', value: `${Number(record.salePrice).toLocaleString('fr-MA')} DH` },
      ],
    },
    {
      title: 'Mouvements de stock',
      fields: record.stockMovements.map(movement => ({
        label: `${movement.type} — ${new Date(movement.createdAt).toLocaleDateString('fr-MA')}`,
        value: `${movement.quantity} ${record.unit} — solde ${movement.balanceAfter}`,
      })),
      emptyMessage: 'Aucun mouvement enregistré.',
    },
    {
      title: 'Offres fournisseurs',
      fields: record.supplierOffers.map(offer => ({
        label: offer.supplier?.name || `Fournisseur ${offer.supplierId}`,
        value: `${Number(offer.purchasePrice).toLocaleString('fr-MA')} DH`,
      })),
      emptyMessage: 'Aucune offre fournisseur.',
    },
  ] : [];

  return (
    <RecordDetailScreen
      title={record?.name || 'Fiche pièce'}
      subtitle={record?.reference}
      loading={loading}
      error={error}
      sections={sections}
    />
  );
}
