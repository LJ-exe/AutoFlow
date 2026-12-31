"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const stock_service_1 = require("./stock.service");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const response_1 = require("../../utils/response");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
const stockRoles = [client_1.Role.ADMIN, client_1.Role.STOCK_MANAGER];
router.get('/categories', (0, auth_1.authorize)(...stockRoles), async (_req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await stock_service_1.stockService.getCategories());
    }
    catch (err) {
        next(err);
    }
});
router.post('/categories', (0, auth_1.authorize)(...stockRoles), async (req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await stock_service_1.stockService.createCategory(req.body.name), 'Catégorie créée', 201);
    }
    catch (err) {
        next(err);
    }
});
router.get('/', (0, auth_1.authorize)(...stockRoles, client_1.Role.MECHANIC), async (req, res, next) => {
    try {
        const { search, categoryId, lowStock, page, limit } = req.query;
        const result = await stock_service_1.stockService.findAll({
            search,
            categoryId: categoryId ? Number(categoryId) : undefined,
            lowStock: lowStock === 'true',
            page: page ? parseInt(page) : 1,
            limit: limit ? parseInt(limit) : 20,
        });
        (0, response_1.sendSuccess)(res, result.parts, undefined, 200, (0, response_1.paginate)(result.page, result.limit, result.total));
    }
    catch (err) {
        next(err);
    }
});
router.get('/low-stock', (0, auth_1.authorize)(...stockRoles), async (_req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await stock_service_1.stockService.findLowStock());
    }
    catch (err) {
        next(err);
    }
});
router.get('/:id', (0, auth_1.authorize)(...stockRoles, client_1.Role.MECHANIC), async (req, res, next) => {
    try {
        const part = await stock_service_1.stockService.findById(Number(req.params.id));
        (0, response_1.sendSuccess)(res, part);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Pièce introuvable', 404);
            return;
        }
        next(err);
    }
});
router.get('/:id/movements', (0, auth_1.authorize)(...stockRoles), async (req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await stock_service_1.stockService.getMovements(Number(req.params.id)));
    }
    catch (err) {
        next(err);
    }
});
router.post('/', (0, auth_1.authorize)(...stockRoles), [
    (0, express_validator_1.body)('reference').trim().notEmpty(),
    (0, express_validator_1.body)('name').trim().notEmpty(),
    (0, express_validator_1.body)('purchasePrice').isNumeric(),
    (0, express_validator_1.body)('salePrice').isNumeric(),
    (0, express_validator_1.body)('quantityInStock').optional().isInt({ min: 0 }),
], validate_1.validate, async (req, res, next) => {
    try {
        const part = await stock_service_1.stockService.create(req.body);
        (0, response_1.sendSuccess)(res, part, 'Pièce ajoutée', 201);
    }
    catch (err) {
        next(err);
    }
});
router.put('/:id', (0, auth_1.authorize)(...stockRoles), async (req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await stock_service_1.stockService.update(Number(req.params.id), req.body), 'Pièce mise à jour');
    }
    catch (err) {
        next(err);
    }
});
router.patch('/:id/archive', (0, auth_1.authorize)(...stockRoles), async (req, res, next) => {
    try {
        (0, response_1.sendSuccess)(res, await stock_service_1.stockService.archive(Number(req.params.id)), 'Pièce retirée du stock');
    }
    catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
            (0, response_1.sendError)(res, 'Pièce introuvable', 404);
            return;
        }
        next(err);
    }
});
router.post('/:id/adjust', (0, auth_1.authorize)(...stockRoles), [
    (0, express_validator_1.body)('quantity').isInt({ min: 1 }),
    (0, express_validator_1.body)('type').isIn(Object.values(client_1.StockMovementType)),
], validate_1.validate, async (req, res, next) => {
    try {
        const movement = await stock_service_1.stockService.adjustStock(Number(req.params.id), req.body.quantity, req.body.type, req.body.notes);
        (0, response_1.sendSuccess)(res, movement, 'Stock ajusté', 201);
    }
    catch (err) {
        if (err instanceof Error) {
            if (err.message === 'INSUFFICIENT_STOCK') {
                (0, response_1.sendError)(res, 'Stock insuffisant', 400);
                return;
            }
            if (err.message === 'NOT_FOUND') {
                (0, response_1.sendError)(res, 'Pièce introuvable', 404);
                return;
            }
        }
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=stock.routes.js.map