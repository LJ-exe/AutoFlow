"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const database_1 = require("../../config/database");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const response_1 = require("../../utils/response");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
const mechAdmin = [client_1.Role.ADMIN, client_1.Role.MECHANIC, client_1.Role.RECEPTIONIST];
router.get('/', (0, auth_1.authorize)(...mechAdmin), async (req, res, next) => {
    try {
        const { vehicleId } = req.query;
        const diagnostics = await database_1.prisma.diagnostic.findMany({
            where: vehicleId ? { vehicleId: Number(vehicleId) } : {},
            include: {
                vehicle: { select: { licensePlate: true, brand: true, model: true } },
                recommendedParts: { include: { part: { select: { name: true } } } },
            },
            orderBy: { diagnosticDate: 'desc' },
        });
        (0, response_1.sendSuccess)(res, diagnostics);
    }
    catch (err) {
        next(err);
    }
});
router.get('/:id', (0, auth_1.authorize)(...mechAdmin), async (req, res, next) => {
    try {
        const d = await database_1.prisma.diagnostic.findUnique({
            where: { id: Number(req.params.id) },
            include: {
                vehicle: { include: { client: { select: { firstName: true, lastName: true } } } },
                recommendedParts: { include: { part: true } },
                photos: true,
            },
        });
        if (!d) {
            (0, response_1.sendError)(res, 'Diagnostic introuvable', 404);
            return;
        }
        (0, response_1.sendSuccess)(res, d);
    }
    catch (err) {
        next(err);
    }
});
router.post('/', (0, auth_1.authorize)(...mechAdmin), [
    (0, express_validator_1.body)('vehicleId').isInt(),
    (0, express_validator_1.body)('reportedSymptoms').trim().notEmpty(),
], validate_1.validate, async (req, res, next) => {
    try {
        const diagnostic = await database_1.prisma.diagnostic.create({
            data: {
                vehicleId: req.body.vehicleId,
                repairId: req.body.repairId,
                reportedSymptoms: req.body.reportedSymptoms,
                observedProblems: req.body.observedProblems,
                obdCodes: req.body.obdCodes,
                observations: req.body.observations,
                estimatedCost: req.body.estimatedCost,
                estimatedDuration: req.body.estimatedDuration,
            },
        });
        (0, response_1.sendSuccess)(res, diagnostic, 'Diagnostic créé', 201);
    }
    catch (err) {
        next(err);
    }
});
router.put('/:id', (0, auth_1.authorize)(...mechAdmin), async (req, res, next) => {
    try {
        const d = await database_1.prisma.diagnostic.update({
            where: { id: Number(req.params.id) },
            data: req.body,
        });
        (0, response_1.sendSuccess)(res, d, 'Diagnostic mis à jour');
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/parts', (0, auth_1.authorize)(...mechAdmin), [
    (0, express_validator_1.body)('partName').trim().notEmpty(),
    (0, express_validator_1.body)('quantity').isInt({ min: 1 }),
], validate_1.validate, async (req, res, next) => {
    try {
        const part = await database_1.prisma.diagnosticPart.create({
            data: {
                diagnosticId: Number(req.params.id),
                partId: req.body.partId,
                partName: req.body.partName,
                quantity: req.body.quantity,
                estimatedPrice: req.body.estimatedPrice,
            },
        });
        (0, response_1.sendSuccess)(res, part, 'Pièce recommandée ajoutée', 201);
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=diagnostics.routes.js.map