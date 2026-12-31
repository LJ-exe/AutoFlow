import { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service';
import { sendSuccess, sendError } from '../../utils/response';
import { AuthRequest } from '../../middleware/auth';

export const authController = {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.register(req.body);
      sendSuccess(res, result, 'Compte créé avec succès', 201);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'EMAIL_TAKEN') {
        sendError(res, 'Cette adresse email est déjà utilisée', 409);
        return;
      }
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.login(req.body);
      sendSuccess(res, result, 'Connexion réussie');
    } catch (err: unknown) {
      if (err instanceof Error) {
        if (err.message === 'INVALID_CREDENTIALS') {
          sendError(res, 'Email ou mot de passe incorrect', 401);
          return;
        }
        if (err.message === 'ACCOUNT_DISABLED') {
          sendError(res, 'Compte désactivé, contactez l\'administrateur', 403);
          return;
        }
      }
      next(err);
    }
  },

  async getProfile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const user = await authService.getProfile(req.user!.userId);
      sendSuccess(res, user);
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const user = await authService.updateProfile(req.user!.userId, req.body);
      sendSuccess(res, user, 'Profil mis à jour');
    } catch (err) {
      next(err);
    }
  },

  async changePassword(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { currentPassword, newPassword } = req.body;
      await authService.changePassword(req.user!.userId, currentPassword, newPassword);
      sendSuccess(res, null, 'Mot de passe modifié avec succès');
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'INVALID_PASSWORD') {
        sendError(res, 'Mot de passe actuel incorrect', 400);
        return;
      }
      next(err);
    }
  },
};
