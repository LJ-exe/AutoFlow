"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const clients_controller_1 = require("./clients.controller");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
const staffRoles = [client_1.Role.ADMIN, client_1.Role.RECEPTIONIST];
router.use(auth_1.authenticate);
router.get('/', (0, auth_1.authorize)(...staffRoles), clients_controller_1.clientsController.findAll);
router.get('/:id', (0, auth_1.authorize)(...staffRoles), clients_controller_1.clientsController.findById);
router.get('/:id/repairs', (0, auth_1.authorize)(...staffRoles), clients_controller_1.clientsController.getRepairHistory);
router.post('/', (0, auth_1.authorize)(...staffRoles), [
    (0, express_validator_1.body)('email').isEmail().normalizeEmail(),
    (0, express_validator_1.body)('firstName').trim().notEmpty(),
    (0, express_validator_1.body)('lastName').trim().notEmpty(),
    (0, express_validator_1.body)('phone').trim().notEmpty(),
    (0, express_validator_1.body)('existingVehicleId').optional().isInt({ min: 1 }),
    (0, express_validator_1.body)('vehicle').optional().isObject(),
    (0, express_validator_1.body)('vehicle.licensePlate').if((0, express_validator_1.body)('vehicle').exists()).trim().notEmpty(),
    (0, express_validator_1.body)('vehicle.brand').if((0, express_validator_1.body)('vehicle').exists()).trim().notEmpty(),
    (0, express_validator_1.body)('vehicle.model').if((0, express_validator_1.body)('vehicle').exists()).trim().notEmpty(),
    (0, express_validator_1.body)('vehicle.year').if((0, express_validator_1.body)('vehicle').exists()).isInt({ min: 1900, max: 2100 }),
    (0, express_validator_1.body)('vehicle.fuelType').optional().isIn(Object.values(client_1.FuelType)),
    (0, express_validator_1.body)('vehicle.mileage').optional().isInt({ min: 0 }),
    (0, express_validator_1.body)('vehicle.vin').trim().optional({ values: 'falsy' }).isLength({ min: 17, max: 17 }),
], validate_1.validate, clients_controller_1.clientsController.create);
router.put('/:id', (0, auth_1.authorize)(...staffRoles), clients_controller_1.clientsController.update);
router.patch('/:id/archive', (0, auth_1.authorize)(client_1.Role.ADMIN), clients_controller_1.clientsController.archive);
exports.default = router;
//# sourceMappingURL=clients.routes.js.map