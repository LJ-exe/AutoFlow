import { Router } from 'express';
import { body } from 'express-validator';
import { Response, NextFunction } from 'express';
import { quotesService } from './quotes.service';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess, sendError, paginate } from '../../utils/response';
import { Role, QuoteStatus } from '@prisma/client';

const router = Router();
router.use(authenticate);

router.get('/', authorize(Role.ADMIN, Role.RECEPTIONIST), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { repairId, status, page, limit } = req.query as Record<string, string>;
    const result = await quotesService.findAll({
      repairId: repairId ? Number(repairId) : undefined,
      status: status as QuoteStatus,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
    });
    sendSuccess(res, result.quotes, undefined, 200, paginate(result.page, result.limit, result.total));
  } catch (err) { next(err); }
});

router.get('/:id', authorize(Role.ADMIN, Role.RECEPTIONIST, Role.CLIENT), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const quote = await quotesService.findById(Number(req.params.id));
    sendSuccess(res, quote);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Devis introuvable', 404); return; }
    next(err);
  }
});

router.post('/', authorize(Role.ADMIN, Role.RECEPTIONIST), [body('repairId').isInt()], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const quote = await quotesService.create(req.body.repairId);
    sendSuccess(res, quote, 'Devis créé', 201);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'ALREADY_EXISTS') { sendError(res, 'Un devis existe déjà pour cette réparation', 409); return; }
    next(err);
  }
});

router.post('/:id/lines', authorize(Role.ADMIN, Role.RECEPTIONIST), [
  body('description').trim().notEmpty(),
  body('quantity').isNumeric(),
  body('unitPrice').isNumeric(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const line = await quotesService.addLine(Number(req.params.id), req.body);
    sendSuccess(res, line, 'Ligne ajoutée', 201);
  } catch (err) { next(err); }
});

router.delete('/lines/:lineId', authorize(Role.ADMIN, Role.RECEPTIONIST), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await quotesService.removeLine(Number(req.params.lineId));
    sendSuccess(res, null, 'Ligne supprimée');
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Ligne introuvable', 404); return; }
    next(err);
  }
});

router.patch('/:id/send', authorize(Role.ADMIN, Role.RECEPTIONIST), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const quote = await quotesService.send(Number(req.params.id));
    sendSuccess(res, quote, 'Devis envoyé');
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Devis introuvable', 404); return; }
    next(err);
  }
});

router.patch('/:id/respond', authorize(Role.ADMIN, Role.RECEPTIONIST, Role.CLIENT), [
  body('accepted').isBoolean(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await quotesService.respond(Number(req.params.id), req.body.accepted);
    const msg = result.accepted ? 'Devis accepté — réparation démarrée' : 'Devis refusé';
    sendSuccess(res, result, msg);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Devis introuvable', 404); return; }
    next(err);
  }
});

export default router;
