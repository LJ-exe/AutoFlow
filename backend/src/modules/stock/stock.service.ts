import { prisma } from '../../config/database';
import { StockMovementType } from '@prisma/client';
import { generateQRCode } from '../../utils/generators';

export const stockService = {
  async findAll(query: { search?: string; categoryId?: number; lowStock?: boolean; page?: number; limit?: number }) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, query.limit || 20);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { isActive: true };
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.lowStock) where.quantityInStock = { lte: prisma.part.fields.minimumStock };
    if (query.search) {
      where.OR = [
        { name: { contains: query.search } },
        { reference: { contains: query.search } },
        { barcode: { contains: query.search } },
      ];
    }

    const [parts, total] = await Promise.all([
      prisma.part.findMany({
        where,
        skip,
        take: limit,
        include: {
          category: { select: { name: true } },
          _count: { select: { usedParts: true } },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.part.count({ where }),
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
    return prisma.part.findMany({
      where: { isActive: true, quantityInStock: { lte: prisma.part.fields.minimumStock } },
      include: { category: { select: { name: true } } },
    });
  },

  async findById(id: number) {
    const part = await prisma.part.findUnique({
      where: { id },
      include: {
        category: true,
        stockMovements: { orderBy: { createdAt: 'desc' }, take: 20 },
        supplierOffers: { include: { supplier: { select: { name: true } } } },
      },
    });
    if (!part) throw new Error('NOT_FOUND');
    return { ...part, isLowStock: part.quantityInStock <= part.minimumStock };
  },

  async create(data: {
    categoryId?: number;
    reference: string;
    name: string;
    description?: string;
    barcode?: string;
    minimumStock?: number;
    purchasePrice: number;
    salePrice: number;
    unit?: string;
    quantityInStock?: number;
  }) {
    const qrCode = generateQRCode('PT');
    const { quantityInStock = 0, ...partData } = data;
    return prisma.$transaction(async (tx) => {
      const part = await tx.part.create({
        data: { ...partData, quantityInStock, qrCode },
      });

      if (quantityInStock > 0) {
        await tx.stockMovement.create({
          data: {
            partId: part.id,
            type: StockMovementType.ENTRY,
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

  async update(id: number, data: Partial<{
    name: string; description: string; minimumStock: number;
    purchasePrice: number; salePrice: number; categoryId: number;
  }>) {
    return prisma.part.update({ where: { id }, data });
  },

  async adjustStock(partId: number, quantity: number, type: StockMovementType, notes?: string) {
    return prisma.$transaction(async (tx) => {
      const part = await tx.part.findUnique({ where: { id: partId } });
      if (!part || !part.isActive) throw new Error('NOT_FOUND');

      let updatedPart: { quantityInStock: number };
      if (type === StockMovementType.EXIT) {
        const updated = await tx.part.updateMany({
          where: { id: partId, isActive: true, quantityInStock: { gte: quantity } },
          data: { quantityInStock: { decrement: quantity } },
        });
        if (updated.count !== 1) throw new Error('INSUFFICIENT_STOCK');
        updatedPart = await tx.part.findUniqueOrThrow({
          where: { id: partId },
          select: { quantityInStock: true },
        });
      } else {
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

  async archive(id: number) {
    const part = await prisma.part.findUnique({ where: { id } });
    if (!part) throw new Error('NOT_FOUND');
    return prisma.part.update({ where: { id }, data: { isActive: false } });
  },

  async getMovements(partId: number) {
    return prisma.stockMovement.findMany({
      where: { partId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  },

  async getCategories() {
    return prisma.partCategory.findMany({ orderBy: { name: 'asc' } });
  },

  async createCategory(name: string) {
    return prisma.partCategory.create({ data: { name } });
  },
};
