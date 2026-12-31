import { prisma } from '../../config/database';
import { InvoiceStatus, PaymentMode, RepairStatus } from '@prisma/client';
import { generateOrderNumber } from '../../utils/generators';
import { notifyUnpaidInvoice } from '../../utils/notificationEvents';

export const invoicesService = {
  async findAll(query: { clientId?: number; status?: InvoiceStatus; page?: number; limit?: number }) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, query.limit || 20);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (query.clientId) where.clientId = query.clientId;
    if (query.status) where.status = query.status;

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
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
      prisma.invoice.count({ where }),
    ]);

    return { invoices, total, page, limit };
  },

  async findById(id: number) {
    const invoice = await prisma.invoice.findUnique({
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
    if (!invoice) throw new Error('NOT_FOUND');
    return invoice;
  },

  async generateFromRepair(repairId: number) {
    const repair = await prisma.repair.findUnique({
      where: { id: repairId },
      include: {
        vehicle: { include: { client: true } },
        usedParts: true,
        assignments: true,
      },
    });
    if (!repair) throw new Error('REPAIR_NOT_FOUND');
    if (repair.status !== RepairStatus.COMPLETED) throw new Error('REPAIR_NOT_COMPLETED');

    const existing = await prisma.invoice.findUnique({ where: { repairId } });
    if (existing) throw new Error('ALREADY_EXISTS');

    const invoiceNumber = generateOrderNumber('FAC');
    const subtotal = Number(repair.partsCostTotal) + Number(repair.laborCostTotal);
    const taxRate = 20;
    const taxAmount = subtotal * (taxRate / 100);
    const totalAmount = subtotal + taxAmount;

    return prisma.invoice.create({
      data: {
        repairId,
        clientId: repair.vehicle.clientId,
        invoiceNumber,
        status: InvoiceStatus.SENT,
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

  async recordPayment(invoiceId: number, data: { amount: number; mode: PaymentMode; reference?: string; notes?: string }) {
    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, include: { payments: true } });
    if (!invoice) throw new Error('NOT_FOUND');

    const totalPaid = invoice.payments.reduce((sum, p) => sum + Number(p.amount), 0) + data.amount;
    if (totalPaid > Number(invoice.totalAmount)) throw new Error('OVERPAYMENT');

    return prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          invoiceId,
          amount: data.amount,
          mode: data.mode,
          reference: data.reference,
          notes: data.notes,
        },
      });

      let newStatus: InvoiceStatus;
      if (totalPaid >= Number(invoice.totalAmount)) {
        newStatus = InvoiceStatus.PAID;
      } else {
        newStatus = InvoiceStatus.PARTIALLY_PAID;
      }

      await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          paidAmount: totalPaid,
          status: newStatus,
          paidAt: newStatus === InvoiceStatus.PAID ? new Date() : undefined,
        },
      });

      // If still unpaid after partial payment, notify admin
      if (newStatus === InvoiceStatus.PARTIALLY_PAID) {
        const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
        const outstanding = Number(invoice.totalAmount) - totalPaid;
        if (admin) {
          const client = await prisma.client.findUnique({ where: { id: invoice.clientId } });
          const clientName = client ? `${client.firstName} ${client.lastName}` : 'Client';
          setImmediate(async () => {
            await notifyUnpaidInvoice(admin.id, invoiceId, invoice.invoiceNumber, clientName, outstanding);
          });
        }
      }

      return payment;
    });
  },
};
