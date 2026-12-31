"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const vehicles_controller_1 = require("./vehicles.controller");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
const staffRoles = [client_1.Role.ADMIN, client_1.Role.RECEPTIONIST, client_1.Role.MECHANIC];
router.use(auth_1.authenticate);
router.get('/', (0, auth_1.authorize)(...staffRoles), vehicles_controller_1.vehiclesController.findAll);
router.get('/plate/:plate', (0, auth_1.authorize)(...staffRoles), vehicles_controller_1.vehiclesController.findByPlate);
router.get('/:id', (0, auth_1.authorize)(...staffRoles), vehicles_controller_1.vehiclesController.findById);
router.post('/', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST), [
    (0, express_validator_1.body)('clientId').isInt(),
    (0, express_validator_1.body)('licensePlate').trim().notEmpty(),
    (0, express_validator_1.body)('brand').trim().notEmpty(),
    (0, express_validator_1.body)('model').trim().notEmpty(),
    (0, express_validator_1.body)('year').isInt({ min: 1900, max: 2100 }),
], validate_1.validate, vehicles_controller_1.vehiclesController.create);
router.put('/:id', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST), vehicles_controller_1.vehiclesController.update);
router.patch('/:id/archive', (0, auth_1.authorize)(client_1.Role.ADMIN), vehicles_controller_1.vehiclesController.archive);
router.post('/:id/maintenance-logs', (0, auth_1.authorize)(...staffRoles), vehicles_controller_1.vehiclesController.addMaintenanceLog);
exports.default = router;
//# sourceMappingURL=vehicles.routes.js.map