import { Router } from 'express';
import { body } from 'express-validator';
import { Response, NextFunction } from 'express';
import { prisma } from '../../config/database';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess, sendError, paginate } from '../../utils/response';
import { Role, PurchaseOrderStatus } from '@prisma/client';
import { generateOrderNumber } from '../../utils/generators';

const router = Router();
router.use(authenticate);
const stockRoles = [Role.ADMIN, Role.STOCK_MANAGER];

// --- Suppliers CRUD ---
router.get('/', authorize(...stockRoles), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { search, page = '1', limit = '20' } = req.query as Record<string, string>;
    const pg = parseInt(page); const lim = parseInt(limit);
    const where: Record<string, unknown> = { isActive: true };
    if (search) where.OR = [{ name: { contains: search } }, { email: { contains: search } }];
    const [suppliers, total] = await Promise.all([
      prisma.supplier.findMany({ where, skip: (pg - 1) * lim, take: lim, orderBy: { name: 'asc' } }),
      prisma.supplier.count({ where }),
    ]);
    sendSuccess(res, suppliers, undefined, 200, paginate(pg, lim, total));
  } catch (err) { next(err); }
});

router.get('/:id', authorize(...stockRoles), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const supplier = await prisma.supplier.findUnique({
      where: { id: Number(req.params.id) },
      include: { offers: { include: { part: { select: { name: true, reference: true } } } }, purchaseOrders: { orderBy: { createdAt: 'desc' }, take: 5 } },
    });
    if (!supplier) { sendError(res, 'Fournisseur introuvable', 404); return; }
    sendSuccess(res, supplier);
  } catch (err) { next(err); }
});

router.post('/', authorize(...stockRoles), [body('name').trim().notEmpty()], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const supplier = await prisma.supplier.create({ data: req.body });
    sendSuccess(res, supplier, 'Fournisseur ajouté', 201);
  } catch (err) { next(err); }
});

router.put('/:id', authorize(...stockRoles), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const supplier = await prisma.supplier.update({ where: { id: Number(req.params.id) }, data: req.body });
    sendSuccess(res, supplier, 'Fournisseur mis à jour');
  } catch (err) { next(err); }
});

// --- Purchase Orders ---
router.get('/orders/all', authorize(...stockRoles), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { page = '1', limit = '20' } = req.query as Record<string, string>;
    const pg = parseInt(page); const lim = parseInt(limit);
    const [orders, total] = await Promise.all([
      prisma.purchaseOrder.findMany({
        skip: (pg - 1) * lim, take: lim,
        include: { supplier: { select: { name: true } }, lines: { include: { part: { select: { name: true } } } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.purchaseOrder.count(),
    ]);
    sendSuccess(res, orders, undefined, 200, paginate(pg, lim, total));
  } catch (err) { next(err); }
});

router.post('/orders', authorize(...stockRoles), [body('supplierId').isInt()], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const orderNumber = generateOrderNumber('CMD');
    const order = await prisma.purchaseOrder.create({
      data: { supplierId: req.body.supplierId, orderNumber, notes: req.body.notes },
    });
    sendSuccess(res, order, 'Bon de commande créé', 201);
  } catch (err) { next(err); }
});

router.post('/orders/:id/lines', authorize(...stockRoles), [
  body('partId').isInt(), body('quantity').isInt({ min: 1 }), body('unitPrice').isNumeric(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const line = await prisma.orderLine.create({
      data: { purchaseOrderId: Number(req.params.id), partId: req.body.partId, quantity: req.body.quantity, unitPrice: req.body.unitPrice },
    });
    // Recalculate order total
    const lines = await prisma.orderLine.findMany({ where: { purchaseOrderId: Number(req.params.id) } });
    const totalAmount = lines.reduce((s, l) => s + l.quantity * Number(l.unitPrice), 0);
    await prisma.purchaseOrder.update({ where: { id: Number(req.params.id) }, data: { totalAmount } });
    sendSuccess(res, line, 'Ligne ajoutée', 201);
  } catch (err) { next(err); }
});

// Receive order — updates stock automatically
router.patch('/orders/:id/receive', authorize(...stockRoles), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const order = await prisma.purchaseOrder.findUnique({
      where: { id: Number(req.params.id) },
      include: { lines: true },
    });
    if (!order) { sendError(res, 'Bon de commande introuvable', 404); return; }

    await prisma.$transaction(async (tx) => {
      for (const line of order.lines) {
        const qty = line.quantity - line.quantityReceived;
        if (qty <= 0) continue;
        const part = await tx.part.findUnique({ where: { id: line.partId } });
        if (!part) continue;
        const newQty = part.quantityInStock + qty;
        await tx.part.update({ where: { id: line.partId }, data: { quantityInStock: newQty } });
        await tx.stockMovement.create({
          data: { partId: line.partId, type: 'ENTRY', quantity: qty, balanceAfter: newQty, unitCost: line.unitPrice, reference: order.orderNumber },
        });
        await tx.orderLine.update({ where: { id: line.id }, data: { quantityReceived: line.quantity } });
      }
      await tx.purchaseOrder.update({ where: { id: order.id }, data: { status: PurchaseOrderStatus.RECEIVED, receivedAt: new Date() } });
    });

    sendSuccess(res, null, 'Commande réceptionnée — stock mis à jour');
  } catch (err) { next(err); }
});

export default router;
