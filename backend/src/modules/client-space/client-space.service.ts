import { InvoiceStatus, PaymentMode, PaymentStatus } from '@prisma/client';
import { prisma } from '../../config/database';

export const clientSpaceService = {
  /**
   * Returns full dashboard for a connected client.
   * All data is scoped to the client's own records only.
   */
  async getDashboard(userId: number) {
    const client = await prisma.client.findUnique({
      where: { userId },
      include: {
        vehicles: {
          where: { isActive: true },
          include: { _count: { select: { repairs: true } } },
        },
      },
    });
    if (!client) throw new Error('NOT_FOUND');

    const vehicleIds = client.vehicles.map(v => v.id);

    const [activeRepairs, pendingAppointments, unpaidInvoices, unreadNotifs] = await Promise.all([
      prisma.repair.count({
        where: {
          vehicleId: { in: vehicleIds },
          status: { in: ['IN_PROGRESS', 'QUALITY_CHECK', 'QUOTE_ACCEPTED', 'PENDING', 'DIAGNOSED', 'QUOTED'] },
        },
      }),
      prisma.appointment.count({
        where: {
          clientId: client.id,
          status: { in: ['PENDING', 'CONFIRMED'] },
        },
      }),
      prisma.invoice.count({
        where: {
          clientId: client.id,
          status: { in: ['SENT', 'PARTIALLY_PAID', 'OVERDUE'] },
        },
      }),
      prisma.notification.count({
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

  async getMyVehicles(userId: number) {
    const client = await prisma.client.findUnique({ where: { userId } });
    if (!client) throw new Error('NOT_FOUND');

    return prisma.vehicle.findMany({
      where: { clientId: client.id, isActive: true },
      include: {
        maintenanceLogs: { orderBy: { serviceDate: 'desc' }, take: 3 },
        maintenanceReminders: { where: { isSent: false } },
        _count: { select: { repairs: true } },
      },
    });
  },

  async getMyRepairs(userId: number) {
    const client = await prisma.client.findUnique({ where: { userId } });
    if (!client) throw new Error('NOT_FOUND');

    const vehicles = await prisma.vehicle.findMany({
      where: { clientId: client.id },
      select: { id: true },
    });
    const vehicleIds = vehicles.map(v => v.id);

    return prisma.repair.findMany({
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

  async getMyInvoices(userId: number) {
    const client = await prisma.client.findUnique({ where: { userId } });
    if (!client) throw new Error('NOT_FOUND');

    return prisma.invoice.findMany({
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

  async simulateInvoicePayment(userId: number, invoiceId: number) {
    const client = await prisma.client.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!client) throw new Error('NOT_FOUND');

    return prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id: invoiceId, clientId: client.id },
      });
      if (!invoice) throw new Error('INVOICE_NOT_FOUND');
      const payableStatuses: InvoiceStatus[] = [
        InvoiceStatus.SENT,
        InvoiceStatus.PARTIALLY_PAID,
        InvoiceStatus.OVERDUE,
      ];
      if (!payableStatuses.includes(invoice.status)) {
        throw new Error('INVOICE_NOT_PAYABLE');
      }

      const totalAmount = Number(invoice.totalAmount);
      const paidAmount = Number(invoice.paidAmount);
      const amount = Number((totalAmount - paidAmount).toFixed(2));
      if (amount <= 0) throw new Error('INVOICE_NOT_PAYABLE');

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
          status: InvoiceStatus.PAID,
          paidAt: now,
        },
      });
      if (updated.count !== 1) throw new Error('INVOICE_PAYMENT_CONFLICT');

      const payment = await tx.payment.create({
        data: {
          invoiceId,
          amount,
          mode: PaymentMode.CARD,
          status: PaymentStatus.COMPLETED,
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

  async getMyAppointments(userId: number) {
    const client = await prisma.client.findUnique({ where: { userId } });
    if (!client) throw new Error('NOT_FOUND');

    return prisma.appointment.findMany({
      where: { clientId: client.id },
      include: {
        vehicle: { select: { licensePlate: true, brand: true, model: true } },
        employee: { select: { firstName: true, lastName: true, specialty: true } },
      },
      orderBy: { appointmentDate: 'desc' },
    });
  },

  async respondToQuote(userId: number, quoteId: number, accepted: boolean) {
    // Ensure the quote belongs to this client
    const client = await prisma.client.findUnique({ where: { userId } });
    if (!client) throw new Error('NOT_FOUND');

    const quote = await prisma.quote.findUnique({
      where: { id: quoteId },
      include: { repair: { include: { vehicle: true } } },
    });
    if (!quote) throw new Error('QUOTE_NOT_FOUND');
    if (quote.repair.vehicle.clientId !== client.id) throw new Error('FORBIDDEN');

    const { quotesService } = await import('../quotes/quotes.service');
    return quotesService.respond(quoteId, accepted);
  },

  async getMaintenanceLogbook(userId: number, vehicleId: number) {
    const client = await prisma.client.findUnique({ where: { userId } });
    if (!client) throw new Error('NOT_FOUND');

    const vehicle = await prisma.vehicle.findFirst({
      where: { id: vehicleId, clientId: client.id },
    });
    if (!vehicle) throw new Error('FORBIDDEN');

    const [logs, reminders, repairs] = await Promise.all([
      prisma.maintenanceLog.findMany({
        where: { vehicleId },
        orderBy: { serviceDate: 'desc' },
      }),
      prisma.maintenanceReminder.findMany({
        where: { vehicleId },
        orderBy: { dueDate: 'asc' },
      }),
      prisma.repair.findMany({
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

  async submitReview(userId: number, rating: number, comment?: string) {
    const client = await prisma.client.findUnique({ where: { userId } });
    if (!client) throw new Error('NOT_FOUND');
    if (rating < 1 || rating > 5) throw new Error('INVALID_RATING');

    return prisma.review.create({
      data: { clientId: client.id, rating, comment },
    });
  },
};
