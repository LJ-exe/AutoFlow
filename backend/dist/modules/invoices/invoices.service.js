"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.invoicesService = void 0;
const database_1 = require("../../config/database");
const client_1 = require("@prisma/client");
const generators_1 = require("../../utils/generators");
const notificationEvents_1 = require("../../utils/notificationEvents");
exports.invoicesService = {
    async findAll(query) {
        const page = Math.max(1, query.page || 1);
        const limit = Math.min(100, query.limit || 20);
        const skip = (page - 1) * limit;
        const where = {};
        if (query.clientId)
            where.clientId = query.clientId;
        if (query.status)
            where.status = query.status;
        const [invoices, total] = await Promise.all([
            database_1.prisma.invoice.findMany({
                where, skip, take: limit,
                include: {
                    client: { select: { firstName: true, lastName: true } },
                    repair: {
                        select: {
                            orderNumber: true,
                            vehicle: { select: { licensePlate: true, brand: true, model: true } },
                        },
                    },
                    payments: true,
                },
                orderBy: { createdAt: 'desc' },
            }),
            database_1.prisma.invoice.count({ where }),
        ]);
        return { invoices, total, page, limit };
    },
    async findById(id) {
        const invoice = await database_1.prisma.invoice.findUnique({
            where: { id },
            include: {
                client: { select: { id: true, firstName: true, lastName: true, phone: true } },
                repair: {
                    include: {
                        vehicle: { select: { licensePlate: true, brand: true, model: true } },
                        usedParts: { include: { part: { select: { name: true, reference: true } } } },
                        assignments: { include: { employee: { select: { firstName: true, lastName: true } } } },
                    },
                },
                payments: { orderBy: { paidAt: 'desc' } },
            },
        });
        if (!invoice)
            throw new Error('NOT_FOUND');
        return invoice;
    },
    async generateFromRepair(repairId) {
        const repair = await database_1.prisma.repair.findUnique({
            where: { id: repairId },
            include: {
                vehicle: { include: { client: true } },
                usedParts: true,
                assignments: true,
            },
        });
        if (!repair)
            throw new Error('REPAIR_NOT_FOUND');
        if (repair.status !== client_1.RepairStatus.COMPLETED)
            throw new Error('REPAIR_NOT_COMPLETED');
        const existing = await database_1.prisma.invoice.findUnique({ where: { repairId } });
        if (existing)
            throw new Error('ALREADY_EXISTS');
        const invoiceNumber = (0, generators_1.generateOrderNumber)('FAC');
        const subtotal = Number(repair.partsCostTotal) + Number(repair.laborCostTotal);
        const taxRate = 20;
        const taxAmount = subtotal * (taxRate / 100);
        const totalAmount = subtotal + taxAmount;
        return database_1.prisma.invoice.create({
            data: {
                repairId,
                clientId: repair.vehicle.clientId,
                invoiceNumber,
                status: client_1.InvoiceStatus.SENT,
                subtotal,
                taxRate,
                taxAmount,
                totalAmount,
                sentAt: new Date(),
                dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
            include: { payments: true },
        });
    },
    async recordPayment(invoiceId, data) {
        const invoice = await database_1.prisma.invoice.findUnique({ where: { id: invoiceId }, include: { payments: true } });
        if (!invoice)
            throw new Error('NOT_FOUND');
        const totalPaid = invoice.payments.reduce((sum, p) => sum + Number(p.amount), 0) + data.amount;
        if (totalPaid > Number(invoice.totalAmount))
            throw new Error('OVERPAYMENT');
        return database_1.prisma.$transaction(async (tx) => {
            const payment = await tx.payment.create({
                data: {
                    invoiceId,
                    amount: data.amount,
                    mode: data.mode,
                    reference: data.reference,
                    notes: data.notes,
                },
            });
            let newStatus;
            if (totalPaid >= Number(invoice.totalAmount)) {
                newStatus = client_1.InvoiceStatus.PAID;
            }
            else {
                newStatus = client_1.InvoiceStatus.PARTIALLY_PAID;
            }
            await tx.invoice.update({
                where: { id: invoiceId },
                data: {
                    paidAmount: totalPaid,
                    status: newStatus,
                    paidAt: newStatus === client_1.InvoiceStatus.PAID ? new Date() : undefined,
                },
            });
            // If still unpaid after partial payment, notify admin
            if (newStatus === client_1.InvoiceStatus.PARTIALLY_PAID) {
                const admin = await database_1.prisma.user.findFirst({ where: { role: 'ADMIN' } });
                const outstanding = Number(invoice.totalAmount) - totalPaid;
                if (admin) {
                    const client = await database_1.prisma.client.findUnique({ where: { id: invoice.clientId } });
                    const clientName = client ? `${client.firstName} ${client.lastName}` : 'Client';
                    setImmediate(async () => {
                        await (0, notificationEvents_1.notifyUnpaidInvoice)(admin.id, invoiceId, invoice.invoiceNumber, clientName, outstanding);
                    });
                }
            }
            return payment;
        });
    },
};
//# sourceMappingURL=invoices.service.js.map