import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
export declare const clientsController: {
    findAll(req: AuthRequest, res: Response, next: NextFunction): Promise<void>;
    findById(req: AuthRequest, res: Response, next: NextFunction): Promise<void>;
    create(req: AuthRequest, res: Response, next: NextFunction): Promise<void>;
    update(req: AuthRequest, res: Response, next: NextFunction): Promise<void>;
    archive(req: AuthRequest, res: Response, next: NextFunction): Promise<void>;
    getRepairHistory(req: AuthRequest, res: Response, next: NextFunction): Promise<void>;
};
//# sourceMappingURL=clients.controller.d.ts.map