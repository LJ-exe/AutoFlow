import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
export interface AuthPayload {
    userId: number;
    role: Role;
    email: string;
}
export interface AuthRequest extends Request {
    user?: AuthPayload;
}
export declare function authenticate(req: AuthRequest, res: Response, next: NextFunction): void;
export declare function authorize(...roles: Role[]): (req: AuthRequest, res: Response, next: NextFunction) => void;
//# sourceMappingURL=auth.d.ts.map