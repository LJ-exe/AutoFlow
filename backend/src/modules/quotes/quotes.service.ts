import { prisma } from '../../config/database';
import { QuoteStatus, RepairStatus } from '@prisma/client';
import { generateOrderNumber } from '../../utils/generators';
import { notifyQuoteAvailable, notifyQuoteResponse } from '../../utils/notificationEvents';

export const quotesService = {
  async findAll(query: { repairId?: number; status?: QuoteStatus; page?: number; limit?: number }) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, query.limit || 20);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (query.repairId) where.repairId = query.repairId;
    if (query.status) where.status = query.status;

    const [quotes, total] = await Promise.all([
      prisma.quote.findMany({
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
      prisma.quote.count({ where }),
    ]);

    return { quotes, total, page, limit };
  },

  async findById(id: number) {
    const quote = await prisma.quote.findUnique({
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
    if (!quote) throw new Error('NOT_FOUND');
    return quote;
  },

  async create(repairId: number) {
    const existing = await prisma.quote.findUnique({ where: { repairId } });
    if (existing) throw new Error('ALREADY_EXISTS');

    const quoteNumber = generateOrderNumber('DEV');
    return prisma.quote.create({
      data: { repairId, quoteNumber, status: QuoteStatus.DRAFT },
      include: { lines: true },
    });
  },

  async addLine(quoteId: number, data: {
    partId?: number;
    description: string;
    quantity: number;
    unitPrice: number;
    discount?: number;
  }) {
    const totalPrice = data.quantity * data.unitPrice * (1 - (data.discount || 0) / 100);
    const line = await prisma.quoteLine.create({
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

  async removeLine(lineId: number) {
    const line = await prisma.quoteLine.findUnique({ where: { id: lineId } });
    if (!line) throw new Error('NOT_FOUND');
    await prisma.quoteLine.delete({ where: { id: lineId } });
    await this.recalculate(line.quoteId);
  },

  async recalculate(quoteId: number) {
    const quote = await prisma.quote.findUnique({
      where: { id: quoteId },
      include: { lines: true },
    });
    if (!quote) return;

    const subtotal = quote.lines.reduce((sum, l) => sum + Number(l.totalPrice), 0);
    const taxAmount = subtotal * (Number(quote.taxRate) / 100);
    const totalAmount = subtotal + taxAmount - Number(quote.discount);

    return prisma.quote.update({
      where: { id: quoteId },
      data: { subtotal, taxAmount, totalAmount },
    });
  },

  async send(id: number) {
    const quote = await prisma.quote.findUnique({
      where: { id },
      include: {
        repair: { include: { vehicle: { include: { client: { include: { user: true } } } } } },
      },
    });
    if (!quote) throw new Error('NOT_FOUND');

    const updated = await prisma.quote.update({
      where: { id },
      data: { status: QuoteStatus.SENT, sentAt: new Date() },
    });

    // Notify the client
    if (quote.repair.vehicle.client.user) {
      await notifyQuoteAvailable(
        quote.repair.vehicle.client.user.id,
        id,
        quote.quoteNumber,
        Number(quote.totalAmount)
      );
    }

    return updated;
  },

  async respond(id: number, accepted: boolean) {
    const quote = await prisma.quote.findUnique({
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
    if (!quote) throw new Error('NOT_FOUND');

    const status = accepted ? QuoteStatus.ACCEPTED : QuoteStatus.REJECTED;
    await prisma.quote.update({
      where: { id },
      data: { status, respondedAt: new Date() },
    });

    // If accepted, convert repair to in-progress status
    if (accepted) {
      await prisma.repair.update({
        where: { id: quote.repairId },
        data: { status: RepairStatus.QUOTE_ACCEPTED },
      });
    } else {
      await prisma.repair.update({
        where: { id: quote.repairId },
        data: { status: RepairStatus.QUOTE_REJECTED },
      });
    }

    // Notify admin/receptionist of the response
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
    if (admin) {
      const clientName = `${quote.repair.vehicle.client?.firstName ?? ''} ${quote.repair.vehicle.client?.lastName ?? ''}`.trim() || 'Client';
      await notifyQuoteResponse(admin.id, id, accepted, clientName);
    }

    return { accepted, quoteId: id };
  },
};
