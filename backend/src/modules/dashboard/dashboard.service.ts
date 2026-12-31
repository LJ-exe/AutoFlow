import { prisma } from '../../config/database';
import { InvoiceStatus, RepairStatus, AppointmentStatus } from '@prisma/client';

export const dashboardService = {
  async getAdminStats() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const [
      monthlyRevenue,
      lastMonthRevenue,
      activeRepairs,
      todayAppointments,
      lowStockCount,
      unpaidInvoices,
      unpaidInvoiceTotals,
      totalClients,
      vehiclesTreatedThisMonth,
      revenueByMonth,
      repairsByType,
      topParts,
    ] = await Promise.all([
      // Current month revenue
      prisma.payment.aggregate({
        where: { paidAt: { gte: startOfMonth } },
        _sum: { amount: true },
      }),
      // Last month revenue
      prisma.payment.aggregate({
        where: { paidAt: { gte: startOfLastMonth, lte: endOfLastMonth } },
        _sum: { amount: true },
      }),
      // Active repairs
      prisma.repair.count({
        where: { status: { in: [RepairStatus.IN_PROGRESS, RepairStatus.QUALITY_CHECK, RepairStatus.QUOTE_ACCEPTED] } },
      }),
      // Today's appointments
      prisma.appointment.count({
        where: {
          appointmentDate: {
            gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
            lt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
          },
          status: { notIn: [AppointmentStatus.CANCELLED] },
        },
      }),
      // Low stock parts
      prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(*) as count FROM parts 
        WHERE isActive = 1 AND quantityInStock <= minimumStock
      `,
      // Unpaid invoices
      prisma.invoice.count({
        where: { status: { in: [InvoiceStatus.SENT, InvoiceStatus.PARTIALLY_PAID, InvoiceStatus.OVERDUE] } },
      }),
      prisma.invoice.aggregate({
        where: { status: { in: [InvoiceStatus.SENT, InvoiceStatus.PARTIALLY_PAID, InvoiceStatus.OVERDUE] } },
        _sum: { totalAmount: true, paidAmount: true },
      }),
      // Total active clients
      prisma.client.count({ where: { isActive: true } }),
      // Vehicles treated this month
      prisma.repair.count({
        where: { status: RepairStatus.COMPLETED, endDate: { gte: startOfMonth } },
      }),
      // Revenue last 6 months
      prisma.$queryRaw<{ month: string; revenue: number }[]>`
        SELECT 
          DATE_FORMAT(paidAt, '%Y-%m') as month,
          SUM(amount) as revenue
        FROM payments
        WHERE paidAt >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
        GROUP BY DATE_FORMAT(paidAt, '%Y-%m')
        ORDER BY month ASC
      `,
      // Repairs by intervention type
      prisma.$queryRaw<{ type: string; count: bigint }[]>`
        SELECT interventionType as type, COUNT(*) as count
        FROM appointments
        WHERE status = 'COMPLETED'
        GROUP BY interventionType
        ORDER BY count DESC
        LIMIT 5
      `,
      // Top used parts
      prisma.usedPart.groupBy({
        by: ['partId'],
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 5,
      }),
    ]);

    const currentRevenue = Number(monthlyRevenue._sum.amount || 0);
    const previousRevenue = Number(lastMonthRevenue._sum.amount || 0);
    const revenueGrowth = previousRevenue > 0
      ? ((currentRevenue - previousRevenue) / previousRevenue) * 100
      : 0;

    const lowStockNumber = Number((lowStockCount as { count: bigint }[])[0]?.count ?? 0);
    const unpaidInvoiceBalance = Math.max(
      0,
      Number(unpaidInvoiceTotals._sum.totalAmount || 0) - Number(unpaidInvoiceTotals._sum.paidAmount || 0),
    );

    return {
      kpis: {
        monthlyRevenue: currentRevenue,
        revenueGrowth: Math.round(revenueGrowth * 10) / 10,
        activeRepairs,
        todayAppointments,
        lowStockAlerts: lowStockNumber,
        unpaidInvoices,
        unpaidInvoiceBalance,
        totalClients,
        vehiclesTreatedThisMonth,
      },
      charts: {
        revenueByMonth,
        repairsByType,
        topParts,
      },
    };
  },

  async getMechanicStats(employeeId: number) {
    const assignedRepairStatuses = [
      RepairStatus.PENDING,
      RepairStatus.DIAGNOSED,
      RepairStatus.QUOTED,
      RepairStatus.QUOTE_ACCEPTED,
      RepairStatus.IN_PROGRESS,
      RepairStatus.QUALITY_CHECK,
    ];

    const [myTasks, myRepairs, totalHours] = await Promise.all([
      prisma.repairTask.findMany({
        where: {
          repair: {
            assignments: { some: { employeeId } },
            status: { in: assignedRepairStatuses },
          },
          status: { in: ['PENDING', 'IN_PROGRESS'] },
        },
        include: {
          repair: {
            include: {
              vehicle: { select: { licensePlate: true, brand: true, model: true } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
        take: 10,
      }),
      prisma.repair.findMany({
        where: {
          assignments: { some: { employeeId } },
          status: { in: assignedRepairStatuses },
        },
        include: {
          vehicle: { select: { licensePlate: true, brand: true, model: true } },
          tasks: { where: { status: { in: ['PENDING', 'IN_PROGRESS'] } } },
        },
      }),
      prisma.repairAssignment.aggregate({
        where: { employeeId },
        _sum: { hoursWorked: true },
      }),
    ]);

    return {
      myTasks,
      myRepairs,
      totalHoursWorked: Number(totalHours._sum.hoursWorked || 0),
    };
  },
};
