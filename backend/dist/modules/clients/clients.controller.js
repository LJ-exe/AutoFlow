"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clientsController = void 0;
const clients_service_1 = require("./clients.service");
const response_1 = require("../../utils/response");
exports.clientsController = {
    async findAll(req, res, next) {
        try {
            const { search, page, limit } = req.query;
            const result = await clients_service_1.clientsService.findAll({
                search,
                page: page ? parseInt(page) : 1,
                limit: limit ? parseInt(limit) : 20,
            });
            (0, response_1.sendSuccess)(res, result.clients, undefined, 200, (0, response_1.paginate)(result.page, result.limit, result.total));
        }
        catch (err) {
            next(err);
        }
    },
    async findById(req, res, next) {
        try {
            const client = await clients_service_1.clientsService.findById(Number(req.params.id));
            (0, response_1.sendSuccess)(res, client);
        }
        catch (err) {
            if (err instanceof Error && err.message === 'NOT_FOUND') {
                (0, response_1.sendError)(res, 'Client introuvable', 404);
                return;
            }
            next(err);
        }
    },
    async create(req, res, next) {
        try {
            const client = await clients_service_1.clientsService.create(req.body);
            (0, response_1.sendSuccess)(res, client, 'Client créé avec succès', 201);
        }
        catch (err) {
            if (err instanceof Error && err.message === 'VEHICLE_NOT_FOUND') {
                (0, response_1.sendError)(res, 'Véhicule introuvable ou archivé', 404);
                return;
            }
            if (err instanceof Error && err.message === 'VEHICLE_OPTIONS_CONFLICT') {
                (0, response_1.sendError)(res, 'Choisissez un véhicule existant ou un nouveau véhicule, pas les deux', 400);
                return;
            }
            if (err instanceof Error && err.message === 'PLATE_EXISTS') {
                (0, response_1.sendError)(res, 'Cette immatriculation est déjà enregistrée', 409);
                return;
            }
            if (err instanceof Error && err.message === 'VIN_EXISTS') {
                (0, response_1.sendError)(res, 'Ce VIN est déjà enregistré', 409);
                return;
            }
            next(err);
        }
    },
    async update(req, res, next) {
        try {
            const client = await clients_service_1.clientsService.update(Number(req.params.id), req.body);
            (0, response_1.sendSuccess)(res, client, 'Client mis à jour');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'NOT_FOUND') {
                (0, response_1.sendError)(res, 'Client introuvable', 404);
                return;
            }
            next(err);
        }
    },
    async archive(req, res, next) {
        try {
            await clients_service_1.clientsService.archive(Number(req.params.id));
            (0, response_1.sendSuccess)(res, null, 'Client archivé');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'NOT_FOUND') {
                (0, response_1.sendError)(res, 'Client introuvable', 404);
                return;
            }
            next(err);
        }
    },
    async getRepairHistory(req, res, next) {
        try {
            const history = await clients_service_1.clientsService.getRepairHistory(Number(req.params.id));
            (0, response_1.sendSuccess)(res, history);
        }
        catch (err) {
            next(err);
        }
    },
};
//# sourceMappingURL=clients.controller.js.map