"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notify = notify;
exports.notifyAppointmentConfirmed = notifyAppointmentConfirmed;
exports.notifyAppointmentReminder = notifyAppointmentReminder;
exports.notifyQuoteAvailable = notifyQuoteAvailable;
exports.notifyQuoteResponse = notifyQuoteResponse;
exports.notifyRepairStatusUpdate = notifyRepairStatusUpdate;
exports.notifyLowStock = notifyLowStock;
exports.notifyTaskAssigned = notifyTaskAssigned;
exports.notifyUnpaidInvoice = notifyUnpaidInvoice;
exports.notifyMaintenanceReminder = notifyMaintenanceReminder;
/**
 * Automatic notification service.
 * Called by business modules when key events occur.
 * All notifications are stored in DB; Expo push tokens are optional.
 */
const database_1 = require("../config/database");
const client_1 = require("@prisma/client");
async function notify(input) {
    try {
        await database_1.prisma.notification.create({ data: input });
    }
    catch (e) {
        // Non-blocking — log but never crash the caller
        console.error('[Notification] Failed to create notification:', e);
    }
}
// ─── High-level helpers ──────────────────────────────────────
async function notifyAppointmentConfirmed(clientUserId, appointmentId, interventionType, date) {
    await notify({
        recipientId: clientUserId,
        type: client_1.NotificationType.APPOINTMENT_CONFIRMATION,
        title: 'Rendez-vous confirmé',
        message: `Votre rendez-vous "${interventionType}" est confirmé pour le ${date.toLocaleDateString('fr-MA')}.`,
        referenceId: appointmentId,
        referenceType: 'appointment',
    });
}
async function notifyAppointmentReminder(clientUserId, appointmentId, interventionType, date) {
    await notify({
        recipientId: clientUserId,
        type: client_1.NotificationType.APPOINTMENT_REMINDER,
        title: 'Rappel de rendez-vous',
        message: `Rappel : votre rendez-vous "${interventionType}" est demain à ${date.toLocaleTimeString('fr-MA', { hour: '2-digit', minute: '2-digit' })}.`,
        referenceId: appointmentId,
        referenceType: 'appointment',
    });
}
async function notifyQuoteAvailable(clientUserId, quoteId, quoteNumber, totalAmount) {
    await notify({
        recipientId: clientUserId,
        type: client_1.NotificationType.QUOTE_AVAILABLE,
        title: 'Devis disponible',
        message: `Un devis (${quoteNumber}) de ${totalAmount.toLocaleString('fr-MA')} DH est prêt. Consultez-le et donnez votre réponse.`,
        referenceId: quoteId,
        referenceType: 'quote',
    });
}
async function notifyQuoteResponse(staffUserId, quoteId, accepted, clientName) {
    await notify({
        recipientId: staffUserId,
        type: accepted ? client_1.NotificationType.QUOTE_ACCEPTED : client_1.NotificationType.QUOTE_REJECTED,
        title: accepted ? 'Devis accepté' : 'Devis refusé',
        message: `${clientName} a ${accepted ? 'accepté' : 'refusé'} le devis #${quoteId}.`,
        referenceId: quoteId,
        referenceType: 'quote',
    });
}
async function notifyRepairStatusUpdate(clientUserId, repairId, orderNumber, status) {
    const statusLabels = {
        IN_PROGRESS: 'est en cours',
        QUALITY_CHECK: 'est en contrôle qualité',
        COMPLETED: 'est terminée',
        DELIVERED: 'a été restituée',
    };
    const label = statusLabels[status] || `a changé de statut (${status})`;
    await notify({
        recipientId: clientUserId,
        type: status === 'COMPLETED' || status === 'DELIVERED'
            ? client_1.NotificationType.VEHICLE_READY
            : client_1.NotificationType.REPAIR_STATUS_UPDATE,
        title: status === 'COMPLETED' ? 'Véhicule prêt à récupérer !' : 'Mise à jour de réparation',
        message: `Votre réparation ${orderNumber} ${label}.`,
        referenceId: repairId,
        referenceType: 'repair',
    });
}
async function notifyLowStock(adminUserId, partId, partName, currentQty, minimumQty) {
    await notify({
        recipientId: adminUserId,
        type: currentQty === 0 ? client_1.NotificationType.OUT_OF_STOCK : client_1.NotificationType.LOW_STOCK,
        title: currentQty === 0 ? 'Rupture de stock !' : 'Stock faible',
        message: `${partName} : ${currentQty}/${minimumQty} ${currentQty === 0 ? '— rupture de stock' : '— seuil minimal atteint'}.`,
        referenceId: partId,
        referenceType: 'part',
    });
}
async function notifyTaskAssigned(mechanicUserId, repairId, orderNumber, vehicleInfo) {
    await notify({
        recipientId: mechanicUserId,
        type: client_1.NotificationType.TASK_ASSIGNED,
        title: 'Nouvelle réparation assignée',
        message: `La réparation ${orderNumber} pour ${vehicleInfo} vous a été assignée.`,
        referenceId: repairId,
        referenceType: 'repair',
    });
}
async function notifyUnpaidInvoice(adminUserId, invoiceId, invoiceNumber, clientName, outstanding) {
    await notify({
        recipientId: adminUserId,
        type: client_1.NotificationType.UNPAID_INVOICE,
        title: 'Facture impayée',
        message: `La facture ${invoiceNumber} de ${clientName} a un solde restant de ${outstanding.toLocaleString('fr-MA')} DH.`,
        referenceId: invoiceId,
        referenceType: 'invoice',
    });
}
async function notifyMaintenanceReminder(clientUserId, vehicleId, operation, vehicleInfo) {
    await notify({
        recipientId: clientUserId,
        type: client_1.NotificationType.MAINTENANCE_REMINDER,
        title: 'Entretien à prévoir',
        message: `Votre véhicule ${vehicleInfo} nécessite : ${operation}.`,
        referenceId: vehicleId,
        referenceType: 'vehicle',
    });
}
//# sourceMappingURL=notificationEvents.js.map