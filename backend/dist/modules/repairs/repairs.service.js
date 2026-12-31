"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.repairsService = void 0;
const database_1 = require("../../config/database");
const client_1 = require("@prisma/client");
const generators_1 = require("../../utils/generators");
const notificationEvents_1 = require("../../utils/notificationEvents");
async function refreshInvoiceTotal(tx, repairId) {
    const [repair, invoice] = await Promise.all([
        tx.repair.findUnique({ where: { id: repairId }, select: { partsCostTotal: true, laborCostTotal: true } }),
        tx.invoice.findUnique({ where: { repairId } }),
    ]);
    if (!repair || !invoice)
        return;
    const subtotal = Number((Number(repair.partsCostTotal) + Number(repair.laborCostTotal)).toFixed(2));
    const taxAmount = Number((subtotal * Number(invoice.taxRate) / 100).toFixed(2));
    const totalAmount = Number((subtotal + taxAmount - Number(invoice.discount)).toFixed(2));
    const paidAmount = Number(invoice.paidAmount);
    const status = invoice.status === client_1.InvoiceStatus.DRAFT || invoice.status === client_1.InvoiceStatus.CANCELLED
        ? invoice.status
        : paidAmount >= totalAmount
            ? client_1.InvoiceStatus.PAID
            : paidAmount > 0
                ? client_1.InvoiceStatus.PARTIALLY_PAID
                : client_1.InvoiceStatus.SENT;
    await tx.invoice.update({
        where: { id: invoice.id },
        data: {
            subtotal,
            taxAmount,
            totalAmount,
            status,
            paidAt: status === client_1.InvoiceStatus.PAID ? invoice.paidAt || new Date() : null,
        },
    });
}
function mechanicRepairScope(mechanicUserId) {
    return mechanicUserId
        ? { assignments: { some: { employee: { userId: mechanicUserId } } } }
        : {};
}
exports.repairsService = {
    async findAll(query) {
        const page = Math.max(1, query.page || 1);
        const limit = Math.min(100, query.limit || 20);
        const skip = (page - 1) * limit;
        const where = mechanicRepairScope(query.mechanicUserId);
        if (query.status)
            where.status = query.status;
        if (query.vehicleId)
            where.vehicleId = query.vehicleId;
        const [repairs, total] = await Promise.all([
            database_1.prisma.repair.findMany({
                where,
                skip,
                take: limit,
                include: {
                    vehicle: {
                        select: {
                            licensePlate: true,
                            brand: true,
                            model: true,
                            client: { select: { firstName: true, lastName: true, phone: true } },
                        },
                    },
                    assignments: {
                        include: { employee: { select: { firstName: true, lastName: true } } },
                    },
                    _count: { select: { tasks: true, usedParts: true } },
                },
                orderBy: { createdAt: 'desc' },
            }),
            database_1.prisma.repair.count({ where }),
        ]);
        return { repairs, total, page, limit };
    },
    async findById(id, mechanicUserId) {
        const repair = await database_1.prisma.repair.findFirst({
            where: { id, ...mechanicRepairScope(mechanicUserId) },
            include: {
                vehicle: {
                    include: { client: { select: { id: true, firstName: true, lastName: true, phone: true } } },
                },
                diagnostic: true,
                assignments: {
                    include: { employee: { select: { id: true, firstName: true, lastName: true, specialty: true } } },
                },
                tasks: { orderBy: { createdAt: 'asc' } },
                usedParts: { include: { part: { select: { name: true, reference: true } } } },
                photos: true,
                quote: { include: { lines: true } },
                invoice: { include: { payments: true } },
            },
        });
        if (!repair)
            throw new Error('NOT_FOUND');
        return repair;
    },
    async findAssignableMechanics() {
        return database_1.prisma.employee.findMany({
            where: {
                isAvailable: true,
                user: { isActive: true, role: client_1.Role.MECHANIC },
            },
            select: { id: true, firstName: true, lastName: true, specialty: true },
            orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        });
    },
    async create(data) {
        const orderNumber = (0, generators_1.generateOrderNumber)('REP');
        const laborCostTotal = Number((data.laborCostTotal || 0).toFixed(2));
        const requestedParts = new Map();
        for (const item of data.parts || []) {
            if (!Number.isInteger(item.partId) || !Number.isInteger(item.quantity) || item.quantity < 1) {
                throw new Error('INVALID_PART_QUANTITY');
            }
            requestedParts.set(item.partId, (requestedParts.get(item.partId) || 0) + item.quantity);
        }
        const created = await database_1.prisma.$transaction(async (tx) => {
            const vehicle = await tx.vehicle.findUnique({
                where: { id: data.vehicleId },
                select: { id: true, isActive: true, clientId: true },
            });
            if (!vehicle || !vehicle.isActive)
                throw new Error('VEHICLE_NOT_FOUND');
            const mechanic = await tx.employee.findFirst({
                where: {
                    id: data.employeeId,
                    isAvailable: true,
                    user: { isActive: true, role: client_1.Role.MECHANIC },
                },
                select: { id: true, userId: true, firstName: true, lastName: true },
            });
            if (!mechanic)
                throw new Error('MECHANIC_NOT_AVAILABLE');
            const parts = await tx.part.findMany({
                where: { id: { in: Array.from(requestedParts.keys()) }, isActive: true },
            });
            const partById = new Map(parts.map(part => [part.id, part]));
            let partsCostTotal = 0;
            for (const [partId, quantity] of requestedParts) {
                const part = partById.get(partId);
                if (!part)
                    throw new Error('PART_NOT_FOUND');
                if (part.quantityInStock < quantity)
                    throw new Error('INSUFFICIENT_STOCK');
                partsCostTotal += Number(part.salePrice) * quantity;
            }
            partsCostTotal = Number(partsCostTotal.toFixed(2));
            const repair = await tx.repair.create({
                data: {
                    vehicleId: vehicle.id,
                    appointmentId: data.appointmentId,
                    orderNumber,
                    priority: data.priority || client_1.Priority.NORMAL,
                    description: data.description,
                    status: client_1.RepairStatus.PENDING,
                    partsCostTotal,
                    laborCostTotal,
                },
            });
            await tx.repairAssignment.create({
                data: { repairId: repair.id, employeeId: mechanic.id },
            });
            for (const [partId, quantity] of requestedParts) {
                const part = partById.get(partId);
                const updated = await tx.part.updateMany({
                    where: { id: partId, isActive: true, quantityInStock: { gte: quantity } },
                    data: { quantityInStock: { decrement: quantity } },
                });
                if (updated.count !== 1)
                    throw new Error('INSUFFICIENT_STOCK');
                const updatedPart = await tx.part.findUniqueOrThrow({
                    where: { id: partId },
                    select: { quantityInStock: true },
                });
                const totalPrice = Number(part.salePrice) * quantity;
                await tx.usedPart.create({
                    data: { repairId: repair.id, partId, quantity, unitPrice: part.salePrice, totalPrice },
                });
                await tx.stockMovement.create({
                    data: {
                        partId,
                        type: client_1.StockMovementType.EXIT,
                        quantity,
                        balanceAfter: updatedPart.quantityInStock,
                        unitCost: part.purchasePrice,
                        reference: orderNumber,
                        notes: `Utilisé pour réparation ${orderNumber}`,
                    },
                });
            }
            return { repairId: repair.id, mechanic };
        });
        const repair = await database_1.prisma.repair.findUniqueOrThrow({
            where: { id: created.repairId },
            include: {
                vehicle: {
                    select: {
                        licensePlate: true,
                        brand: true,
                        model: true,
                        client: { select: { firstName: true, lastName: true } },
                    },
                },
                assignments: {
                    include: { employee: { select: { id: true, firstName: true, lastName: true, specialty: true } } },
                },
                invoice: true,
            },
        });
        void (0, notificationEvents_1.notifyTaskAssigned)(created.mechanic.userId, created.repairId, repair.orderNumber, `${repair.vehicle.brand} ${repair.vehicle.model} (${repair.vehicle.licensePlate})`).catch(error => console.error('Failed to notify assigned mechanic', error));
        return repair;
    },
    async updateStatus(id, status, mechanicUserId) {
        const updated = await database_1.prisma.$transaction(async (tx) => {
            const repair = await tx.repair.findFirst({
                where: { id, ...mechanicRepairScope(mechanicUserId) },
                include: {
                    vehicle: { select: { clientId: true } },
                    invoice: true,
                },
            });
            if (!repair)
                throw new Error('NOT_FOUND');
            if (status === client_1.RepairStatus.DELIVERED && !repair.invoice)
                throw new Error('REPAIR_NOT_VALIDATED');
            if (status === client_1.RepairStatus.COMPLETED) {
                const subtotal = Number((Number(repair.partsCostTotal) + Number(repair.laborCostTotal)).toFixed(2));
                if (subtotal <= 0)
                    throw new Error('INVALID_REPAIR_TOTAL');
                const existingInvoice = await tx.invoice.findUnique({ where: { repairId: id } });
                const taxRate = existingInvoice ? Number(existingInvoice.taxRate) : 20;
                const discount = existingInvoice ? Number(existingInvoice.discount) : 0;
                const taxAmount = Number((subtotal * taxRate / 100).toFixed(2));
                const totalAmount = Number((subtotal + taxAmount - discount).toFixed(2));
                const paidAmount = Number(existingInvoice?.paidAmount || 0);
                const invoiceStatus = paidAmount >= totalAmount
                    ? client_1.InvoiceStatus.PAID
                    : paidAmount > 0
                        ? client_1.InvoiceStatus.PARTIALLY_PAID
                        : client_1.InvoiceStatus.SENT;
                const now = new Date();
                const dueDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
                if (existingInvoice) {
                    await tx.invoice.update({
                        where: { id: existingInvoice.id },
                        data: {
                            status: invoiceStatus,
                            subtotal,
                            taxRate,
                            taxAmount,
                            totalAmount,
                            sentAt: existingInvoice.sentAt || now,
                            dueDate: existingInvoice.dueDate || dueDate,
                        },
                    });
                }
                else {
                    await tx.invoice.create({
                        data: {
                            repairId: id,
                            clientId: repair.vehicle.clientId,
                            invoiceNumber: (0, generators_1.generateOrderNumber)('FAC'),
                            status: invoiceStatus,
                            subtotal,
                            taxRate,
                            taxAmount,
                            totalAmount,
                            sentAt: now,
                            dueDate,
                        },
                    });
                }
            }
            const updateData = { status };
            if (status === client_1.RepairStatus.IN_PROGRESS && !repair.startDate)
                updateData.startDate = new Date();
            if (status === client_1.RepairStatus.QUALITY_CHECK)
                updateData.qualityCheckAt = new Date();
            if (status === client_1.RepairStatus.COMPLETED && !repair.endDate)
                updateData.endDate = new Date();
            if (status === client_1.RepairStatus.DELIVERED)
                updateData.deliveredAt = new Date();
            return tx.repair.update({ where: { id }, data: updateData, include: { invoice: true } });
        });
        // Notify client when status changes meaningfully
        if (['IN_PROGRESS', 'QUALITY_CHECK', 'COMPLETED', 'DELIVERED'].includes(status)) {
            const repairFull = await database_1.prisma.repair.findUnique({
                where: { id },
                include: { vehicle: { include: { client: { include: { user: true } } } } },
            });
            if (repairFull?.vehicle.client.user) {
                await (0, notificationEvents_1.notifyRepairStatusUpdate)(repairFull.vehicle.client.user.id, id, repairFull.orderNumber, status);
            }
        }
        return updated;
    },
    async assignEmployee(repairId, data) {
        const result = await database_1.prisma.repairAssignment.upsert({
            where: { repairId_employeeId: { repairId, employeeId: data.employeeId } },
            create: { repairId, employeeId: data.employeeId, hourlyRate: data.hourlyRate || 0 },
            update: { hourlyRate: data.hourlyRate || 0 },
        });
        await this.updateLaborCost(repairId);
        // Notify the assigned mechanic
        const repair = await database_1.prisma.repair.findUnique({
            where: { id: repairId },
            include: { vehicle: true },
        });
        const employee = await database_1.prisma.employee.findUnique({ where: { id: data.employeeId } });
        if (repair && employee) {
            await (0, notificationEvents_1.notifyTaskAssigned)(employee.userId, repairId, repair.orderNumber, `${repair.vehicle.brand} ${repair.vehicle.model} (${repair.vehicle.licensePlate})`);
        }
        return result;
    },
    async addTask(repairId, data, mechanicUserId) {
        if (mechanicUserId && !(await database_1.prisma.repair.findFirst({
            where: { id: repairId, ...mechanicRepairScope(mechanicUserId) },
            select: { id: true },
        })))
            throw new Error('NOT_FOUND');
        return database_1.prisma.repairTask.create({ data: { repairId, title: data.title, description: data.description } });
    },
    async updateTask(taskId, data, mechanicUserId) {
        if (mechanicUserId && !(await database_1.prisma.repairTask.findFirst({
            where: { id: taskId, repair: mechanicRepairScope(mechanicUserId) },
            select: { id: true },
        })))
            throw new Error('NOT_FOUND');
        return database_1.prisma.repairTask.update({ where: { id: taskId }, data: {
                title: data.title,
                description: data.description,
                status: data.status,
                completedAt: data.status === 'COMPLETED' ? new Date() : undefined,
            } });
    },
    /**
     * Core interconnection: add a part to a repair and update stock automatically.
     */
    async addUsedPart(repairId, partId, quantity, mechanicUserId) {
        return database_1.prisma.$transaction(async (tx) => {
            if (mechanicUserId && !(await tx.repair.findFirst({
                where: { id: repairId, ...mechanicRepairScope(mechanicUserId) },
                select: { id: true },
            })))
                throw new Error('NOT_FOUND');
            const part = await tx.part.findUnique({ where: { id: partId } });
            if (!part || !part.isActive)
                throw new Error('PART_NOT_FOUND');
            const stockUpdate = await tx.part.updateMany({
                where: { id: partId, isActive: true, quantityInStock: { gte: quantity } },
                data: { quantityInStock: { decrement: quantity } },
            });
            if (stockUpdate.count !== 1)
                throw new Error('INSUFFICIENT_STOCK');
            const updatedPart = await tx.part.findUniqueOrThrow({
                where: { id: partId },
                select: { quantityInStock: true },
            });
            const totalPrice = Number(part.salePrice) * quantity;
            const usedPart = await tx.usedPart.create({
                data: {
                    repairId,
                    partId,
                    quantity,
                    unitPrice: part.salePrice,
                    totalPrice,
                },
            });
            await tx.stockMovement.create({
                data: {
                    partId,
                    type: client_1.StockMovementType.EXIT,
                    quantity,
                    balanceAfter: updatedPart.quantityInStock,
                    unitCost: part.purchasePrice,
                    reference: `REP-${repairId}`,
                    notes: `Utilisé pour réparation #${repairId}`,
                },
            });
            const allUsedParts = await tx.usedPart.findMany({ where: { repairId } });
            const partsCostTotal = allUsedParts.reduce((sum, up) => sum + Number(up.totalPrice), 0);
            await tx.repair.update({ where: { id: repairId }, data: { partsCostTotal } });
            await refreshInvoiceTotal(tx, repairId);
            const isLowStock = updatedPart.quantityInStock <= part.minimumStock;
            if (isLowStock) {
                const admin = await tx.user.findFirst({ where: { role: 'ADMIN' } });
                if (admin) {
                    setImmediate(async () => {
                        await (0, notificationEvents_1.notifyLowStock)(admin.id, partId, part.name, updatedPart.quantityInStock, part.minimumStock);
                    });
                }
            }
            return { usedPart, isLowStock, newQty: updatedPart.quantityInStock, partName: part.name };
        });
    },
    async updateLaborCost(repairId) {
        return database_1.prisma.$transaction(async (tx) => {
            const assignments = await tx.repairAssignment.findMany({ where: { repairId } });
            const laborCostTotal = assignments.reduce((sum, assignment) => sum + Number(assignment.hoursWorked) * Number(assignment.hourlyRate), 0);
            const repair = await tx.repair.update({ where: { id: repairId }, data: { laborCostTotal } });
            await refreshInvoiceTotal(tx, repairId);
            return repair;
        });
    },
    async updateHours(assignmentId, hoursWorked, mechanicUserId) {
        if (mechanicUserId && !(await database_1.prisma.repairAssignment.findFirst({
            where: { id: assignmentId, employee: { userId: mechanicUserId } },
            select: { id: true },
        })))
            throw new Error('NOT_FOUND');
        const assignment = await database_1.prisma.repairAssignment.update({
            where: { id: assignmentId },
            data: { hoursWorked },
        });
        await this.updateLaborCost(assignment.repairId);
        return assignment;
    },
};
//# sourceMappingURL=repairs.service.js.map