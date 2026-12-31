import { Router } from 'express';
import { body } from 'express-validator';
import { Response, NextFunction } from 'express';
import { prisma } from '../../config/database';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sendSuccess, sendError, paginate } from '../../utils/response';
import { Role } from '@prisma/client';
import { employeesService } from './employees.service';

const router = Router();
router.use(authenticate);

router.post('/', authorize(Role.ADMIN), [
  body('email').trim().isEmail().normalizeEmail(),
  body('firstName').trim().notEmpty().isLength({ max: 100 }),
  body('lastName').trim().notEmpty().isLength({ max: 100 }),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),
  body('specialty').optional({ values: 'falsy' }).trim().isLength({ max: 100 }),
], validate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const employee = await employeesService.createMechanic(req.body);
    sendSuccess(res, employee, 'Compte mécanicien créé', 201);
  } catch (err) {
    if (err instanceof Error && err.message === 'EMAIL_TAKEN') {
      sendError(res, 'Cette adresse e-mail est déjà utilisée', 409);
      return;
    }
    next(err);
  }
});

router.get('/', authorize(Role.ADMIN), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { search, page = '1', limit = '20' } = req.query as Record<string, string>;
    const pg = Math.max(1, parseInt(page));
    const lim = Math.min(100, parseInt(limit));
    const skip = (pg - 1) * lim;

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { specialty: { contains: search } },
      ];
    }

    const [employees, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        skip,
        take: lim,
        include: {
          user: { select: { email: true, role: true, isActive: true } },
          _count: { select: { assignments: true } },
        },
        orderBy: { lastName: 'asc' },
      }),
      prisma.employee.count({ where }),
    ]);
    sendSuccess(res, employees, undefined, 200, paginate(pg, lim, total));
  } catch (err) { next(err); }
});

router.get('/:id', authorize(Role.ADMIN, Role.MECHANIC), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const employee = await prisma.employee.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        user: { select: { email: true, role: true, isActive: true } },
        schedules: true,
        assignments: {
          include: { repair: { select: { orderNumber: true, status: true } } },
          take: 10,
        },
      },
    });
    if (!employee) { sendError(res, 'Employé introuvable', 404); return; }
    sendSuccess(res, employee);
  } catch (err) { next(err); }
});

router.put('/:id', authorize(Role.ADMIN), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const employee = await prisma.employee.update({
      where: { id: Number(req.params.id) },
      data: req.body,
    });
    sendSuccess(res, employee, 'Employé mis à jour');
  } catch (err) { next(err); }
});

router.patch('/:id/availability', authorize(Role.ADMIN), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const employee = await prisma.employee.update({
      where: { id: Number(req.params.id) },
      data: { isAvailable: req.body.isAvailable },
    });
    sendSuccess(res, employee, 'Disponibilité mise à jour');
  } catch (err) { next(err); }
});

export default router;
