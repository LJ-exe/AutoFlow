"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const dashboard_service_1 = require("./dashboard.service");
const auth_1 = require("../../middleware/auth");
const response_1 = require("../../utils/response");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/admin', (0, auth_1.authorize)(client_1.Role.ADMIN), async (_req, res, next) => {
    try {
        const stats = await dashboard_service_1.dashboardService.getAdminStats();
        (0, response_1.sendSuccess)(res, stats);
    }
    catch (err) {
        next(err);
    }
});
router.get('/mechanic', (0, auth_1.authorize)(client_1.Role.MECHANIC, client_1.Role.ADMIN), async (req, res, next) => {
    try {
        const employee = await Promise.resolve().then(() => __importStar(require('../../config/database'))).then(m => m.prisma.employee.findUnique({ where: { userId: req.user.userId } }));
        if (!employee) {
            res.status(404).json({ success: false, message: 'Employé introuvable' });
            return;
        }
        const stats = await dashboard_service_1.dashboardService.getMechanicStats(employee.id);
        (0, response_1.sendSuccess)(res, stats);
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=dashboard.routes.js.map