"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.vehiclesController = void 0;
const client_1 = require("@prisma/client");
const vehicles_service_1 = require("./vehicles.service");
const response_1 = require("../../utils/response");
exports.vehiclesController = {
    async findAll(req, res, next) {
        try {
            const { clientId, search, page, limit } = req.query;
            const result = await vehicles_service_1.vehiclesService.findAll({
                clientId: clientId ? Number(clientId) : undefined,
                search,
                page: page ? parseInt(page) : 1,
                limit: limit ? parseInt(limit) : 20,
                mechanicUserId: req.user?.role === client_1.Role.MECHANIC ? req.user.userId : undefined,
            });
            (0, response_1.sendSuccess)(res, result.vehicles, undefined, 200, (0, response_1.paginate)(result.page, result.limit, result.total));
        }
        catch (err) {
            next(err);
        }
    },
    async findByPlate(req, res, next) {
        try {
            const mechanicUserId = req.user?.role === client_1.Role.MECHANIC ? req.user.userId : undefined;
            const vehicle = await vehicles_service_1.vehiclesService.findByPlate(req.params.plate.toUpperCase(), mechanicUserId);
            if (!vehicle) {
                (0, response_1.sendError)(res, 'Véhicule introuvable', 404);
                return;
            }
            (0, response_1.sendSuccess)(res, vehicle);
        }
        catch (err) {
            next(err);
        }
    },
    async findById(req, res, next) {
        try {
            const mechanicUserId = req.user?.role === client_1.Role.MECHANIC ? req.user.userId : undefined;
            const vehicle = await vehicles_service_1.vehiclesService.findById(Number(req.params.id), mechanicUserId);
            (0, response_1.sendSuccess)(res, vehicle);
        }
        catch (err) {
            if (err instanceof Error && err.message === 'NOT_FOUND') {
                (0, response_1.sendError)(res, 'Véhicule introuvable', 404);
                return;
            }
            next(err);
        }
    },
    async create(req, res, next) {
        try {
            const vehicle = await vehicles_service_1.vehiclesService.create(req.body);
            (0, response_1.sendSuccess)(res, vehicle, 'Véhicule enregistré', 201);
        }
        catch (err) {
            if (err instanceof Error && err.message === 'PLATE_EXISTS') {
                (0, response_1.sendError)(res, 'Cette immatriculation existe déjà', 409);
                return;
            }
            next(err);
        }
    },
    async update(req, res, next) {
        try {
            const vehicle = await vehicles_service_1.vehiclesService.update(Number(req.params.id), req.body);
            (0, response_1.sendSuccess)(res, vehicle, 'Véhicule mis à jour');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'NOT_FOUND') {
                (0, response_1.sendError)(res, 'Véhicule introuvable', 404);
                return;
            }
            next(err);
        }
    },
    async archive(req, res, next) {
        try {
            await vehicles_service_1.vehiclesService.archive(Number(req.params.id));
            (0, response_1.sendSuccess)(res, null, 'Véhicule archivé');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'NOT_FOUND') {
                (0, response_1.sendError)(res, 'Véhicule introuvable', 404);
                return;
            }
            next(err);
        }
    },
    async addMaintenanceLog(req, res, next) {
        try {
            const mechanicUserId = req.user?.role === client_1.Role.MECHANIC ? req.user.userId : undefined;
            const log = await vehicles_service_1.vehiclesService.addMaintenanceLog(Number(req.params.id), req.body, mechanicUserId);
            (0, response_1.sendSuccess)(res, log, 'Entrée d\'entretien ajoutée', 201);
        }
        catch (err) {
            if (err instanceof Error && err.message === 'NOT_FOUND') {
                (0, response_1.sendError)(res, 'Véhicule introuvable', 404);
                return;
            }
            next(err);
        }
    },
};
//# sourceMappingURL=vehicles.controller.js.map