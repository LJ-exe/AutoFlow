import { Router } from 'express';
import { body } from 'express-validator';
import { clientsController } from './clients.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { FuelType, Role } from '@prisma/client';

const router = Router();
const staffRoles = [Role.ADMIN, Role.RECEPTIONIST];

router.use(authenticate);

router.get('/', authorize(...staffRoles), clientsController.findAll);
router.get('/:id', authorize(...staffRoles), clientsController.findById);
router.get('/:id/repairs', authorize(...staffRoles), clientsController.getRepairHistory);

router.post(
  '/',
  authorize(...staffRoles),
  [
    body('email').isEmail().normalizeEmail(),
    body('firstName').trim().notEmpty(),
    body('lastName').trim().notEmpty(),
    body('phone').trim().notEmpty(),
    body('existingVehicleId').optional().isInt({ min: 1 }),
    body('vehicle').optional().isObject(),
    body('vehicle.licensePlate').if(body('vehicle').exists()).trim().notEmpty(),
    body('vehicle.brand').if(body('vehicle').exists()).trim().notEmpty(),
    body('vehicle.model').if(body('vehicle').exists()).trim().notEmpty(),
    body('vehicle.year').if(body('vehicle').exists()).isInt({ min: 1900, max: 2100 }),
    body('vehicle.fuelType').optional().isIn(Object.values(FuelType)),
    body('vehicle.mileage').optional().isInt({ min: 0 }),
    body('vehicle.vin').trim().optional({ values: 'falsy' }).isLength({ min: 17, max: 17 }),
  ],
  validate,
  clientsController.create
);

router.put('/:id', authorize(...staffRoles), clientsController.update);
router.patch('/:id/archive', authorize(Role.ADMIN), clientsController.archive);

export default router;
