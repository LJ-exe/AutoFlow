"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const database_1 = require("../../config/database");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const response_1 = require("../../utils/response");
const client_1 = require("@prisma/client");
const employees_service_1 = require("./employees.service");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.post('/', (0, auth_1.authorize)(client_1.Role.ADMIN), [
    (0, express_validator_1.body)('email').trim().isEmail().normalizeEmail(),
    (0, express_validator_1.body)('firstName').trim().notEmpty().isLength({ max: 100 }),
    (0, express_validator_1.body)('lastName').trim().notEmpty().isLength({ max: 100 }),
    (0, express_validator_1.body)('phone').optional({ values: 'falsy' }).trim().isLength({ max: 20 }),
    (0, express_validator_1.body)('specialty').optional({ values: 'falsy' }).trim().isLength({ max: 100 }),
], validate_1.validate, async (req, res, next) => {
    try {
        const employee = await employees_service_1.employeesService.createMechanic(req.body);
        (0, response_1.sendSuccess)(res, employee, 'Compte mécanicien créé', 201);
    }
    catch (err) {
        if (err instanceof Error && err.message === 'EMAIL_TAKEN') {
            (0, response_1.sendError)(res, 'Cette adresse e-mail est déjà utilisée', 409);
            return;
        }
        next(err);
    }
});
router.get('/', (0, auth_1.authorize)(client_1.Role.ADMIN), async (req, res, next) => {
    try {
        const { search, page = '1', limit = '20' } = req.query;
        const pg = Math.max(1, parseInt(page));
        const lim = Math.min(100, parseInt(limit));
        const skip = (pg - 1) * lim;
        const where = {};
        if (search) {
            where.OR = [
                { firstName: { contains: search } },
                { lastName: { contains: search } },
                { specialty: { contains: search } },
            ];
        }
        const [employees, total] = await Promise.all([
            database_1.prisma.employee.findMany({
                where,
                skip,
                take: lim,
                include: {
                    user: { select: { email: true, role: true, isActive: true } },
                    _count: { select: { assignments: true } },
                },
                orderBy: { lastName: 'asc' },
            }),
            database_1.prisma.employee.count({ where }),
        ]);
        (0, response_1.sendSuccess)(res, employees, undefined, 200, (0, response_1.paginate)(pg, lim, total));
    }
    catch (err) {
        next(err);
    }
});
router.get('/:id', (0, auth_1.authorize)(client_1.Role.ADMIN, client_1.Role.MECHANIC), async (req, res, next) => {
    try {
        const employee = await database_1.prisma.employee.findUnique({
            where: { id: Number(req.params.id) },
            include: {
                user: { select: { email: true, role: true, isActive: true } },
                schedules: true,
                assignments: {
                    include: { repair: { select: { orderNumber: true, status: true } } },
                    take: 10,
                },
            },
        });
        if (!employee) {
            (0, response_1.sendError)(res, 'Employé introuvable', 404);
            return;
        }
        (0, response_1.sendSuccess)(res, employee);
    }
    catch (err) {
        next(err);
    }
});
router.put('/:id', (0, auth_1.authorize)(client_1.Role.ADMIN), async (req, res, next) => {
    try {
        const employee = await database_1.prisma.employee.update({
            where: { id: Number(req.params.id) },
            data: req.body,
        });
        (0, response_1.sendSuccess)(res, employee, 'Employé mis à jour');
    }
    catch (err) {
        next(err);
    }
});
router.patch('/:id/availability', (0, auth_1.authorize)(client_1.Role.ADMIN), async (req, res, next) => {
    try {
        const employee = await database_1.prisma.employee.update({
            where: { id: Number(req.params.id) },
            data: { isAvailable: req.body.isAvailable },
        });
        (0, response_1.sendSuccess)(res, employee, 'Disponibilité mise à jour');
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=employees.routes.js.map