/**
 * Logbook route — accessible by QR code scan without full login,
 * but still requires a valid JWT (the QR code encodes the vehicleId,
 * authorization is verified against the user's role).
 */
import { Router } from 'express';
import { body } from 'express-validator';
import { Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../../config/database';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess, sendError } from '../../utils/response';

const router = Router();
router.use(authenticate);

async function mechanicCanAccessVehicle(userId: number, vehicleId: number) {
  return prisma.vehicle.findFirst({
    where: {
      id: vehicleId,
      repairs: { some: { assignments: { some: { employee: { userId } } } } },
    },
    select: { id: true },
  });
}

// Get full logbook by vehicle ID (staff) or QR code (all)
router.get('/:vehicleId', authorize(Role.ADMIN, Role.RECEPTIONIST, Role.MECHANIC, Role.CLIENT), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const vehicleId = Number(req.params.vehicleId);
    const { user } = req;

    // If CLIENT role, verify ownership
    if (user!.role === 'CLIENT') {
      const client = await prisma.client.findUnique({ where: { userId: user!.userId } });
      const vehicle = await prisma.vehicle.findFirst({
        where: { id: vehicleId, clientId: client?.id },
      });
      if (!vehicle) { sendError(res, 'Accès non autorisé', 403); return; }
    }
    if (user!.role === Role.MECHANIC && !(await mechanicCanAccessVehicle(user!.userId, vehicleId))) {
      sendError(res, 'Accès non autorisé', 403);
      return;
    }

    const [vehicle, logs, reminders, repairs] = await Promise.all([
      prisma.vehicle.findUnique({
        where: { id: vehicleId },
        include: { client: { select: { firstName: true, lastName: true } } },
      }),
      prisma.maintenanceLog.findMany({
        where: { vehicleId },
        orderBy: { serviceDate: 'desc' },
      }),
      prisma.maintenanceReminder.findMany({
        where: { vehicleId, isSent: false },
        orderBy: { dueDate: 'asc' },
      }),
      prisma.repair.findMany({
        where: {
          vehicleId,
          status: 'COMPLETED',
          ...(user!.role === Role.MECHANIC
            ? { assignments: { some: { employee: { userId: user!.userId } } } }
            : {}),
        },
        include: {
          usedParts: { include: { part: { select: { name: true, reference: true } } } },
          assignments: { include: { employee: { select: { firstName: true, lastName: true } } } },
        },
        orderBy: { endDate: 'desc' },
        take: 30,
      }),
    ]);

    if (!vehicle) { sendError(res, 'Véhicule introuvable', 404); return; }

    sendSuccess(res, { vehicle, logs, reminders, repairs });
  } catch (err) { next(err); }
});

// Add maintenance log
router.post('/:vehicleId/logs', [
  authorize(Role.ADMIN, Role.RECEPTIONIST, Role.MECHANIC),
  body('operation').trim().notEmpty(),
  body('mileageAtService').isInt({ min: 0 }),
  body('serviceDate').isISO8601(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (req.user!.role === Role.MECHANIC && !(await mechanicCanAccessVehicle(req.user!.userId, Number(req.params.vehicleId)))) {
      sendError(res, 'Accès non autorisé', 403);
      return;
    }
    const log = await prisma.maintenanceLog.create({
      data: {
        vehicleId: Number(req.params.vehicleId),
        operation: req.body.operation,
        mileageAtService: req.body.mileageAtService,
        serviceDate: new Date(req.body.serviceDate),
        nextMileage: req.body.nextMileage,
        nextDate: req.body.nextDate ? new Date(req.body.nextDate) : undefined,
        notes: req.body.notes,
      },
    });
    sendSuccess(res, log, 'Entrée ajoutée', 201);
  } catch (err) { next(err); }
});

// Add reminder
router.post('/:vehicleId/reminders', [
  authorize(Role.ADMIN, Role.RECEPTIONIST, Role.MECHANIC),
  body('operation').trim().notEmpty(),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (req.user!.role === Role.MECHANIC && !(await mechanicCanAccessVehicle(req.user!.userId, Number(req.params.vehicleId)))) {
      sendError(res, 'Accès non autorisé', 403);
      return;
    }
    const reminder = await prisma.maintenanceReminder.create({
      data: {
        vehicleId: Number(req.params.vehicleId),
        operation: req.body.operation,
        dueMileage: req.body.dueMileage,
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : undefined,
      },
    });
    sendSuccess(res, reminder, 'Rappel ajouté', 201);
  } catch (err) { next(err); }
});

export default router;
