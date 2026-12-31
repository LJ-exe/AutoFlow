import { Router } from 'express';
import { body } from 'express-validator';
import { vehiclesController } from './vehicles.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { Role } from '@prisma/client';

const router = Router();
const staffRoles = [Role.ADMIN, Role.RECEPTIONIST, Role.MECHANIC];

router.use(authenticate);

router.get('/', authorize(...staffRoles), vehiclesController.findAll);
router.get('/plate/:plate', authorize(...staffRoles), vehiclesController.findByPlate);
router.get('/:id', authorize(...staffRoles), vehiclesController.findById);
router.post(
  '/',
  authorize(Role.ADMIN, Role.RECEPTIONIST),
  [
    body('clientId').isInt(),
    body('licensePlate').trim().notEmpty(),
    body('brand').trim().notEmpty(),
    body('model').trim().notEmpty(),
    body('year').isInt({ min: 1900, max: 2100 }),
  ],
  validate,
  vehiclesController.create
);
router.put('/:id', authorize(Role.ADMIN, Role.RECEPTIONIST), vehiclesController.update);
router.patch('/:id/archive', authorize(Role.ADMIN), vehiclesController.archive);
router.post('/:id/maintenance-logs', authorize(...staffRoles), vehiclesController.addMaintenanceLog);

export default router;
