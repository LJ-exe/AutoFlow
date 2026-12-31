import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { jwtConfig } from '../config/jwt';
import { sendError } from '../utils/response';
import { Role } from '@prisma/client';

export interface AuthPayload {
  userId: number;
  role: Role;
  email: string;
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    sendError(res, 'Token d\'authentification manquant', 401);
    return;
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, jwtConfig.secret) as AuthPayload;
    req.user = decoded;
    next();
  } catch {
    sendError(res, 'Token invalide ou expiré', 401);
  }
}

export function authorize(...roles: Role[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 'Non authentifié', 401);
      return;
    }
    if (!roles.includes(req.user.role)) {
      sendError(res, 'Accès non autorisé pour ce rôle', 403);
      return;
    }
    next();
  };
}
