import { Router } from 'express';
import { body } from 'express-validator';
import { Response, NextFunction } from 'express';
import { invoicesService } from './invoices.service';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess, sendError, paginate } from '../../utils/response';
import { Role, InvoiceStatus, PaymentMode } from '@prisma/client';

const router = Router();
router.use(authenticate);

router.get('/', authorize(Role.ADMIN, Role.RECEPTIONIST), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { clientId, status, page, limit } = req.query as Record<string, string>;
    const result = await invoicesService.findAll({
      clientId: clientId ? Number(clientId) : undefined,
      status: status as InvoiceStatus,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
    });
    sendSuccess(res, result.invoices, undefined, 200, paginate(result.page, result.limit, result.total));
  } catch (err) { next(err); }
});

router.get('/:id', authorize(Role.ADMIN, Role.RECEPTIONIST, Role.CLIENT), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const invoice = await invoicesService.findById(Number(req.params.id));
    sendSuccess(res, invoice);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Facture introuvable', 404); return; }
    next(err);
  }
});

router.post('/generate', authorize(Role.ADMIN, Role.RECEPTIONIST), [
  body('repairId').isInt(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const invoice = await invoicesService.generateFromRepair(req.body.repairId);
    sendSuccess(res, invoice, 'Facture générée', 201);
  } catch (err: unknown) {
    if (err instanceof Error) {
      if (err.message === 'REPAIR_NOT_FOUND') { sendError(res, 'Réparation introuvable', 404); return; }
      if (err.message === 'REPAIR_NOT_COMPLETED') { sendError(res, 'Terminez et validez la réparation avant de générer la facture', 400); return; }
      if (err.message === 'ALREADY_EXISTS') { sendError(res, 'Une facture existe déjà pour cette réparation', 409); return; }
    }
    next(err);
  }
});

router.post('/:id/payments', authorize(Role.ADMIN, Role.RECEPTIONIST), [
  body('amount').isNumeric({ no_symbols: false }),
  body('mode').isIn(Object.values(PaymentMode)),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const payment = await invoicesService.recordPayment(Number(req.params.id), req.body);
    sendSuccess(res, payment, 'Paiement enregistré', 201);
  } catch (err: unknown) {
    if (err instanceof Error) {
      if (err.message === 'NOT_FOUND') { sendError(res, 'Facture introuvable', 404); return; }
      if (err.message === 'OVERPAYMENT') { sendError(res, 'Le montant dépasse le solde restant', 400); return; }
    }
    next(err);
  }
});

export default router;
