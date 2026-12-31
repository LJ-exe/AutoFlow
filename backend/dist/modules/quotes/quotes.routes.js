"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const quotes_service_1 = require("./quotes.service");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const response_1 = require("../../utils/response");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST), async (req, res, next) => {
    try {
        const { repairId, status, page, limit } = req.query;
        const result = await quotes_service_1.quotesService.findAll({
            repairId: repairId ? Number(repairId) : undefined,
            status: status,
            page: page ? parseInt(page) : 1,
            limit: limit ? parseInt(limit) : 20,
        });
        (0, response_1.sendSuccess)(res, result.quotes, undefined, 200, (0, response_1.paginate)(result.page, result.limit, result.total));
    }
    catch (err) {
        next(err);
    }
});
router.get('/:id', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST, client_1.Role.CLIENT), async (req, res, next) => {
    try {
        const quote = await quotes_service_1.quotesService.findById(Number(req.params.id));
        (0, response_1.sendSuccess)(res, quote);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Devis introuvable', 404);
            return;
        }
        next(err);
    }
});
router.post('/', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST), [(0, express_validator_1.body)('repairId').isInt()], validate_1.validate, async (req, res, next) => {
    try {
        const quote = await quotes_service_1.quotesService.create(req.body.repairId);
        (0, response_1.sendSuccess)(res, quote, 'Devis créé', 201);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'ALREADY_EXISTS') {
            (0, response_1.sendError)(res, 'Un devis existe déjà pour cette réparation', 409);
            return;
        }
        next(err);
    }
});
router.post('/:id/lines', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST), [
    (0, express_validator_1.body)('description').trim().notEmpty(),
    (0, express_validator_1.body)('quantity').isNumeric(),
    (0, express_validator_1.body)('unitPrice').isNumeric(),
], validate_1.validate, async (req, res, next) => {
    try {
        const line = await quotes_service_1.quotesService.addLine(Number(req.params.id), req.body);
        (0, response_1.sendSuccess)(res, line, 'Ligne ajoutée', 201);
    }
    catch (err) {
        next(err);
    }
});
router.delete('/lines/:lineId', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST), async (req, res, next) => {
    try {
        await quotes_service_1.quotesService.removeLine(Number(req.params.lineId));
        (0, response_1.sendSuccess)(res, null, 'Ligne supprimée');
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Ligne introuvable', 404);
            return;
        }
        next(err);
    }
});
router.patch('/:id/send', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST), async (req, res, next) => {
    try {
        const quote = await quotes_service_1.quotesService.send(Number(req.params.id));
        (0, response_1.sendSuccess)(res, quote, 'Devis envoyé');
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Devis introuvable', 404);
            return;
        }
        next(err);
    }
});
router.patch('/:id/respond', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST, client_1.Role.CLIENT), [
    (0, express_validator_1.body)('accepted').isBoolean(),
], validate_1.validate, async (req, res, next) => {
    try {
        const result = await quotes_service_1.quotesService.respond(Number(req.params.id), req.body.accepted);
        const msg = result.accepted ? 'Devis accepté — réparation démarrée' : 'Devis refusé';
        (0, response_1.sendSuccess)(res, result, msg);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Devis introuvable', 404);
            return;
        }
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=quotes.routes.js.map