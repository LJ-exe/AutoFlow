"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.clientSpaceService = void 0;
const client_1 = require("@prisma/client");
const database_1 = require("../../config/database");
exports.clientSpaceService = {
    /**
     * Returns full dashboard for a connected client.
     * All data is scoped to the client's own records only.
     */
    async getDashboard(userId) {
        const client = await database_1.prisma.client.findUnique({
            where: { userId },
            include: {
                vehicles: {
                    where: { isActive: true },
                    include: { _count: { select: { repairs: true } } },
                },
            },
        });
        if (!client)
            throw new Error('NOT_FOUND');
        const vehicleIds = client.vehicles.map(v => v.id);
        const [activeRepairs, pendingAppointments, unpaidInvoices, unreadNotifs] = await Promise.all([
            database_1.prisma.repair.count({
                where: {
                    vehicleId: { in: vehicleIds },
                    status: { in: ['IN_PROGRESS', 'QUALITY_CHECK', 'QUOTE_ACCEPTED', 'PENDING', 'DIAGNOSED', 'QUOTED'] },
                },
            }),
            database_1.prisma.appointment.count({
                where: {
                    clientId: client.id,
                    status: { in: ['PENDING', 'CONFIRMED'] },
                },
            }),
            database_1.prisma.invoice.count({
                where: {
                    clientId: client.id,
                    status: { in: ['SENT', 'PARTIALLY_PAID', 'OVERDUE'] },
                },
            }),
            database_1.prisma.notification.count({
                where: { recipientId: userId, isRead: false },
            }),
        ]);
        return {
            client: {
                id: client.id,
                firstName: client.firstName,
                lastName: client.lastName,
                phone: client.phone,
                address: client.address,
            },
            vehicles: client.vehicles,
            kpis: { activeRepairs, pendingAppointments, unpaidInvoices, unreadNotifs },
        };
    },
    async getMyVehicles(userId) {
        const client = await database_1.prisma.client.findUnique({ where: { userId } });
        if (!client)
            throw new Error('NOT_FOUND');
        return database_1.prisma.vehicle.findMany({
            where: { clientId: client.id, isActive: true },
            include: {
                maintenanceLogs: { orderBy: { serviceDate: 'desc' }, take: 3 },
                maintenanceReminders: { where: { isSent: false } },
                _count: { select: { repairs: true } },
            },
        });
    },
    async getMyRepairs(userId) {
        const client = await database_1.prisma.client.findUnique({ where: { userId } });
        if (!client)
            throw new Error('NOT_FOUND');
        const vehicles = await database_1.prisma.vehicle.findMany({
            where: { clientId: client.id },
            select: { id: true },
        });
        const vehicleIds = vehicles.map(v => v.id);
        return database_1.prisma.repair.findMany({
            where: { vehicleId: { in: vehicleIds } },
            include: {
                vehicle: { select: { licensePlate: true, brand: true, model: true } },
                tasks: { select: { title: true, status: true } },
                photos: { select: { url: true, caption: true }, take: 5 },
                quote: { select: { status: true, totalAmount: true } },
                invoice: { select: { status: true, totalAmount: true, paidAmount: true } },
            },
            orderBy: { createdAt: 'desc' },
        });
    },
    async getMyInvoices(userId) {
        const client = await database_1.prisma.client.findUnique({ where: { userId } });
        if (!client)
            throw new Error('NOT_FOUND');
        return database_1.prisma.invoice.findMany({
            where: { clientId: client.id },
            include: {
                payments: true,
                repair: {
                    include: {
                        vehicle: { select: { licensePlate: true, brand: true, model: true } },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
    },
    async simulateInvoicePayment(userId, invoiceId) {
        const client = await database_1.prisma.client.findUnique({
            where: { userId },
            select: { id: true },
        });
        if (!client)
            throw new Error('NOT_FOUND');
        return database_1.prisma.$transaction(async (tx) => {
            const invoice = await tx.invoice.findFirst({
                where: { id: invoiceId, clientId: client.id },
            });
            if (!invoice)
                throw new Error('INVOICE_NOT_FOUND');
            const payableStatuses = [
                client_1.InvoiceStatus.SENT,
                client_1.InvoiceStatus.PARTIALLY_PAID,
                client_1.InvoiceStatus.OVERDUE,
            ];
            if (!payableStatuses.includes(invoice.status)) {
                throw new Error('INVOICE_NOT_PAYABLE');
            }
            const totalAmount = Number(invoice.totalAmount);
            const paidAmount = Number(invoice.paidAmount);
            const amount = Number((totalAmount - paidAmount).toFixed(2));
            if (amount <= 0)
                throw new Error('INVOICE_NOT_PAYABLE');
            const now = new Date();
            const updated = await tx.invoice.updateMany({
                where: {
                    id: invoiceId,
                    clientId: client.id,
                    paidAmount: invoice.paidAmount,
                    status: invoice.status,
                },
                data: {
                    paidAmount: totalAmount,
                    status: client_1.InvoiceStatus.PAID,
                    paidAt: now,
                },
            });
            if (updated.count !== 1)
                throw new Error('INVOICE_PAYMENT_CONFLICT');
            const payment = await tx.payment.create({
                data: {
                    invoiceId,
                    amount,
                    mode: client_1.PaymentMode.CARD,
                    status: client_1.PaymentStatus.COMPLETED,
                    reference: `SIM-${invoice.invoiceNumber}-${now.getTime()}`,
                    notes: 'SIMULATION - aucun débit réel',
                    paidAt: now,
                },
            });
            return {
                payment,
                invoice: await tx.invoice.findUniqueOrThrow({
                    where: { id: invoiceId },
                    include: { payments: { orderBy: { paidAt: 'desc' } } },
                }),
            };
        });
    },
    async getMyAppointments(userId) {
        const client = await database_1.prisma.client.findUnique({ where: { userId } });
        if (!client)
            throw new Error('NOT_FOUND');
        return database_1.prisma.appointment.findMany({
            where: { clientId: client.id },
            include: {
                vehicle: { select: { licensePlate: true, brand: true, model: true } },
                employee: { select: { firstName: true, lastName: true, specialty: true } },
            },
            orderBy: { appointmentDate: 'desc' },
        });
    },
    async respondToQuote(userId, quoteId, accepted) {
        // Ensure the quote belongs to this client
        const client = await database_1.prisma.client.findUnique({ where: { userId } });
        if (!client)
            throw new Error('NOT_FOUND');
        const quote = await database_1.prisma.quote.findUnique({
            where: { id: quoteId },
            include: { repair: { include: { vehicle: true } } },
        });
        if (!quote)
            throw new Error('QUOTE_NOT_FOUND');
        if (quote.repair.vehicle.clientId !== client.id)
            throw new Error('FORBIDDEN');
        const { quotesService } = await Promise.resolve().then(() => __importStar(require('../quotes/quotes.service')));
        return quotesService.respond(quoteId, accepted);
    },
    async getMaintenanceLogbook(userId, vehicleId) {
        const client = await database_1.prisma.client.findUnique({ where: { userId } });
        if (!client)
            throw new Error('NOT_FOUND');
        const vehicle = await database_1.prisma.vehicle.findFirst({
            where: { id: vehicleId, clientId: client.id },
        });
        if (!vehicle)
            throw new Error('FORBIDDEN');
        const [logs, reminders, repairs] = await Promise.all([
            database_1.prisma.maintenanceLog.findMany({
                where: { vehicleId },
                orderBy: { serviceDate: 'desc' },
            }),
            database_1.prisma.maintenanceReminder.findMany({
                where: { vehicleId },
                orderBy: { dueDate: 'asc' },
            }),
            database_1.prisma.repair.findMany({
                where: { vehicleId, status: 'COMPLETED' },
                include: {
                    usedParts: { include: { part: { select: { name: true } } } },
                },
                orderBy: { endDate: 'desc' },
                take: 20,
            }),
        ]);
        return { vehicle, logs, reminders, repairs };
    },
    async submitReview(userId, rating, comment) {
        const client = await database_1.prisma.client.findUnique({ where: { userId } });
        if (!client)
            throw new Error('NOT_FOUND');
        if (rating < 1 || rating > 5)
            throw new Error('INVALID_RATING');
        return database_1.prisma.review.create({
            data: { clientId: client.id, rating, comment },
        });
    },
};
//# sourceMappingURL=client-space.service.js.map