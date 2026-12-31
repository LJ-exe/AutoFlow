"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.quotesService = void 0;
const database_1 = require("../../config/database");
const client_1 = require("@prisma/client");
const generators_1 = require("../../utils/generators");
const notificationEvents_1 = require("../../utils/notificationEvents");
exports.quotesService = {
    async findAll(query) {
        const page = Math.max(1, query.page || 1);
        const limit = Math.min(100, query.limit || 20);
        const skip = (page - 1) * limit;
        const where = {};
        if (query.repairId)
            where.repairId = query.repairId;
        if (query.status)
            where.status = query.status;
        const [quotes, total] = await Promise.all([
            database_1.prisma.quote.findMany({
                where, skip, take: limit,
                include: {
                    repair: {
                        include: {
                            vehicle: {
                                select: {
                                    licensePlate: true,
                                    brand: true,
                                    model: true,
                                    client: { select: { firstName: true, lastName: true } },
                                },
                            },
                        },
                    },
                    lines: true,
                },
                orderBy: { createdAt: 'desc' },
            }),
            database_1.prisma.quote.count({ where }),
        ]);
        return { quotes, total, page, limit };
    },
    async findById(id) {
        const quote = await database_1.prisma.quote.findUnique({
            where: { id },
            include: {
                repair: {
                    include: {
                        vehicle: { include: { client: { select: { id: true, firstName: true, lastName: true } } } },
                    },
                },
                lines: { include: { part: { select: { name: true, reference: true } } } },
            },
        });
        if (!quote)
            throw new Error('NOT_FOUND');
        return quote;
    },
    async create(repairId) {
        const existing = await database_1.prisma.quote.findUnique({ where: { repairId } });
        if (existing)
            throw new Error('ALREADY_EXISTS');
        const quoteNumber = (0, generators_1.generateOrderNumber)('DEV');
        return database_1.prisma.quote.create({
            data: { repairId, quoteNumber, status: client_1.QuoteStatus.DRAFT },
            include: { lines: true },
        });
    },
    async addLine(quoteId, data) {
        const totalPrice = data.quantity * data.unitPrice * (1 - (data.discount || 0) / 100);
        const line = await database_1.prisma.quoteLine.create({
            data: {
                quoteId,
                partId: data.partId,
                description: data.description,
                quantity: data.quantity,
                unitPrice: data.unitPrice,
                discount: data.discount || 0,
                totalPrice,
            },
        });
        await this.recalculate(quoteId);
        return line;
    },
    async removeLine(lineId) {
        const line = await database_1.prisma.quoteLine.findUnique({ where: { id: lineId } });
        if (!line)
            throw new Error('NOT_FOUND');
        await database_1.prisma.quoteLine.delete({ where: { id: lineId } });
        await this.recalculate(line.quoteId);
    },
    async recalculate(quoteId) {
        const quote = await database_1.prisma.quote.findUnique({
            where: { id: quoteId },
            include: { lines: true },
        });
        if (!quote)
            return;
        const subtotal = quote.lines.reduce((sum, l) => sum + Number(l.totalPrice), 0);
        const taxAmount = subtotal * (Number(quote.taxRate) / 100);
        const totalAmount = subtotal + taxAmount - Number(quote.discount);
        return database_1.prisma.quote.update({
            where: { id: quoteId },
            data: { subtotal, taxAmount, totalAmount },
        });
    },
    async send(id) {
        const quote = await database_1.prisma.quote.findUnique({
            where: { id },
            include: {
                repair: { include: { vehicle: { include: { client: { include: { user: true } } } } } },
            },
        });
        if (!quote)
            throw new Error('NOT_FOUND');
        const updated = await database_1.prisma.quote.update({
            where: { id },
            data: { status: client_1.QuoteStatus.SENT, sentAt: new Date() },
        });
        // Notify the client
        if (quote.repair.vehicle.client.user) {
            await (0, notificationEvents_1.notifyQuoteAvailable)(quote.repair.vehicle.client.user.id, id, quote.quoteNumber, Number(quote.totalAmount));
        }
        return updated;
    },
    async respond(id, accepted) {
        const quote = await database_1.prisma.quote.findUnique({
            where: { id },
            include: {
                repair: {
                    include: {
                        vehicle: {
                            include: { client: { select: { firstName: true, lastName: true } } },
                        },
                    },
                },
            },
        });
        if (!quote)
            throw new Error('NOT_FOUND');
        const status = accepted ? client_1.QuoteStatus.ACCEPTED : client_1.QuoteStatus.REJECTED;
        await database_1.prisma.quote.update({
            where: { id },
            data: { status, respondedAt: new Date() },
        });
        // If accepted, convert repair to in-progress status
        if (accepted) {
            await database_1.prisma.repair.update({
                where: { id: quote.repairId },
                data: { status: client_1.RepairStatus.QUOTE_ACCEPTED },
            });
        }
        else {
            await database_1.prisma.repair.update({
                where: { id: quote.repairId },
                data: { status: client_1.RepairStatus.QUOTE_REJECTED },
            });
        }
        // Notify admin/receptionist of the response
        const admin = await database_1.prisma.user.findFirst({ where: { role: 'ADMIN' } });
        if (admin) {
            const clientName = `${quote.repair.vehicle.client?.firstName ?? ''} ${quote.repair.vehicle.client?.lastName ?? ''}`.trim() || 'Client';
            await (0, notificationEvents_1.notifyQuoteResponse)(admin.id, id, accepted, clientName);
        }
        return { accepted, quoteId: id };
    },
};
//# sourceMappingURL=quotes.service.js.map