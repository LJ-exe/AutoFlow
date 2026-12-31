import { NotificationType } from '@prisma/client';
declare const router: import("express-serve-static-core").Router;
export declare function createNotification(data: {
    recipientId: number;
    senderId?: number;
    type: NotificationType;
    title: string;
    message: string;
    referenceId?: number;
    referenceType?: string;
}): Promise<{
    createdAt: Date;
    id: number;
    type: import(".prisma/client").$Enums.NotificationType;
    title: string;
    message: string;
    isRead: boolean;
    readAt: Date | null;
    referenceId: number | null;
    referenceType: string | null;
    senderId: number | null;
    recipientId: number;
}>;
export default router;
//# sourceMappingURL=notifications.routes.d.ts.map