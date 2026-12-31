"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.financesService = void 0;
const database_1 = require("../../config/database");
const client_1 = require("@prisma/client");
async function generateDueRecurringExpenses() {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const rules = await database_1.prisma.recurringExpense.findMany({ where: { isActive: true } });
    const todayKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const occurrences = [];
    for (const rule of rules) {
        const startsOnKey = rule.startsOn.toISOString().slice(0, 10);
        const [startYear, startMonthValue, startDay] = startsOnKey.split('-').map(Number);
        const startMonth = startMonthValue - 1;
        const activeFromKey = rule.activeFrom.toISOString().slice(0, 10);
        let year = startYear;
        let month = startMonth;
        while (year < currentYear || (year === currentYear && month <= currentMonth)) {
            const day = Math.min(startDay, new Date(Date.UTC(year, month + 1, 0)).getUTCDate());
            const expenseDateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            if (expenseDateKey > todayKey)
                break;
            if (expenseDateKey >= activeFromKey) {
                occurrences.push({
                    recurringExpenseId: rule.id,
                    recurringPeriod: `${year}-${String(month + 1).padStart(2, '0')}`,
                    category: rule.category,
                    description: rule.description,
                    amount: Number(rule.amount),
                    expenseDate: new Date(`${expenseDateKey}T00:00:00.000Z`),
                });
            }
            month += 1;
            if (month === 12) {
                month = 0;
                year += 1;
            }
        }
    }
    if (occurrences.length) {
        await database_1.prisma.expense.createMany({ data: occurrences, skipDuplicates: true });
    }
}
exports.financesService = {
    // ─── Dépenses ───────────────────────────────────────────────
    async createExpense(data) {
        return database_1.prisma.expense.create({
            data: {
                ...data,
                expenseDate: new Date(data.expenseDate),
            },
        });
    },
    async listExpenses(query) {
        await generateDueRecurringExpenses();
        const page = Math.max(1, query.page || 1);
        const limit = Math.min(100, query.limit || 20);
        const skip = (page - 1) * limit;
        const where = {};
        if (query.category)
            where.category = query.category;
        if (query.from || query.to) {
            where.expenseDate = {};
            if (query.from) {
                const from = new Date(query.from);
                from.setUTCHours(0, 0, 0, 0);
                where.expenseDate.gte = from;
            }
            if (query.to) {
                const to = new Date(query.to);
                to.setUTCHours(23, 59, 59, 999);
                where.expenseDate.lte = to;
            }
        }
        const [expenses, total] = await Promise.all([
            database_1.prisma.expense.findMany({ where, skip, take: limit, orderBy: { expenseDate: 'desc' } }),
            database_1.prisma.expense.count({ where }),
        ]);
        return { expenses, total, page, limit };
    },
    // ─── Rapport mensuel ────────────────────────────────────────
    async getMonthlyReport(year, month) {
        await generateDueRecurringExpenses();
        const start = new Date(year, month - 1, 1);
        const nextMonth = new Date(year, month, 1);
        const end = new Date(nextMonth.getTime() - 1);
        const [revenues, expenses, expensesByCategory] = await Promise.all([
            // Recettes : somme des paiements du mois
            database_1.prisma.payment.aggregate({
                where: { paidAt: { gte: start, lt: nextMonth } },
                _sum: { amount: true },
                _count: true,
            }),
            // Dépenses : somme des dépenses du mois
            database_1.prisma.expense.aggregate({
                where: { expenseDate: { gte: start, lt: nextMonth } },
                _sum: { amount: true },
                _count: true,
            }),
            // Dépenses par catégorie
            database_1.prisma.expense.groupBy({
                by: ['category'],
                where: { expenseDate: { gte: start, lt: nextMonth } },
                _sum: { amount: true },
                _count: true,
            }),
        ]);
        const totalRevenue = Number(revenues._sum.amount || 0);
        const totalExpenses = Number(expenses._sum.amount || 0);
        const profit = totalRevenue - totalExpenses;
        const margin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;
        return {
            period: { year, month, start, end },
            revenue: { total: totalRevenue, transactionCount: revenues._count },
            expenses: {
                total: totalExpenses,
                count: expenses._count,
                byCategory: expensesByCategory.map(e => ({
                    category: e.category,
                    total: Number(e._sum.amount || 0),
                    count: e._count,
                })),
            },
            profit,
            margin: Math.round(margin * 100) / 100,
        };
    },
    // ─── Rapport annuel ─────────────────────────────────────────
    async getAnnualReport(year) {
        const months = [];
        for (let m = 1; m <= 12; m++) {
            const report = await this.getMonthlyReport(year, m);
            months.push({ month: m, ...report });
        }
        const totalRevenue = months.reduce((s, m) => s + m.revenue.total, 0);
        const totalExpenses = months.reduce((s, m) => s + m.expenses.total, 0);
        return {
            year,
            months,
            totals: {
                revenue: totalRevenue,
                expenses: totalExpenses,
                profit: totalRevenue - totalExpenses,
                margin: totalRevenue > 0
                    ? Math.round(((totalRevenue - totalExpenses) / totalRevenue) * 10000) / 100
                    : 0,
            },
        };
    },
    // ─── Créances clients ───────────────────────────────────────
    async getClientReceivables() {
        const invoices = await database_1.prisma.invoice.findMany({
            where: { status: { in: ['SENT', 'PARTIALLY_PAID', 'OVERDUE'] } },
            include: {
                client: { select: { id: true, firstName: true, lastName: true, phone: true } },
                repair: { select: { orderNumber: true } },
            },
            orderBy: { createdAt: 'asc' },
        });
        return invoices.map(inv => ({
            ...inv,
            outstanding: Number(inv.totalAmount) - Number(inv.paidAmount),
        }));
    },
    // ─── Dettes fournisseurs ────────────────────────────────────
    async getSupplierDebts() {
        const orders = await database_1.prisma.purchaseOrder.findMany({
            where: { status: { in: ['CONFIRMED', 'PARTIALLY_RECEIVED', 'RECEIVED'] } },
            include: {
                supplier: { select: { id: true, name: true, phone: true } },
                payments: { select: { amount: true } },
            },
            orderBy: { createdAt: 'asc' },
        });
        return orders.map(order => {
            const paid = order.payments.reduce((s, p) => s + Number(p.amount), 0);
            return {
                ...order,
                paid,
                outstanding: Number(order.totalAmount) - paid,
            };
        }).filter(order => order.outstanding > 0);
    },
    async recordSupplierPayment(orderId, data) {
        return database_1.prisma.$transaction(async (tx) => {
            const order = await tx.purchaseOrder.findUnique({
                where: { id: orderId },
                include: { supplier: { select: { name: true } }, payments: { select: { amount: true } } },
            });
            if (!order)
                throw new Error('PURCHASE_ORDER_NOT_FOUND');
            const payableStatuses = [
                client_1.PurchaseOrderStatus.CONFIRMED,
                client_1.PurchaseOrderStatus.PARTIALLY_RECEIVED,
                client_1.PurchaseOrderStatus.RECEIVED,
            ];
            if (!payableStatuses.includes(order.status)) {
                throw new Error('PURCHASE_ORDER_NOT_PAYABLE');
            }
            const paid = order.payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
            const outstanding = Number(order.totalAmount) - paid;
            if (!Number.isFinite(data.amount) || data.amount <= 0 || data.amount > outstanding) {
                throw new Error('INVALID_SUPPLIER_PAYMENT');
            }
            const paidAt = new Date();
            const payment = await tx.supplierPayment.create({
                data: {
                    supplierId: order.supplierId,
                    purchaseOrderId: order.id,
                    amount: data.amount,
                    mode: data.mode,
                    paidAt,
                    reference: data.reference,
                    notes: data.notes,
                },
            });
            await tx.expense.create({
                data: {
                    category: client_1.ExpenseCategory.PARTS_PURCHASE,
                    description: `Paiement fournisseur ${order.supplier.name} — ${order.orderNumber}`,
                    amount: data.amount,
                    expenseDate: paidAt,
                    reference: data.reference || `supplier-payment-${payment.id}`,
                    supplierPaymentId: payment.id,
                },
            });
            return payment;
        });
    },
    async listRecurringExpenses() {
        return database_1.prisma.recurringExpense.findMany({ orderBy: [{ isActive: 'desc' }, { startsOn: 'desc' }] });
    },
    async createRecurringExpense(data) {
        const startsOn = new Date(data.startsOn);
        const rule = await database_1.prisma.recurringExpense.create({
            data: { ...data, startsOn, activeFrom: startsOn },
        });
        await generateDueRecurringExpenses();
        return rule;
    },
    async setRecurringExpenseActive(id, isActive) {
        const rule = await database_1.prisma.recurringExpense.findUnique({ where: { id } });
        if (!rule)
            throw new Error('RECURRING_EXPENSE_NOT_FOUND');
        const activeFrom = isActive && !rule.isActive ? new Date() : rule.activeFrom;
        return database_1.prisma.recurringExpense.update({ where: { id }, data: { isActive, activeFrom } });
    },
};
//# sourceMappingURL=finances.service.js.map