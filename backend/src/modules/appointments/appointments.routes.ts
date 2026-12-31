import { Router } from 'express';
import { body } from 'express-validator';
import { Response, NextFunction } from 'express';
import { appointmentsService } from './appointments.service';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess, sendError, paginate } from '../../utils/response';
import { Role, AppointmentStatus } from '@prisma/client';

const router = Router();
router.use(authenticate);

router.get('/', authorize(Role.ADMIN, Role.RECEPTIONIST, Role.MECHANIC), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { date, employeeId, clientId, status, page, limit } = req.query as Record<string, string>;
    const result = await appointmentsService.findAll({
      date,
      employeeId: employeeId ? Number(employeeId) : undefined,
      clientId: clientId ? Number(clientId) : undefined,
      status: status as AppointmentStatus,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
    });
    sendSuccess(res, result.appointments, undefined, 200, paginate(result.page, result.limit, result.total));
  } catch (err) { next(err); }
});

router.get('/:id', authorize(Role.ADMIN, Role.RECEPTIONIST, Role.MECHANIC), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const appt = await appointmentsService.findById(Number(req.params.id));
    sendSuccess(res, appt);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Rendez-vous introuvable', 404); return; }
    next(err);
  }
});

router.post('/', authorize(Role.ADMIN, Role.RECEPTIONIST, Role.CLIENT), [
  body('clientId').isInt(),
  body('vehicleId').isInt(),
  body('appointmentDate').isISO8601(),
  body('interventionType').trim().notEmpty(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const appt = await appointmentsService.create(req.body);
    sendSuccess(res, appt, 'Rendez-vous créé', 201);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'CONFLICT') { sendError(res, 'Ce créneau est déjà réservé', 409); return; }
    next(err);
  }
});

router.put('/:id', authorize(Role.ADMIN, Role.RECEPTIONIST), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const appt = await appointmentsService.update(Number(req.params.id), req.body);
    sendSuccess(res, appt, 'Rendez-vous mis à jour');
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Rendez-vous introuvable', 404); return; }
    next(err);
  }
});

router.patch('/:id/cancel', authorize(Role.ADMIN, Role.RECEPTIONIST, Role.CLIENT), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const appt = await appointmentsService.cancel(Number(req.params.id), req.body.reason);
    sendSuccess(res, appt, 'Rendez-vous annulé');
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Rendez-vous introuvable', 404); return; }
    next(err);
  }
});

export default router;
