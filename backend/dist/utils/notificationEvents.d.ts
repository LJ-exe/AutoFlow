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
export declare function notify(input: NotifInput): Promise<void>;
export declare function notifyAppointmentConfirmed(clientUserId: number, appointmentId: number, interventionType: string, date: Date): Promise<void>;
export declare function notifyAppointmentReminder(clientUserId: number, appointmentId: number, interventionType: string, date: Date): Promise<void>;
export declare function notifyQuoteAvailable(clientUserId: number, quoteId: number, quoteNumber: string, totalAmount: number): Promise<void>;
export declare function notifyQuoteResponse(staffUserId: number, quoteId: number, accepted: boolean, clientName: string): Promise<void>;
export declare function notifyRepairStatusUpdate(clientUserId: number, repairId: number, orderNumber: string, status: string): Promise<void>;
export declare function notifyLowStock(adminUserId: number, partId: number, partName: string, currentQty: number, minimumQty: number): Promise<void>;
export declare function notifyTaskAssigned(mechanicUserId: number, repairId: number, orderNumber: string, vehicleInfo: string): Promise<void>;
export declare function notifyUnpaidInvoice(adminUserId: number, invoiceId: number, invoiceNumber: string, clientName: string, outstanding: number): Promise<void>;
export declare function notifyMaintenanceReminder(clientUserId: number, vehicleId: number, operation: string, vehicleInfo: string): Promise<void>;
export {};
//# sourceMappingURL=notificationEvents.d.ts.map