"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dashboardService = void 0;
const database_1 = require("../../config/database");
const client_1 = require("@prisma/client");
exports.dashboardService = {
    async getAdminStats() {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
        const [monthlyRevenue, lastMonthRevenue, activeRepairs, todayAppointments, lowStockCount, unpaidInvoices, unpaidInvoiceTotals, totalClients, vehiclesTreatedThisMonth, revenueByMonth, repairsByType, topParts,] = await Promise.all([
            // Current month revenue
            database_1.prisma.payment.aggregate({
                where: { paidAt: { gte: startOfMonth } },
                _sum: { amount: true },
            }),
            // Last month revenue
            database_1.prisma.payment.aggregate({
                where: { paidAt: { gte: startOfLastMonth, lte: endOfLastMonth } },
                _sum: { amount: true },
            }),
            // Active repairs
            database_1.prisma.repair.count({
                where: { status: { in: [client_1.RepairStatus.IN_PROGRESS, client_1.RepairStatus.QUALITY_CHECK, client_1.RepairStatus.QUOTE_ACCEPTED] } },
            }),
            // Today's appointments
            database_1.prisma.appointment.count({
                where: {
                    appointmentDate: {
                        gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
                        lt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
                    },
                    status: { notIn: [client_1.AppointmentStatus.CANCELLED] },
                },
            }),
            // Low stock parts
            database_1.prisma.$queryRaw `
        SELECT COUNT(*) as count FROM parts 
        WHERE isActive = 1 AND quantityInStock <= minimumStock
      `,
            // Unpaid invoices
            database_1.prisma.invoice.count({
                where: { status: { in: [client_1.InvoiceStatus.SENT, client_1.InvoiceStatus.PARTIALLY_PAID, client_1.InvoiceStatus.OVERDUE] } },
            }),
            database_1.prisma.invoice.aggregate({
                where: { status: { in: [client_1.InvoiceStatus.SENT, client_1.InvoiceStatus.PARTIALLY_PAID, client_1.InvoiceStatus.OVERDUE] } },
                _sum: { totalAmount: true, paidAmount: true },
            }),
            // Total active clients
            database_1.prisma.client.count({ where: { isActive: true } }),
            // Vehicles treated this month
            database_1.prisma.repair.count({
                where: { status: client_1.RepairStatus.COMPLETED, endDate: { gte: startOfMonth } },
            }),
            // Revenue last 6 months
            database_1.prisma.$queryRaw `
        SELECT 
          DATE_FORMAT(paidAt, '%Y-%m') as month,
          SUM(amount) as revenue
        FROM payments
        WHERE paidAt >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
        GROUP BY DATE_FORMAT(paidAt, '%Y-%m')
        ORDER BY month ASC
      `,
            // Repairs by intervention type
            database_1.prisma.$queryRaw `
        SELECT interventionType as type, COUNT(*) as count
        FROM appointments
        WHERE status = 'COMPLETED'
        GROUP BY interventionType
        ORDER BY count DESC
        LIMIT 5
      `,
            // Top used parts
            database_1.prisma.usedPart.groupBy({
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
        const lowStockNumber = Number(lowStockCount[0]?.count ?? 0);
        const unpaidInvoiceBalance = Math.max(0, Number(unpaidInvoiceTotals._sum.totalAmount || 0) - Number(unpaidInvoiceTotals._sum.paidAmount || 0));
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
    async getMechanicStats(employeeId) {
        const assignedRepairStatuses = [
            client_1.RepairStatus.PENDING,
            client_1.RepairStatus.DIAGNOSED,
            client_1.RepairStatus.QUOTED,
            client_1.RepairStatus.QUOTE_ACCEPTED,
            client_1.RepairStatus.IN_PROGRESS,
            client_1.RepairStatus.QUALITY_CHECK,
        ];
        const [myTasks, myRepairs, totalHours] = await Promise.all([
            database_1.prisma.repairTask.findMany({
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
            database_1.prisma.repair.findMany({
                where: {
                    assignments: { some: { employeeId } },
                    status: { in: assignedRepairStatuses },
                },
                include: {
                    vehicle: { select: { licensePlate: true, brand: true, model: true } },
                    tasks: { where: { status: { in: ['PENDING', 'IN_PROGRESS'] } } },
                },
            }),
            database_1.prisma.repairAssignment.aggregate({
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
//# sourceMappingURL=dashboard.service.js.map