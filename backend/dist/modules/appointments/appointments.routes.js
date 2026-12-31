"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const appointments_service_1 = require("./appointments.service");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const response_1 = require("../../utils/response");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST, client_1.Role.MECHANIC), async (req, res, next) => {
    try {
        const { date, employeeId, clientId, status, page, limit } = req.query;
        const result = await appointments_service_1.appointmentsService.findAll({
            date,
            employeeId: employeeId ? Number(employeeId) : undefined,
            clientId: clientId ? Number(clientId) : undefined,
            status: status,
            page: page ? parseInt(page) : 1,
            limit: limit ? parseInt(limit) : 20,
        });
        (0, response_1.sendSuccess)(res, result.appointments, undefined, 200, (0, response_1.paginate)(result.page, result.limit, result.total));
    }
    catch (err) {
        next(err);
    }
});
router.get('/:id', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST, client_1.Role.MECHANIC), async (req, res, next) => {
    try {
        const appt = await appointments_service_1.appointmentsService.findById(Number(req.params.id));
        (0, response_1.sendSuccess)(res, appt);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Rendez-vous introuvable', 404);
            return;
        }
        next(err);
    }
});
router.post('/', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST, client_1.Role.CLIENT), [
    (0, express_validator_1.body)('clientId').isInt(),
    (0, express_validator_1.body)('vehicleId').isInt(),
    (0, express_validator_1.body)('appointmentDate').isISO8601(),
    (0, express_validator_1.body)('interventionType').trim().notEmpty(),
], validate_1.validate, async (req, res, next) => {
    try {
        const appt = await appointments_service_1.appointmentsService.create(req.body);
        (0, response_1.sendSuccess)(res, appt, 'Rendez-vous créé', 201);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'CONFLICT') {
            (0, response_1.sendError)(res, 'Ce créneau est déjà réservé', 409);
            return;
        }
        next(err);
    }
});
router.put('/:id', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST), async (req, res, next) => {
    try {
        const appt = await appointments_service_1.appointmentsService.update(Number(req.params.id), req.body);
        (0, response_1.sendSuccess)(res, appt, 'Rendez-vous mis à jour');
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Rendez-vous introuvable', 404);
            return;
        }
        next(err);
    }
});
router.patch('/:id/cancel', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST, client_1.Role.CLIENT), async (req, res, next) => {
    try {
        const appt = await appointments_service_1.appointmentsService.cancel(Number(req.params.id), req.body.reason);
        (0, response_1.sendSuccess)(res, appt, 'Rendez-vous annulé');
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Rendez-vous introuvable', 404);
            return;
        }
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=appointments.routes.js.map