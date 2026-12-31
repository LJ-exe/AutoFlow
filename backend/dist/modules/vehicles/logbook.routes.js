"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Logbook route — accessible by QR code scan without full login,
 * but still requires a valid JWT (the QR code encodes the vehicleId,
 * authorization is verified against the user's role).
 */
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const client_1 = require("@prisma/client");
const database_1 = require("../../config/database");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const response_1 = require("../../utils/response");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
async function mechanicCanAccessVehicle(userId, vehicleId) {
    return database_1.prisma.vehicle.findFirst({
        where: {
            id: vehicleId,
            repairs: { some: { assignments: { some: { employee: { userId } } } } },
        },
        select: { id: true },
    });
}
// Get full logbook by vehicle ID (staff) or QR code (all)
router.get('/:vehicleId', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST, client_1.Role.MECHANIC, client_1.Role.CLIENT), async (req, res, next) => {
    try {
        const vehicleId = Number(req.params.vehicleId);
        const { user } = req;
        // If CLIENT role, verify ownership
        if (user.role === 'CLIENT') {
            const client = await database_1.prisma.client.findUnique({ where: { userId: user.userId } });
            const vehicle = await database_1.prisma.vehicle.findFirst({
                where: { id: vehicleId, clientId: client?.id },
            });
            if (!vehicle) {
                (0, response_1.sendError)(res, 'Accès non autorisé', 403);
                return;
            }
        }
        if (user.role === client_1.Role.MECHANIC && !(await mechanicCanAccessVehicle(user.userId, vehicleId))) {
            (0, response_1.sendError)(res, 'Accès non autorisé', 403);
            return;
        }
        const [vehicle, logs, reminders, repairs] = await Promise.all([
            database_1.prisma.vehicle.findUnique({
                where: { id: vehicleId },
                include: { client: { select: { firstName: true, lastName: true } } },
            }),
            database_1.prisma.maintenanceLog.findMany({
                where: { vehicleId },
                orderBy: { serviceDate: 'desc' },
            }),
            database_1.prisma.maintenanceReminder.findMany({
                where: { vehicleId, isSent: false },
                orderBy: { dueDate: 'asc' },
            }),
            database_1.prisma.repair.findMany({
                where: {
                    vehicleId,
                    status: 'COMPLETED',
                    ...(user.role === client_1.Role.MECHANIC
                        ? { assignments: { some: { employee: { userId: user.userId } } } }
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
        if (!vehicle) {
            (0, response_1.sendError)(res, 'Véhicule introuvable', 404);
            return;
        }
        (0, response_1.sendSuccess)(res, { vehicle, logs, reminders, repairs });
    }
    catch (err) {
        next(err);
    }
});
// Add maintenance log
router.post('/:vehicleId/logs', [
    (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST, client_1.Role.MECHANIC),
    (0, express_validator_1.body)('operation').trim().notEmpty(),
    (0, express_validator_1.body)('mileageAtService').isInt({ min: 0 }),
    (0, express_validator_1.body)('serviceDate').isISO8601(),
], validate_1.validate, async (req, res, next) => {
    try {
        if (req.user.role === client_1.Role.MECHANIC && !(await mechanicCanAccessVehicle(req.user.userId, Number(req.params.vehicleId)))) {
            (0, response_1.sendError)(res, 'Accès non autorisé', 403);
            return;
        }
        const log = await database_1.prisma.maintenanceLog.create({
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
        (0, response_1.sendSuccess)(res, log, 'Entrée ajoutée', 201);
    }
    catch (err) {
        next(err);
    }
});
// Add reminder
router.post('/:vehicleId/reminders', [
    (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST, client_1.Role.MECHANIC),
    (0, express_validator_1.body)('operation').trim().notEmpty(),
], validate_1.validate, async (req, res, next) => {
    try {
        if (req.user.role === client_1.Role.MECHANIC && !(await mechanicCanAccessVehicle(req.user.userId, Number(req.params.vehicleId)))) {
            (0, response_1.sendError)(res, 'Accès non autorisé', 403);
            return;
        }
        const reminder = await database_1.prisma.maintenanceReminder.create({
            data: {
                vehicleId: Number(req.params.vehicleId),
                operation: req.body.operation,
                dueMileage: req.body.dueMileage,
                dueDate: req.body.dueDate ? new Date(req.body.dueDate) : undefined,
            },
        });
        (0, response_1.sendSuccess)(res, reminder, 'Rappel ajouté', 201);
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=logbook.routes.js.map