import { Router } from 'express';
import { body } from 'express-validator';
import { Response, NextFunction } from 'express';
import { stockService } from './stock.service';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess, sendError, paginate } from '../../utils/response';
import { Role, StockMovementType } from '@prisma/client';

const router = Router();
router.use(authenticate);

const stockRoles = [Role.ADMIN, Role.STOCK_MANAGER];

router.get('/categories', authorize(...stockRoles), async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try { sendSuccess(res, await stockService.getCategories()); } catch (err) { next(err); }
});

router.post('/categories', authorize(...stockRoles), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try { sendSuccess(res, await stockService.createCategory(req.body.name), 'Catégorie créée', 201); } catch (err) { next(err); }
});

router.get('/', authorize(...stockRoles, Role.MECHANIC), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { search, categoryId, lowStock, page, limit } = req.query as Record<string, string>;
    const result = await stockService.findAll({
      search,
      categoryId: categoryId ? Number(categoryId) : undefined,
      lowStock: lowStock === 'true',
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
    });
    sendSuccess(res, result.parts, undefined, 200, paginate(result.page, result.limit, result.total));
  } catch (err) { next(err); }
});

router.get('/low-stock', authorize(...stockRoles), async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try { sendSuccess(res, await stockService.findLowStock()); } catch (err) { next(err); }
});

router.get('/:id', authorize(...stockRoles, Role.MECHANIC), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const part = await stockService.findById(Number(req.params.id));
    sendSuccess(res, part);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Pièce introuvable', 404); return; }
    next(err);
  }
});

router.get('/:id/movements', authorize(...stockRoles), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try { sendSuccess(res, await stockService.getMovements(Number(req.params.id))); } catch (err) { next(err); }
});

router.post('/', authorize(...stockRoles), [
  body('reference').trim().notEmpty(),
  body('name').trim().notEmpty(),
  body('purchasePrice').isNumeric(),
  body('salePrice').isNumeric(),
  body('quantityInStock').optional().isInt({ min: 0 }),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const part = await stockService.create(req.body);
    sendSuccess(res, part, 'Pièce ajoutée', 201);
  } catch (err) { next(err); }
});

router.put('/:id', authorize(...stockRoles), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try { sendSuccess(res, await stockService.update(Number(req.params.id), req.body), 'Pièce mise à jour'); }
  catch (err) { next(err); }
});

router.patch('/:id/archive', authorize(...stockRoles), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try { sendSuccess(res, await stockService.archive(Number(req.params.id)), 'Pièce retirée du stock'); }
  catch (err: unknown) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Pièce introuvable', 404); return; }
    next(err);
  }
});

router.post('/:id/adjust', authorize(...stockRoles), [
  body('quantity').isInt({ min: 1 }),
  body('type').isIn(Object.values(StockMovementType)),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const movement = await stockService.adjustStock(Number(req.params.id), req.body.quantity, req.body.type, req.body.notes);
    sendSuccess(res, movement, 'Stock ajusté', 201);
  } catch (err: unknown) {
    if (err instanceof Error) {
      if (err.message === 'INSUFFICIENT_STOCK') { sendError(res, 'Stock insuffisant', 400); return; }
      if (err.message === 'NOT_FOUND') { sendError(res, 'Pièce introuvable', 404); return; }
    }
    next(err);
  }
});

export default router;
