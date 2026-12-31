import { Router } from 'express';
import { Response, NextFunction } from 'express';
import { prisma } from '../../config/database';
import { authenticate, AuthRequest } from '../../middleware/auth';
import { sendSuccess } from '../../utils/response';
import { NotificationType } from '@prisma/client';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { recipientId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    sendSuccess(res, notifications);
  } catch (err) { next(err); }
});

router.patch('/:id/read', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const notification = await prisma.notification.update({
      where: { id: Number(req.params.id), recipientId: req.user!.userId },
      data: { isRead: true, readAt: new Date() },
    });
    sendSuccess(res, notification, 'Notification marquée comme lue');
  } catch (err) { next(err); }
});

router.patch('/read-all', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await prisma.notification.updateMany({
      where: { recipientId: req.user!.userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    sendSuccess(res, null, 'Toutes les notifications marquées comme lues');
  } catch (err) { next(err); }
});

// Internal helper (used by other modules)
export async function createNotification(data: {
  recipientId: number;
  senderId?: number;
  type: NotificationType;
  title: string;
  message: string;
  referenceId?: number;
  referenceType?: string;
}) {
  return prisma.notification.create({ data });
}

export default router;
