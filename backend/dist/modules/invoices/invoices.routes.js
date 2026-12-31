"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const invoices_service_1 = require("./invoices.service");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const response_1 = require("../../utils/response");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST), async (req, res, next) => {
    try {
        const { clientId, status, page, limit } = req.query;
        const result = await invoices_service_1.invoicesService.findAll({
            clientId: clientId ? Number(clientId) : undefined,
            status: status,
            page: page ? parseInt(page) : 1,
            limit: limit ? parseInt(limit) : 20,
        });
        (0, response_1.sendSuccess)(res, result.invoices, undefined, 200, (0, response_1.paginate)(result.page, result.limit, result.total));
    }
    catch (err) {
        next(err);
    }
});
router.get('/:id', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST, client_1.Role.CLIENT), async (req, res, next) => {
    try {
        const invoice = await invoices_service_1.invoicesService.findById(Number(req.params.id));
        (0, response_1.sendSuccess)(res, invoice);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Facture introuvable', 404);
            return;
        }
        next(err);
    }
});
router.post('/generate', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST), [
    (0, express_validator_1.body)('repairId').isInt(),
], validate_1.validate, async (req, res, next) => {
    try {
        const invoice = await invoices_service_1.invoicesService.generateFromRepair(req.body.repairId);
        (0, response_1.sendSuccess)(res, invoice, 'Facture générée', 201);
    }
    catch (err) {
        if (err instanceof Error) {
            if (err.message === 'REPAIR_NOT_FOUND') {
                (0, response_1.sendError)(res, 'Réparation introuvable', 404);
                return;
            }
            if (err.message === 'REPAIR_NOT_COMPLETED') {
                (0, response_1.sendError)(res, 'Terminez et validez la réparation avant de générer la facture', 400);
                return;
            }
            if (err.message === 'ALREADY_EXISTS') {
                (0, response_1.sendError)(res, 'Une facture existe déjà pour cette réparation', 409);
                return;
            }
        }
        next(err);
    }
});
router.post('/:id/payments', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.RECEPTIONIST), [
    (0, express_validator_1.body)('amount').isNumeric({ no_symbols: false }),
    (0, express_validator_1.body)('mode').isIn(Object.values(client_1.PaymentMode)),
], validate_1.validate, async (req, res, next) => {
    try {
        const payment = await invoices_service_1.invoicesService.recordPayment(Number(req.params.id), req.body);
        (0, response_1.sendSuccess)(res, payment, 'Paiement enregistré', 201);
    }
    catch (err) {
        if (err instanceof Error) {
            if (err.message === 'NOT_FOUND') {
                (0, response_1.sendError)(res, 'Facture introuvable', 404);
                return;
            }
            if (err.message === 'OVERPAYMENT') {
                (0, response_1.sendError)(res, 'Le montant dépasse le solde restant', 400);
                return;
            }
        }
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=invoices.routes.js.map