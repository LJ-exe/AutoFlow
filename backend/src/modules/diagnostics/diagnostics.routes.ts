import { Router } from 'express';
import { body } from 'express-validator';
import { Response, NextFunction } from 'express';
import { prisma } from '../../config/database';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess, sendError } from '../../utils/response';
import { Role } from '@prisma/client';

const router = Router();
router.use(authenticate);
const mechAdmin = [Role.ADMIN, Role.MECHANIC, Role.RECEPTIONIST];

router.get('/', authorize(...mechAdmin), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { vehicleId } = req.query as Record<string, string>;
    const diagnostics = await prisma.diagnostic.findMany({
      where: vehicleId ? { vehicleId: Number(vehicleId) } : {},
      include: {
        vehicle: { select: { licensePlate: true, brand: true, model: true } },
        recommendedParts: { include: { part: { select: { name: true } } } },
      },
      orderBy: { diagnosticDate: 'desc' },
    });
    sendSuccess(res, diagnostics);
  } catch (err) { next(err); }
});

router.get('/:id', authorize(...mechAdmin), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const d = await prisma.diagnostic.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        vehicle: { include: { client: { select: { firstName: true, lastName: true } } } },
        recommendedParts: { include: { part: true } },
        photos: true,
      },
    });
    if (!d) { sendError(res, 'Diagnostic introuvable', 404); return; }
    sendSuccess(res, d);
  } catch (err) { next(err); }
});

router.post('/', authorize(...mechAdmin), [
  body('vehicleId').isInt(),
  body('reportedSymptoms').trim().notEmpty(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const diagnostic = await prisma.diagnostic.create({
      data: {
        vehicleId: req.body.vehicleId,
        repairId: req.body.repairId,
        reportedSymptoms: req.body.reportedSymptoms,
        observedProblems: req.body.observedProblems,
        obdCodes: req.body.obdCodes,
        observations: req.body.observations,
        estimatedCost: req.body.estimatedCost,
        estimatedDuration: req.body.estimatedDuration,
      },
    });
    sendSuccess(res, diagnostic, 'Diagnostic créé', 201);
  } catch (err) { next(err); }
});

router.put('/:id', authorize(...mechAdmin), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const d = await prisma.diagnostic.update({
      where: { id: Number(req.params.id) },
      data: req.body,
    });
    sendSuccess(res, d, 'Diagnostic mis à jour');
  } catch (err) { next(err); }
});

router.post('/:id/parts', authorize(...mechAdmin), [
  body('partName').trim().notEmpty(),
  body('quantity').isInt({ min: 1 }),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const part = await prisma.diagnosticPart.create({
      data: {
        diagnosticId: Number(req.params.id),
        partId: req.body.partId,
        partName: req.body.partName,
        quantity: req.body.quantity,
        estimatedPrice: req.body.estimatedPrice,
      },
    });
    sendSuccess(res, part, 'Pièce recommandée ajoutée', 201);
  } catch (err) { next(err); }
});

export default router;
