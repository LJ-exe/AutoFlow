import { Response, NextFunction } from 'express';
import { clientsService } from './clients.service';
import { sendSuccess, sendError, paginate } from '../../utils/response';
import { AuthRequest } from '../../middleware/auth';

export const clientsController = {
  async findAll(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { search, page, limit } = req.query as Record<string, string>;
      const result = await clientsService.findAll({
        search,
        page: page ? parseInt(page) : 1,
        limit: limit ? parseInt(limit) : 20,
      });
      sendSuccess(res, result.clients, undefined, 200, paginate(result.page, result.limit, result.total));
    } catch (err) { next(err); }
  },

  async findById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const client = await clientsService.findById(Number(req.params.id));
      sendSuccess(res, client);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Client introuvable', 404); return; }
      next(err);
    }
  },

  async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const client = await clientsService.create(req.body);
      sendSuccess(res, client, 'Client créé avec succès', 201);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'VEHICLE_NOT_FOUND') {
        sendError(res, 'Véhicule introuvable ou archivé', 404);
        return;
      }
      if (err instanceof Error && err.message === 'VEHICLE_OPTIONS_CONFLICT') {
        sendError(res, 'Choisissez un véhicule existant ou un nouveau véhicule, pas les deux', 400);
        return;
      }
      if (err instanceof Error && err.message === 'PLATE_EXISTS') {
        sendError(res, 'Cette immatriculation est déjà enregistrée', 409);
        return;
      }
      if (err instanceof Error && err.message === 'VIN_EXISTS') {
        sendError(res, 'Ce VIN est déjà enregistré', 409);
        return;
      }
      next(err);
    }
  },

  async update(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const client = await clientsService.update(Number(req.params.id), req.body);
      sendSuccess(res, client, 'Client mis à jour');
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Client introuvable', 404); return; }
      next(err);
    }
  },

  async archive(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await clientsService.archive(Number(req.params.id));
      sendSuccess(res, null, 'Client archivé');
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Client introuvable', 404); return; }
      next(err);
    }
  },

  async getRepairHistory(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const history = await clientsService.getRepairHistory(Number(req.params.id));
      sendSuccess(res, history);
    } catch (err) { next(err); }
  },
};
