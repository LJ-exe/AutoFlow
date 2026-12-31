import { Router } from 'express';
import { Response, NextFunction } from 'express';
import { dashboardService } from './dashboard.service';
import { authenticate, authorize, AuthRequest } from '../../middleware/auth';
import { sendSuccess } from '../../utils/response';
import { Role } from '@prisma/client';

const router = Router();
router.use(authenticate);

router.get('/admin', authorize(Role.ADMIN), async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const stats = await dashboardService.getAdminStats();
    sendSuccess(res, stats);
  } catch (err) { next(err); }
});

router.get('/mechanic', authorize(Role.MECHANIC, Role.ADMIN), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const employee = await import('../../config/database').then(m =>
      m.prisma.employee.findUnique({ where: { userId: req.user!.userId } })
    );
    if (!employee) { res.status(404).json({ success: false, message: 'Employé introuvable' }); return; }
    const stats = await dashboardService.getMechanicStats(employee.id);
    sendSuccess(res, stats);
  } catch (err) { next(err); }
});

export default router;
