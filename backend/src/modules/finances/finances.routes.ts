import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { Response, NextFunction } from 'express';
import { financesService } from './finances.service';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess, sendError, paginate } from '../../utils/response';
import { Role, ExpenseCategory, PaymentMode } from '@prisma/client';

const router = Router();
router.use(authenticate, authorize(Role.ADMIN));

// ─── Dépenses ───────────────────────────────────────────────
router.get('/expenses', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { category, from, to, page, limit } = req.query as Record<string, string>;
    const result = await financesService.listExpenses({
      category: category as ExpenseCategory,
      from, to,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
    });
    sendSuccess(res, result.expenses, undefined, 200, paginate(result.page, result.limit, result.total));
  } catch (err) { next(err); }
});

router.post('/expenses', [
  body('category').isIn(Object.values(ExpenseCategory)),
  body('description').trim().notEmpty(),
  body('amount').isFloat({ gt: 0 }),
  body('expenseDate').isISO8601(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const expense = await financesService.createExpense(req.body);
    sendSuccess(res, expense, 'Dépense enregistrée', 201);
  } catch (err) { next(err); }
});

router.get('/recurring-expenses', async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try { sendSuccess(res, await financesService.listRecurringExpenses()); }
  catch (err) { next(err); }
});

router.post('/recurring-expenses', [
  body('category').isIn(Object.values(ExpenseCategory)),
  body('description').trim().notEmpty(),
  body('amount').isFloat({ gt: 0 }),
  body('startsOn').isISO8601(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const rule = await financesService.createRecurringExpense(req.body);
    sendSuccess(res, rule, 'Charge récurrente enregistrée', 201);
  } catch (err) { next(err); }
});

router.patch('/recurring-expenses/:id/active', [
  param('id').isInt({ min: 1 }),
  body('isActive').isBoolean(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const rule = await financesService.setRecurringExpenseActive(Number(req.params.id), req.body.isActive);
    sendSuccess(res, rule, req.body.isActive ? 'Charge récurrente activée' : 'Charge récurrente suspendue');
  } catch (err) { next(err); }
});

// ─── Rapports ───────────────────────────────────────────────
router.get('/report/monthly', [
  query('year').isInt({ min: 2020, max: 2100 }),
  query('month').isInt({ min: 1, max: 12 }),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { year, month } = req.query as Record<string, string>;
    const report = await financesService.getMonthlyReport(parseInt(year), parseInt(month));
    sendSuccess(res, report);
  } catch (err) { next(err); }
});

router.get('/report/annual', [
  query('year').isInt({ min: 2020, max: 2100 }),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { year } = req.query as Record<string, string>;
    const report = await financesService.getAnnualReport(parseInt(year));
    sendSuccess(res, report);
  } catch (err) { next(err); }
});

// ─── Créances & dettes ──────────────────────────────────────
router.get('/receivables', async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try { sendSuccess(res, await financesService.getClientReceivables()); }
  catch (err) { next(err); }
});

router.get('/debts', async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try { sendSuccess(res, await financesService.getSupplierDebts()); }
  catch (err) { next(err); }
});

router.post('/debts/:orderId/payments', [
  param('orderId').isInt({ min: 1 }),
  body('amount').isFloat({ gt: 0 }),
  body('mode').isIn(Object.values(PaymentMode)),
  body('reference').optional({ values: 'falsy' }).trim().isLength({ max: 100 }),
  body('notes').optional({ values: 'falsy' }).trim().isLength({ max: 255 }),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const payment = await financesService.recordSupplierPayment(Number(req.params.orderId), req.body);
    sendSuccess(res, payment, 'Paiement fournisseur enregistré et ajouté aux dépenses', 201);
  } catch (err) {
    if (err instanceof Error && err.message === 'PURCHASE_ORDER_NOT_FOUND') {
      sendError(res, 'Bon de commande introuvable', 404);
      return;
    }
    if (err instanceof Error && err.message === 'PURCHASE_ORDER_NOT_PAYABLE') {
      sendError(res, 'Cette commande ne peut pas encore être payée', 400);
      return;
    }
    if (err instanceof Error && err.message === 'INVALID_SUPPLIER_PAYMENT') {
      sendError(res, 'Le montant dépasse le solde fournisseur ou est invalide', 400);
      return;
    }
    next(err);
  }
});

export default router;
