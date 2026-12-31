import { Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { vehiclesService } from './vehicles.service';
import { sendSuccess, sendError, paginate } from '../../utils/response';
import { AuthRequest } from '../../middleware/auth';

export const vehiclesController = {
  async findAll(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { clientId, search, page, limit } = req.query as Record<string, string>;
      const result = await vehiclesService.findAll({
        clientId: clientId ? Number(clientId) : undefined,
        search,
        page: page ? parseInt(page) : 1,
        limit: limit ? parseInt(limit) : 20,
        mechanicUserId: req.user?.role === Role.MECHANIC ? req.user.userId : undefined,
      });
      sendSuccess(res, result.vehicles, undefined, 200, paginate(result.page, result.limit, result.total));
    } catch (err) { next(err); }
  },

  async findByPlate(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const mechanicUserId = req.user?.role === Role.MECHANIC ? req.user.userId : undefined;
      const vehicle = await vehiclesService.findByPlate(req.params.plate.toUpperCase(), mechanicUserId);
      if (!vehicle) { sendError(res, 'Véhicule introuvable', 404); return; }
      sendSuccess(res, vehicle);
    } catch (err) { next(err); }
  },

  async findById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const mechanicUserId = req.user?.role === Role.MECHANIC ? req.user.userId : undefined;
      const vehicle = await vehiclesService.findById(Number(req.params.id), mechanicUserId);
      sendSuccess(res, vehicle);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Véhicule introuvable', 404); return; }
      next(err);
    }
  },

  async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const vehicle = await vehiclesService.create(req.body);
      sendSuccess(res, vehicle, 'Véhicule enregistré', 201);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'PLATE_EXISTS') { sendError(res, 'Cette immatriculation existe déjà', 409); return; }
      next(err);
    }
  },

  async update(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const vehicle = await vehiclesService.update(Number(req.params.id), req.body);
      sendSuccess(res, vehicle, 'Véhicule mis à jour');
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Véhicule introuvable', 404); return; }
      next(err);
    }
  },

  async archive(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await vehiclesService.archive(Number(req.params.id));
      sendSuccess(res, null, 'Véhicule archivé');
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Véhicule introuvable', 404); return; }
      next(err);
    }
  },

  async addMaintenanceLog(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const mechanicUserId = req.user?.role === Role.MECHANIC ? req.user.userId : undefined;
      const log = await vehiclesService.addMaintenanceLog(Number(req.params.id), req.body, mechanicUserId);
      sendSuccess(res, log, 'Entrée d\'entretien ajoutée', 201);
    } catch (err) {
      if (err instanceof Error && err.message === 'NOT_FOUND') { sendError(res, 'Véhicule introuvable', 404); return; }
      next(err);
    }
  },
};
