import { Router } from 'express';
import { body } from 'express-validator';
import { Response, NextFunction } from 'express';
import { repairsService } from './repairs.service';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess, sendError, paginate } from '../../utils/response';
import { Priority, Role, RepairStatus } from '@prisma/client';

const router = Router();
router.use(authenticate);

const mechAdmin = [Role.ADMIN, Role.MECHANIC];

router.get('/', authorize(Role.ADMIN, Role.RECEPTIONIST, Role.MECHANIC), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { status, vehicleId, page, limit } = req.query as Record<string, string>;
    const result = await repairsService.findAll({
      status: status as RepairStatus,
      vehicleId: vehicleId ? Number(vehicleId) : undefined,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
      mechanicUserId: req.user?.role === Role.MECHANIC ? req.user.userId : undefined,
    });
    sendSuccess(res, result.repairs, undefined, 200, paginate(result.page, result.limit, result.total));
  } catch (err) { next(err); }
});

router.get('/mechanics', authorize(Role.ADMIN, Role.RECEPTIONIST), async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    sendSuccess(res, await repairsService.findAssignableMechanics());
  } catch (err) { next(err); }
});

router.get('/:id', authorize(Role.ADMIN, Role.RECEPTIONIST, Role.MECHANIC), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const mechanicUserId = req.user?.role === Role.MECHANIC ? req.user.userId : undefined;
    const repair = await repairsService.findById(Number(req.params.id), mechanicUserId);
    sendSuccess(res, repair);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Réparation introuvable', 404); return; }
    next(err);
  }
});

router.post('/', authorize(Role.ADMIN, Role.RECEPTIONIST), [
  body('vehicleId').isInt({ min: 1 }),
  body('employeeId').isInt({ min: 1 }),
  body('priority').optional().isIn(Object.values(Priority)),
  body('laborCostTotal').optional().isFloat({ min: 0 }),
  body('parts').optional().isArray(),
  body('parts.*.partId').if(body('parts').exists()).isInt({ min: 1 }),
  body('parts.*.quantity').if(body('parts').exists()).isInt({ min: 1 }),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const repair = await repairsService.create(req.body);
    sendSuccess(res, repair, 'Ordre de réparation créé', 201);
  } catch (err: unknown) {
    if (err instanceof Error) {
      if (err.message === 'VEHICLE_NOT_FOUND') { sendError(res, 'Véhicule introuvable', 404); return; }
      if (err.message === 'MECHANIC_NOT_AVAILABLE') { sendError(res, 'Le mécanicien sélectionné n’est plus disponible. Actualisez la liste et réessayez.', 400); return; }
      if (err.message === 'PART_NOT_FOUND') { sendError(res, 'Une pièce sélectionnée est introuvable ou archivée', 404); return; }
      if (err.message === 'INSUFFICIENT_STOCK') { sendError(res, 'Stock insuffisant pour une des pièces sélectionnées', 400); return; }
      if (err.message === 'INVALID_REPAIR_TOTAL' || err.message === 'INVALID_PART_QUANTITY') {
        sendError(res, 'Ajoutez une pièce ou un coût de main-d’œuvre valide', 400);
        return;
      }
    }
    next(err);
  }
});

router.patch('/:id/status', authorize(...mechAdmin), [
  body('status').isIn(Object.values(RepairStatus)),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const mechanicUserId = req.user?.role === Role.MECHANIC ? req.user.userId : undefined;
    const repair = await repairsService.updateStatus(Number(req.params.id), req.body.status, mechanicUserId);
    sendSuccess(res, repair, 'Statut mis à jour');
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Réparation introuvable', 404); return; }
    if (err instanceof Error && err.message === 'INVALID_REPAIR_TOTAL') {
      sendError(res, 'Ajoutez des pièces ou un coût de main-d’œuvre avant de valider la réparation', 400);
      return;
    }
    if (err instanceof Error && err.message === 'REPAIR_NOT_VALIDATED') {
      sendError(res, 'La réparation doit être validée et facturée avant sa livraison', 400);
      return;
    }
    next(err);
  }
});

router.post('/:id/assignments', authorize(Role.ADMIN), [
  body('employeeId').isInt(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const assignment = await repairsService.assignEmployee(Number(req.params.id), req.body);
    sendSuccess(res, assignment, 'Mécanicien affecté', 201);
  } catch (err) { next(err); }
});

router.post('/:id/tasks', authorize(...mechAdmin), [
  body('title').trim().notEmpty(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const mechanicUserId = req.user?.role === Role.MECHANIC ? req.user.userId : undefined;
    const task = await repairsService.addTask(Number(req.params.id), req.body, mechanicUserId);
    sendSuccess(res, task, 'Tâche ajoutée', 201);
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Réparation introuvable', 404); return; }
    next(err);
  }
});

router.patch('/tasks/:taskId', authorize(...mechAdmin), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const mechanicUserId = req.user?.role === Role.MECHANIC ? req.user.userId : undefined;
    const task = await repairsService.updateTask(Number(req.params.taskId), req.body, mechanicUserId);
    sendSuccess(res, task, 'Tâche mise à jour');
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Tâche introuvable', 404); return; }
    next(err);
  }
});

router.post('/:id/parts', authorize(...mechAdmin), [
  body('partId').isInt(),
  body('quantity').isInt({ min: 1 }),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const mechanicUserId = req.user?.role === Role.MECHANIC ? req.user.userId : undefined;
    const result = await repairsService.addUsedPart(
      Number(req.params.id),
      req.body.partId,
      req.body.quantity,
      mechanicUserId
    );
    if (result.isLowStock) {
      sendSuccess(res, { ...result, warning: `Stock faible pour ${result.partName}: ${result.newQty} restant(s)` }, 'Pièce enregistrée — alerte stock', 201);
    } else {
      sendSuccess(res, result, 'Pièce ajoutée à la réparation', 201);
    }
  } catch (err: unknown) {
    if (err instanceof Error) {
      if (err.message === 'NOT_FOUND') { sendError(res, 'Réparation introuvable', 404); return; }
      if (err.message === 'PART_NOT_FOUND') { sendError(res, 'Pièce introuvable', 404); return; }
      if (err.message === 'INSUFFICIENT_STOCK') { sendError(res, 'Stock insuffisant', 400); return; }
    }
    next(err);
  }
});

router.patch('/assignments/:assignmentId/hours', authorize(...mechAdmin), [
  body('hoursWorked').isNumeric(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const mechanicUserId = req.user?.role === Role.MECHANIC ? req.user.userId : undefined;
    const assignment = await repairsService.updateHours(Number(req.params.assignmentId), req.body.hoursWorked, mechanicUserId);
    sendSuccess(res, assignment, 'Heures mises à jour');
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Affectation introuvable', 404); return; }
    next(err);
  }
});

export default router;
