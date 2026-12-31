"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stockService = void 0;
const database_1 = require("../../config/database");
const client_1 = require("@prisma/client");
const generators_1 = require("../../utils/generators");
exports.stockService = {
    async findAll(query) {
        const page = Math.max(1, query.page || 1);
        const limit = Math.min(100, query.limit || 20);
        const skip = (page - 1) * limit;
        const where = { isActive: true };
        if (query.categoryId)
            where.categoryId = query.categoryId;
        if (query.lowStock)
            where.quantityInStock = { lte: database_1.prisma.part.fields.minimumStock };
        if (query.search) {
            where.OR = [
                { name: { contains: query.search } },
                { reference: { contains: query.search } },
                { barcode: { contains: query.search } },
            ];
        }
        const [parts, total] = await Promise.all([
            database_1.prisma.part.findMany({
                where,
                skip,
                take: limit,
                include: {
                    category: { select: { name: true } },
                    _count: { select: { usedParts: true } },
                },
                orderBy: { name: 'asc' },
            }),
            database_1.prisma.part.count({ where }),
        ]);
        // Mark low stock items
        const enriched = parts.map(p => ({
            ...p,
            isLowStock: p.quantityInStock <= p.minimumStock,
            isOutOfStock: p.quantityInStock === 0,
        }));
        return { parts: enriched, total, page, limit };
    },
    async findLowStock() {
        return database_1.prisma.part.findMany({
            where: { isActive: true, quantityInStock: { lte: database_1.prisma.part.fields.minimumStock } },
            include: { category: { select: { name: true } } },
        });
    },
    async findById(id) {
        const part = await database_1.prisma.part.findUnique({
            where: { id },
            include: {
                category: true,
                stockMovements: { orderBy: { createdAt: 'desc' }, take: 20 },
                supplierOffers: { include: { supplier: { select: { name: true } } } },
            },
        });
        if (!part)
            throw new Error('NOT_FOUND');
        return { ...part, isLowStock: part.quantityInStock <= part.minimumStock };
    },
    async create(data) {
        const qrCode = (0, generators_1.generateQRCode)('PT');
        const { quantityInStock = 0, ...partData } = data;
        return database_1.prisma.$transaction(async (tx) => {
            const part = await tx.part.create({
                data: { ...partData, quantityInStock, qrCode },
            });
            if (quantityInStock > 0) {
                await tx.stockMovement.create({
                    data: {
                        partId: part.id,
                        type: client_1.StockMovementType.ENTRY,
                        quantity: quantityInStock,
                        balanceAfter: quantityInStock,
                        unitCost: part.purchasePrice,
                        reference: `INIT-${part.id}`,
                        notes: 'Stock initial',
                    },
                });
            }
            return part;
        });
    },
    async update(id, data) {
        return database_1.prisma.part.update({ where: { id }, data });
    },
    async adjustStock(partId, quantity, type, notes) {
        return database_1.prisma.$transaction(async (tx) => {
            const part = await tx.part.findUnique({ where: { id: partId } });
            if (!part || !part.isActive)
                throw new Error('NOT_FOUND');
            let updatedPart;
            if (type === client_1.StockMovementType.EXIT) {
                const updated = await tx.part.updateMany({
                    where: { id: partId, isActive: true, quantityInStock: { gte: quantity } },
                    data: { quantityInStock: { decrement: quantity } },
                });
                if (updated.count !== 1)
                    throw new Error('INSUFFICIENT_STOCK');
                updatedPart = await tx.part.findUniqueOrThrow({
                    where: { id: partId },
                    select: { quantityInStock: true },
                });
            }
            else {
                updatedPart = await tx.part.update({
                    where: { id: partId },
                    data: { quantityInStock: { increment: quantity } },
                    select: { quantityInStock: true },
                });
            }
            return tx.stockMovement.create({
                data: {
                    partId,
                    type,
                    quantity: Math.abs(quantity),
                    balanceAfter: updatedPart.quantityInStock,
                    notes,
                    unitCost: part.purchasePrice,
                },
            });
        });
    },
    async archive(id) {
        const part = await database_1.prisma.part.findUnique({ where: { id } });
        if (!part)
            throw new Error('NOT_FOUND');
        return database_1.prisma.part.update({ where: { id }, data: { isActive: false } });
    },
    async getMovements(partId) {
        return database_1.prisma.stockMovement.findMany({
            where: { partId },
            orderBy: { createdAt: 'desc' },
            take: 50,
        });
    },
    async getCategories() {
        return database_1.prisma.partCategory.findMany({ orderBy: { name: 'asc' } });
    },
    async createCategory(name) {
        return database_1.prisma.partCategory.create({ data: { name } });
    },
};
//# sourceMappingURL=stock.service.js.map