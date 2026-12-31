/**
 * Automatic notification service.
 * Called by business modules when key events occur.
 * All notifications are stored in DB; Expo push tokens are optional.
 */
import { prisma } from '../config/database';
import { NotificationType } from '@prisma/client';

type NotifInput = {
  recipientId: number;
  senderId?: number;
  type: NotificationType;
  title: string;
  message: string;
  referenceId?: number;
  referenceType?: string;
};

export async function notify(input: NotifInput): Promise<void> {
  try {
    await prisma.notification.create({ data: input });
  } catch (e) {
    // Non-blocking — log but never crash the caller
    console.error('[Notification] Failed to create notification:', e);
  }
}

// ─── High-level helpers ──────────────────────────────────────

export async function notifyAppointmentConfirmed(
  clientUserId: number,
  appointmentId: number,
  interventionType: string,
  date: Date
) {
  await notify({
    recipientId: clientUserId,
    type: NotificationType.APPOINTMENT_CONFIRMATION,
    title: 'Rendez-vous confirmé',
    message: `Votre rendez-vous "${interventionType}" est confirmé pour le ${date.toLocaleDateString('fr-MA')}.`,
    referenceId: appointmentId,
    referenceType: 'appointment',
  });
}

export async function notifyAppointmentReminder(
  clientUserId: number,
  appointmentId: number,
  interventionType: string,
  date: Date
) {
  await notify({
    recipientId: clientUserId,
    type: NotificationType.APPOINTMENT_REMINDER,
    title: 'Rappel de rendez-vous',
    message: `Rappel : votre rendez-vous "${interventionType}" est demain à ${date.toLocaleTimeString('fr-MA', { hour: '2-digit', minute: '2-digit' })}.`,
    referenceId: appointmentId,
    referenceType: 'appointment',
  });
}

export async function notifyQuoteAvailable(
  clientUserId: number,
  quoteId: number,
  quoteNumber: string,
  totalAmount: number
) {
  await notify({
    recipientId: clientUserId,
    type: NotificationType.QUOTE_AVAILABLE,
    title: 'Devis disponible',
    message: `Un devis (${quoteNumber}) de ${totalAmount.toLocaleString('fr-MA')} DH est prêt. Consultez-le et donnez votre réponse.`,
    referenceId: quoteId,
    referenceType: 'quote',
  });
}

export async function notifyQuoteResponse(
  staffUserId: number,
  quoteId: number,
  accepted: boolean,
  clientName: string
) {
  await notify({
    recipientId: staffUserId,
    type: accepted ? NotificationType.QUOTE_ACCEPTED : NotificationType.QUOTE_REJECTED,
    title: accepted ? 'Devis accepté' : 'Devis refusé',
    message: `${clientName} a ${accepted ? 'accepté' : 'refusé'} le devis #${quoteId}.`,
    referenceId: quoteId,
    referenceType: 'quote',
  });
}

export async function notifyRepairStatusUpdate(
  clientUserId: number,
  repairId: number,
  orderNumber: string,
  status: string
) {
  const statusLabels: Record<string, string> = {
    IN_PROGRESS: 'est en cours',
    QUALITY_CHECK: 'est en contrôle qualité',
    COMPLETED: 'est terminée',
    DELIVERED: 'a été restituée',
  };
  const label = statusLabels[status] || `a changé de statut (${status})`;

  await notify({
    recipientId: clientUserId,
    type: status === 'COMPLETED' || status === 'DELIVERED'
      ? NotificationType.VEHICLE_READY
      : NotificationType.REPAIR_STATUS_UPDATE,
    title: status === 'COMPLETED' ? 'Véhicule prêt à récupérer !' : 'Mise à jour de réparation',
    message: `Votre réparation ${orderNumber} ${label}.`,
    referenceId: repairId,
    referenceType: 'repair',
  });
}

export async function notifyLowStock(
  adminUserId: number,
  partId: number,
  partName: string,
  currentQty: number,
  minimumQty: number
) {
  await notify({
    recipientId: adminUserId,
    type: currentQty === 0 ? NotificationType.OUT_OF_STOCK : NotificationType.LOW_STOCK,
    title: currentQty === 0 ? 'Rupture de stock !' : 'Stock faible',
    message: `${partName} : ${currentQty}/${minimumQty} ${currentQty === 0 ? '— rupture de stock' : '— seuil minimal atteint'}.`,
    referenceId: partId,
    referenceType: 'part',
  });
}

export async function notifyTaskAssigned(
  mechanicUserId: number,
  repairId: number,
  orderNumber: string,
  vehicleInfo: string
) {
  await notify({
    recipientId: mechanicUserId,
    type: NotificationType.TASK_ASSIGNED,
    title: 'Nouvelle réparation assignée',
    message: `La réparation ${orderNumber} pour ${vehicleInfo} vous a été assignée.`,
    referenceId: repairId,
    referenceType: 'repair',
  });
}

export async function notifyUnpaidInvoice(
  adminUserId: number,
  invoiceId: number,
  invoiceNumber: string,
  clientName: string,
  outstanding: number
) {
  await notify({
    recipientId: adminUserId,
    type: NotificationType.UNPAID_INVOICE,
    title: 'Facture impayée',
    message: `La facture ${invoiceNumber} de ${clientName} a un solde restant de ${outstanding.toLocaleString('fr-MA')} DH.`,
    referenceId: invoiceId,
    referenceType: 'invoice',
  });
}

export async function notifyMaintenanceReminder(
  clientUserId: number,
  vehicleId: number,
  operation: string,
  vehicleInfo: string
) {
  await notify({
    recipientId: clientUserId,
    type: NotificationType.MAINTENANCE_REMINDER,
    title: 'Entretien à prévoir',
    message: `Votre véhicule ${vehicleInfo} nécessite : ${operation}.`,
    referenceId: vehicleId,
    referenceType: 'vehicle',
  });
}
