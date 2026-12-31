"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const client_space_service_1 = require("./client-space.service");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const response_1 = require("../../utils/response");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate, (0, auth_1.authorize)(client_1.Role.CLIENT));
router.get('/dashboard', async (req, res, next) => {
    try {
        const data = await client_space_service_1.clientSpaceService.getDashboard(req.user.userId);
        (0, response_1.sendSuccess)(res, data);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Profil client introuvable', 404);
            return;
        }
        next(err);
    }
});
router.get('/vehicles', async (req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await client_space_service_1.clientSpaceService.getMyVehicles(req.user.userId));
    }
    catch (err) {
        next(err);
    }
});
router.get('/repairs', async (req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await client_space_service_1.clientSpaceService.getMyRepairs(req.user.userId));
    }
    catch (err) {
        next(err);
    }
});
router.get('/invoices', async (req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await client_space_service_1.clientSpaceService.getMyInvoices(req.user.userId));
    }
    catch (err) {
        next(err);
    }
});
router.post('/invoices/:invoiceId/simulate-payment', async (req, res, next) => {
    try {
        const result = await client_space_service_1.clientSpaceService.simulateInvoicePayment(req.user.userId, Number(req.params.invoiceId));
        (0, response_1.sendSuccess)(res, result, 'Paiement simulé enregistré');
    }
    catch (err) {
        if (err instanceof Error) {
            if (err.message === 'INVOICE_NOT_FOUND') {
                (0, response_1.sendError)(res, 'Facture introuvable', 404);
                return;
            }
            if (err.message === 'INVOICE_NOT_PAYABLE') {
                (0, response_1.sendError)(res, 'Cette facture ne peut pas être payée', 409);
                return;
            }
            if (err.message === 'INVOICE_PAYMENT_CONFLICT') {
                (0, response_1.sendError)(res, 'La facture a changé. Actualisez-la et réessayez.', 409);
                return;
            }
        }
        next(err);
    }
});
router.get('/appointments', async (req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await client_space_service_1.clientSpaceService.getMyAppointments(req.user.userId));
    }
    catch (err) {
        next(err);
    }
});
router.patch('/quotes/:quoteId/respond', [
    (0, express_validator_1.body)('accepted').isBoolean(),
], validate_1.validate, async (req, res, next) => {
    try {
        const result = await client_space_service_1.clientSpaceService.respondToQuote(req.user.userId, Number(req.params.quoteId), req.body.accepted);
        (0, response_1.sendSuccess)(res, result, req.body.accepted ? 'Devis accepté' : 'Devis refusé');
    }
    catch (err) {
        if (err instanceof Error) {
            if (err.message === 'QUOTE_NOT_FOUND') {
                (0, response_1.sendError)(res, 'Devis introuvable', 404);
                return;
            }
            if (err.message === 'FORBIDDEN') {
                (0, response_1.sendError)(res, 'Ce devis ne vous appartient pas', 403);
                return;
            }
        }
        next(err);
    }
});
router.get('/vehicles/:vehicleId/logbook', async (req, res, next) => {
    try {
        const logbook = await client_space_service_1.clientSpaceService.getMaintenanceLogbook(req.user.userId, Number(req.params.vehicleId));
        (0, response_1.sendSuccess)(res, logbook);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'FORBIDDEN') {
            (0, response_1.sendError)(res, 'Accès non autorisé', 403);
            return;
        }
        next(err);
    }
});
router.post('/reviews', [
    (0, express_validator_1.body)('rating').isInt({ min: 1, max: 5 }),
    (0, express_validator_1.body)('comment').optional().trim(),
], validate_1.validate, async (req, res, next) => {
    try {
        const review = await client_space_service_1.clientSpaceService.submitReview(req.user.userId, req.body.rating, req.body.comment);
        (0, response_1.sendSuccess)(res, review, 'Avis enregistré', 201);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'INVALID_RATING') {
            (0, response_1.sendError)(res, 'Note entre 1 et 5', 400);
            return;
        }
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=client-space.routes.js.map