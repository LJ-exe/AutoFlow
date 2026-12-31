"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const repairs_service_1 = require("./repairs.service");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const response_1 = require("../../utils/response");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
const mechAdmin = [client_1.Role.ADMIN, client_1.Role.MECHANIC];
router.get('/', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST, client_1.Role.MECHANIC), async (req, res, next) => {
    try {
        const { status, vehicleId, page, limit } = req.query;
        const result = await repairs_service_1.repairsService.findAll({
            status: status,
            vehicleId: vehicleId ? Number(vehicleId) : undefined,
            page: page ? parseInt(page) : 1,
            limit: limit ? parseInt(limit) : 20,
            mechanicUserId: req.user?.role === client_1.Role.MECHANIC ? req.user.userId : undefined,
        });
        (0, response_1.sendSuccess)(res, result.repairs, undefined, 200, (0, response_1.paginate)(result.page, result.limit, result.total));
    }
    catch (err) {
        next(err);
    }
});
router.get('/mechanics', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST), async (_req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await repairs_service_1.repairsService.findAssignableMechanics());
    }
    catch (err) {
        next(err);
    }
});
router.get('/:id', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST, client_1.Role.MECHANIC), async (req, res, next) => {
    try {
        const mechanicUserId = req.user?.role === client_1.Role.MECHANIC ? req.user.userId : undefined;
        const repair = await repairs_service_1.repairsService.findById(Number(req.params.id), mechanicUserId);
        (0, response_1.sendSuccess)(res, repair);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Réparation introuvable', 404);
            return;
        }
        next(err);
    }
});
router.post('/', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST), [
    (0, express_validator_1.body)('vehicleId').isInt({ min: 1 }),
    (0, express_validator_1.body)('employeeId').isInt({ min: 1 }),
    (0, express_validator_1.body)('priority').optional().isIn(Object.values(client_1.Priority)),
    (0, express_validator_1.body)('laborCostTotal').optional().isFloat({ min: 0 }),
    (0, express_validator_1.body)('parts').optional().isArray(),
    (0, express_validator_1.body)('parts.*.partId').if((0, express_validator_1.body)('parts').exists()).isInt({ min: 1 }),
    (0, express_validator_1.body)('parts.*.quantity').if((0, express_validator_1.body)('parts').exists()).isInt({ min: 1 }),
], validate_1.validate, async (req, res, next) => {
    try {
        const repair = await repairs_service_1.repairsService.create(req.body);
        (0, response_1.sendSuccess)(res, repair, 'Ordre de réparation créé', 201);
    }
    catch (err) {
        if (err instanceof Error) {
            if (err.message === 'VEHICLE_NOT_FOUND') {
                (0, response_1.sendError)(res, 'Véhicule introuvable', 404);
                return;
            }
            if (err.message === 'MECHANIC_NOT_AVAILABLE') {
                (0, response_1.sendError)(res, 'Le mécanicien sélectionné n’est plus disponible. Actualisez la liste et réessayez.', 400);
                return;
            }
            if (err.message === 'PART_NOT_FOUND') {
                (0, response_1.sendError)(res, 'Une pièce sélectionnée est introuvable ou archivée', 404);
                return;
            }
            if (err.message === 'INSUFFICIENT_STOCK') {
                (0, response_1.sendError)(res, 'Stock insuffisant pour une des pièces sélectionnées', 400);
                return;
            }
            if (err.message === 'INVALID_REPAIR_TOTAL' || err.message === 'INVALID_PART_QUANTITY') {
                (0, response_1.sendError)(res, 'Ajoutez une pièce ou un coût de main-d’œuvre valide', 400);
                return;
            }
        }
        next(err);
    }
});
router.patch('/:id/status', (0, auth_1.authorize)(...mechAdmin), [
    (0, express_validator_1.body)('status').isIn(Object.values(client_1.RepairStatus)),
], validate_1.validate, async (req, res, next) => {
    try {
        const mechanicUserId = req.user?.role === client_1.Role.MECHANIC ? req.user.userId : undefined;
        const repair = await repairs_service_1.repairsService.updateStatus(Number(req.params.id), req.body.status, mechanicUserId);
        (0, response_1.sendSuccess)(res, repair, 'Statut mis à jour');
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Réparation introuvable', 404);
            return;
        }
        if (err instanceof Error && err.message === 'INVALID_REPAIR_TOTAL') {
            (0, response_1.sendError)(res, 'Ajoutez des pièces ou un coût de main-d’œuvre avant de valider la réparation', 400);
            return;
        }
        if (err instanceof Error && err.message === 'REPAIR_NOT_VALIDATED') {
            (0, response_1.sendError)(res, 'La réparation doit être validée et facturée avant sa livraison', 400);
            return;
        }
        next(err);
    }
});
router.post('/:id/assignments', (0, auth_1.authorize)(client_1.Role.ADMIN), [
    (0, express_validator_1.body)('employeeId').isInt(),
], validate_1.validate, async (req, res, next) => {
    try {
        const assignment = await repairs_service_1.repairsService.assignEmployee(Number(req.params.id), req.body);
        (0, response_1.sendSuccess)(res, assignment, 'Mécanicien affecté', 201);
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/tasks', (0, auth_1.authorize)(...mechAdmin), [
    (0, express_validator_1.body)('title').trim().notEmpty(),
], validate_1.validate, async (req, res, next) => {
    try {
        const mechanicUserId = req.user?.role === client_1.Role.MECHANIC ? req.user.userId : undefined;
        const task = await repairs_service_1.repairsService.addTask(Number(req.params.id), req.body, mechanicUserId);
        (0, response_1.sendSuccess)(res, task, 'Tâche ajoutée', 201);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Réparation introuvable', 404);
            return;
        }
        next(err);
    }
});
router.patch('/tasks/:taskId', (0, auth_1.authorize)(...mechAdmin), async (req, res, next) => {
    try {
        const mechanicUserId = req.user?.role === client_1.Role.MECHANIC ? req.user.userId : undefined;
        const task = await repairs_service_1.repairsService.updateTask(Number(req.params.taskId), req.body, mechanicUserId);
        (0, response_1.sendSuccess)(res, task, 'Tâche mise à jour');
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Tâche introuvable', 404);
            return;
        }
        next(err);
    }
});
router.post('/:id/parts', (0, auth_1.authorize)(...mechAdmin), [
    (0, express_validator_1.body)('partId').isInt(),
    (0, express_validator_1.body)('quantity').isInt({ min: 1 }),
], validate_1.validate, async (req, res, next) => {
    try {
        const mechanicUserId = req.user?.role === client_1.Role.MECHANIC ? req.user.userId : undefined;
        const result = await repairs_service_1.repairsService.addUsedPart(Number(req.params.id), req.body.partId, req.body.quantity, mechanicUserId);
        if (result.isLowStock) {
            (0, response_1.sendSuccess)(res, { ...result, warning: `Stock faible pour ${result.partName}: ${result.newQty} restant(s)` }, 'Pièce enregistrée — alerte stock', 201);
        }
        else {
            (0, response_1.sendSuccess)(res, result, 'Pièce ajoutée à la réparation', 201);
        }
    }
    catch (err) {
        if (err instanceof Error) {
            if (err.message === 'NOT_FOUND') {
                (0, response_1.sendError)(res, 'Réparation introuvable', 404);
                return;
            }
            if (err.message === 'PART_NOT_FOUND') {
                (0, response_1.sendError)(res, 'Pièce introuvable', 404);
                return;
            }
            if (err.message === 'INSUFFICIENT_STOCK') {
                (0, response_1.sendError)(res, 'Stock insuffisant', 400);
                return;
            }
        }
        next(err);
    }
});
router.patch('/assignments/:assignmentId/hours', (0, auth_1.authorize)(...mechAdmin), [
    (0, express_validator_1.body)('hoursWorked').isNumeric(),
], validate_1.validate, async (req, res, next) => {
    try {
        const mechanicUserId = req.user?.role === client_1.Role.MECHANIC ? req.user.userId : undefined;
        const assignment = await repairs_service_1.repairsService.updateHours(Number(req.params.assignmentId), req.body.hoursWorked, mechanicUserId);
        (0, response_1.sendSuccess)(res, assignment, 'Heures mises à jour');
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Affectation introuvable', 404);
            return;
        }
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=repairs.routes.js.map