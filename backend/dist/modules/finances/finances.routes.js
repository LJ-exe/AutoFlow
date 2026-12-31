"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const finances_service_1 = require("./finances.service");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const response_1 = require("../../utils/response");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate, (0, auth_1.authorize)(client_1.Role.ADMIN));
// ─── Dépenses ───────────────────────────────────────────────
router.get('/expenses', async (req, res, next) => {
    try {
        const { category, from, to, page, limit } = req.query;
        const result = await finances_service_1.financesService.listExpenses({
            category: category,
            from, to,
            page: page ? parseInt(page) : 1,
            limit: limit ? parseInt(limit) : 20,
        });
        (0, response_1.sendSuccess)(res, result.expenses, undefined, 200, (0, response_1.paginate)(result.page, result.limit, result.total));
    }
    catch (err) {
        next(err);
    }
});
router.post('/expenses', [
    (0, express_validator_1.body)('category').isIn(Object.values(client_1.ExpenseCategory)),
    (0, express_validator_1.body)('description').trim().notEmpty(),
    (0, express_validator_1.body)('amount').isFloat({ gt: 0 }),
    (0, express_validator_1.body)('expenseDate').isISO8601(),
], validate_1.validate, async (req, res, next) => {
    try {
        const expense = await finances_service_1.financesService.createExpense(req.body);
        (0, response_1.sendSuccess)(res, expense, 'Dépense enregistrée', 201);
    }
    catch (err) {
        next(err);
    }
});
router.get('/recurring-expenses', async (_req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await finances_service_1.financesService.listRecurringExpenses());
    }
    catch (err) {
        next(err);
    }
});
router.post('/recurring-expenses', [
    (0, express_validator_1.body)('category').isIn(Object.values(client_1.ExpenseCategory)),
    (0, express_validator_1.body)('description').trim().notEmpty(),
    (0, express_validator_1.body)('amount').isFloat({ gt: 0 }),
    (0, express_validator_1.body)('startsOn').isISO8601(),
], validate_1.validate, async (req, res, next) => {
    try {
        const rule = await finances_service_1.financesService.createRecurringExpense(req.body);
        (0, response_1.sendSuccess)(res, rule, 'Charge récurrente enregistrée', 201);
    }
    catch (err) {
        next(err);
    }
});
router.patch('/recurring-expenses/:id/active', [
    (0, express_validator_1.param)('id').isInt({ min: 1 }),
    (0, express_validator_1.body)('isActive').isBoolean(),
], validate_1.validate, async (req, res, next) => {
    try {
        const rule = await finances_service_1.financesService.setRecurringExpenseActive(Number(req.params.id), req.body.isActive);
        (0, response_1.sendSuccess)(res, rule, req.body.isActive ? 'Charge récurrente activée' : 'Charge récurrente suspendue');
    }
    catch (err) {
        next(err);
    }
});
// ─── Rapports ───────────────────────────────────────────────
router.get('/report/monthly', [
    (0, express_validator_1.query)('year').isInt({ min: 2020, max: 2100 }),
    (0, express_validator_1.query)('month').isInt({ min: 1, max: 12 }),
], validate_1.validate, async (req, res, next) => {
    try {
        const { year, month } = req.query;
        const report = await finances_service_1.financesService.getMonthlyReport(parseInt(year), parseInt(month));
        (0, response_1.sendSuccess)(res, report);
    }
    catch (err) {
        next(err);
    }
});
router.get('/report/annual', [
    (0, express_validator_1.query)('year').isInt({ min: 2020, max: 2100 }),
], validate_1.validate, async (req, res, next) => {
    try {
        const { year } = req.query;
        const report = await finances_service_1.financesService.getAnnualReport(parseInt(year));
        (0, response_1.sendSuccess)(res, report);
    }
    catch (err) {
        next(err);
    }
});
// ─── Créances & dettes ──────────────────────────────────────
router.get('/receivables', async (_req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await finances_service_1.financesService.getClientReceivables());
    }
    catch (err) {
        next(err);
    }
});
router.get('/debts', async (_req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await finances_service_1.financesService.getSupplierDebts());
    }
    catch (err) {
        next(err);
    }
});
router.post('/debts/:orderId/payments', [
    (0, express_validator_1.param)('orderId').isInt({ min: 1 }),
    (0, express_validator_1.body)('amount').isFloat({ gt: 0 }),
    (0, express_validator_1.body)('mode').isIn(Object.values(client_1.PaymentMode)),
    (0, express_validator_1.body)('reference').optional({ values: 'falsy' }).trim().isLength({ max: 100 }),
    (0, express_validator_1.body)('notes').optional({ values: 'falsy' }).trim().isLength({ max: 255 }),
], validate_1.validate, async (req, res, next) => {
    try {
        const payment = await finances_service_1.financesService.recordSupplierPayment(Number(req.params.orderId), req.body);
        (0, response_1.sendSuccess)(res, payment, 'Paiement fournisseur enregistré et ajouté aux dépenses', 201);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'PURCHASE_ORDER_NOT_FOUND') {
            (0, response_1.sendError)(res, 'Bon de commande introuvable', 404);
            return;
        }
        if (err instanceof Error && err.message === 'PURCHASE_ORDER_NOT_PAYABLE') {
            (0, response_1.sendError)(res, 'Cette commande ne peut pas encore être payée', 400);
            return;
        }
        if (err instanceof Error && err.message === 'INVALID_SUPPLIER_PAYMENT') {
            (0, response_1.sendError)(res, 'Le montant dépasse le solde fournisseur ou est invalide', 400);
            return;
        }
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=finances.routes.js.map