"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const database_1 = require("../../config/database");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const response_1 = require("../../utils/response");
const client_1 = require("@prisma/client");
const generators_1 = require("../../utils/generators");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
const stockRoles = [client_1.Role.ADMIN, client_1.Role.STOCK_MANAGER];
// --- Suppliers CRUD ---
router.get('/', (0, auth_1.authorize)(...stockRoles), async (req, res, next) => {
    try {
        const { search, page = '1', limit = '20' } = req.query;
        const pg = parseInt(page);
        const lim = parseInt(limit);
        const where = { isActive: true };
        if (search)
            where.OR = [{ name: { contains: search } }, { email: { contains: search } }];
        const [suppliers, total] = await Promise.all([
            database_1.prisma.supplier.findMany({ where, skip: (pg - 1) * lim, take: lim, orderBy: { name: 'asc' } }),
            database_1.prisma.supplier.count({ where }),
        ]);
        (0, response_1.sendSuccess)(res, suppliers, undefined, 200, (0, response_1.paginate)(pg, lim, total));
    }
    catch (err) {
        next(err);
    }
});
router.get('/:id', (0, auth_1.authorize)(...stockRoles), async (req, res, next) => {
    try {
        const supplier = await database_1.prisma.supplier.findUnique({
            where: { id: Number(req.params.id) },
            include: { offers: { include: { part: { select: { name: true, reference: true } } } }, purchaseOrders: { orderBy: { createdAt: 'desc' }, take: 5 } },
        });
        if (!supplier) {
            (0, response_1.sendError)(res, 'Fournisseur introuvable', 404);
            return;
        }
        (0, response_1.sendSuccess)(res, supplier);
    }
    catch (err) {
        next(err);
    }
});
router.post('/', (0, auth_1.authorize)(...stockRoles), [(0, express_validator_1.body)('name').trim().notEmpty()], validate_1.validate, async (req, res, next) => {
    try {
        const supplier = await database_1.prisma.supplier.create({ data: req.body });
        (0, response_1.sendSuccess)(res, supplier, 'Fournisseur ajouté', 201);
    }
    catch (err) {
        next(err);
    }
});
router.put('/:id', (0, auth_1.authorize)(...stockRoles), async (req, res, next) => {
    try {
        const supplier = await database_1.prisma.supplier.update({ where: { id: Number(req.params.id) }, data: req.body });
        (0, response_1.sendSuccess)(res, supplier, 'Fournisseur mis à jour');
    }
    catch (err) {
        next(err);
    }
});
// --- Purchase Orders ---
router.get('/orders/all', (0, auth_1.authorize)(...stockRoles), async (req, res, next) => {
    try {
        const { page = '1', limit = '20' } = req.query;
        const pg = parseInt(page);
        const lim = parseInt(limit);
        const [orders, total] = await Promise.all([
            database_1.prisma.purchaseOrder.findMany({
                skip: (pg - 1) * lim, take: lim,
                include: { supplier: { select: { name: true } }, lines: { include: { part: { select: { name: true } } } } },
                orderBy: { createdAt: 'desc' },
            }),
            database_1.prisma.purchaseOrder.count(),
        ]);
        (0, response_1.sendSuccess)(res, orders, undefined, 200, (0, response_1.paginate)(pg, lim, total));
    }
    catch (err) {
        next(err);
    }
});
router.post('/orders', (0, auth_1.authorize)(...stockRoles), [(0, express_validator_1.body)('supplierId').isInt()], validate_1.validate, async (req, res, next) => {
    try {
        const orderNumber = (0, generators_1.generateOrderNumber)('CMD');
        const order = await database_1.prisma.purchaseOrder.create({
            data: { supplierId: req.body.supplierId, orderNumber, notes: req.body.notes },
        });
        (0, response_1.sendSuccess)(res, order, 'Bon de commande créé', 201);
    }
    catch (err) {
        next(err);
    }
});
router.post('/orders/:id/lines', (0, auth_1.authorize)(...stockRoles), [
    (0, express_validator_1.body)('partId').isInt(), (0, express_validator_1.body)('quantity').isInt({ min: 1 }), (0, express_validator_1.body)('unitPrice').isNumeric(),
], validate_1.validate, async (req, res, next) => {
    try {
        const line = await database_1.prisma.orderLine.create({
            data: { purchaseOrderId: Number(req.params.id), partId: req.body.partId, quantity: req.body.quantity, unitPrice: req.body.unitPrice },
        });
        // Recalculate order total
        const lines = await database_1.prisma.orderLine.findMany({ where: { purchaseOrderId: Number(req.params.id) } });
        const totalAmount = lines.reduce((s, l) => s + l.quantity * Number(l.unitPrice), 0);
        await database_1.prisma.purchaseOrder.update({ where: { id: Number(req.params.id) }, data: { totalAmount } });
        (0, response_1.sendSuccess)(res, line, 'Ligne ajoutée', 201);
    }
    catch (err) {
        next(err);
    }
});
// Receive order — updates stock automatically
router.patch('/orders/:id/receive', (0, auth_1.authorize)(...stockRoles), async (req, res, next) => {
    try {
        const order = await database_1.prisma.purchaseOrder.findUnique({
            where: { id: Number(req.params.id) },
            include: { lines: true },
        });
        if (!order) {
            (0, response_1.sendError)(res, 'Bon de commande introuvable', 404);
            return;
        }
        await database_1.prisma.$transaction(async (tx) => {
            for (const line of order.lines) {
                const qty = line.quantity - line.quantityReceived;
                if (qty <= 0)
                    continue;
                const part = await tx.part.findUnique({ where: { id: line.partId } });
                if (!part)
                    continue;
                const newQty = part.quantityInStock + qty;
                await tx.part.update({ where: { id: line.partId }, data: { quantityInStock: newQty } });
                await tx.stockMovement.create({
                    data: { partId: line.partId, type: 'ENTRY', quantity: qty, balanceAfter: newQty, unitCost: line.unitPrice, reference: order.orderNumber },
                });
                await tx.orderLine.update({ where: { id: line.id }, data: { quantityReceived: line.quantity } });
            }
            await tx.purchaseOrder.update({ where: { id: order.id }, data: { status: client_1.PurchaseOrderStatus.RECEIVED, receivedAt: new Date() } });
        });
        (0, response_1.sendSuccess)(res, null, 'Commande réceptionnée — stock mis à jour');
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=suppliers.routes.js.map