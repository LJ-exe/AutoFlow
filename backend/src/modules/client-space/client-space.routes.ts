import { Router } from 'express';
import { body } from 'express-validator';
import { Response, NextFunction } from 'express';
import { clientSpaceService } from './client-space.service';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess, sendError } from '../../utils/response';
import { Role } from '@prisma/client';

const router = Router();
router.use(authenticate, authorize(Role.CLIENT));

router.get('/dashboard', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = await clientSpaceService.getDashboard(req.user!.userId);
    sendSuccess(res, data);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Profil client introuvable', 404); return; }
    next(err);
  }
});

router.get('/vehicles', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try { sendSuccess(res, await clientSpaceService.getMyVehicles(req.user!.userId)); }
  catch (err) { next(err); }
});

router.get('/repairs', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try { sendSuccess(res, await clientSpaceService.getMyRepairs(req.user!.userId)); }
  catch (err) { next(err); }
});

router.get('/invoices', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try { sendSuccess(res, await clientSpaceService.getMyInvoices(req.user!.userId)); }
  catch (err) { next(err); }
});

router.post('/invoices/:invoiceId/simulate-payment', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await clientSpaceService.simulateInvoicePayment(
      req.user!.userId,
      Number(req.params.invoiceId)
    );
    sendSuccess(res, result, 'Paiement simulé enregistré');
  } catch (err: unknown) {
    if (err instanceof Error) {
      if (err.message === 'INVOICE_NOT_FOUND') { sendError(res, 'Facture introuvable', 404); return; }
      if (err.message === 'INVOICE_NOT_PAYABLE') { sendError(res, 'Cette facture ne peut pas être payée', 409); return; }
      if (err.message === 'INVOICE_PAYMENT_CONFLICT') { sendError(res, 'La facture a changé. Actualisez-la et réessayez.', 409); return; }
    }
    next(err);
  }
});

router.get('/appointments', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try { sendSuccess(res, await clientSpaceService.getMyAppointments(req.user!.userId)); }
  catch (err) { next(err); }
});

router.patch('/quotes/:quoteId/respond', [
  body('accepted').isBoolean(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await clientSpaceService.respondToQuote(
      req.user!.userId,
      Number(req.params.quoteId),
      req.body.accepted
    );
    sendSuccess(res, result, req.body.accepted ? 'Devis accepté' : 'Devis refusé');
  } catch (err: unknown) {
    if (err instanceof Error) {
      if (err.message === 'QUOTE_NOT_FOUND') { sendError(res, 'Devis introuvable', 404); return; }
      if (err.message === 'FORBIDDEN') { sendError(res, 'Ce devis ne vous appartient pas', 403); return; }
    }
    next(err);
  }
});

router.get('/vehicles/:vehicleId/logbook', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const logbook = await clientSpaceService.getMaintenanceLogbook(
      req.user!.userId,
      Number(req.params.vehicleId)
    );
    sendSuccess(res, logbook);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'FORBIDDEN') { sendError(res, 'Accès non autorisé', 403); return; }
    next(err);
  }
});

router.post('/reviews', [
  body('rating').isInt({ min: 1, max: 5 }),
  body('comment').optional().trim(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const review = await clientSpaceService.submitReview(
      req.user!.userId,
      req.body.rating,
      req.body.comment
    );
    sendSuccess(res, review, 'Avis enregistré', 201);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'INVALID_RATING') { sendError(res, 'Note entre 1 et 5', 400); return; }
    next(err);
  }
});

export default router;
