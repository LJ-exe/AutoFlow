import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
export declare const vehiclesController: {
    findAll(req: AuthRequest, res: Response, next: NextFunction): Promise<void>;
    findByPlate(req: AuthRequest, res: Response, next: NextFunction): Promise<void>;
    findById(req: AuthRequest, res: Response, next: NextFunction): Promise<void>;
    create(req: AuthRequest, res: Response, next: NextFunction): Promise<void>;
    update(req: AuthRequest, res: Response, next: NextFunction): Promise<void>;
    archive(req: AuthRequest, res: Response, next: NextFunction): Promise<void>;
    addMaintenanceLog(req: AuthRequest, res: Response, next: NextFunction): Promise<void>;
};
//# sourceMappingURL=vehicles.controller.d.ts.map