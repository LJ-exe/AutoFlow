"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authController = void 0;
const auth_service_1 = require("./auth.service");
const response_1 = require("../../utils/response");
exports.authController = {
    async register(req, res, next) {
        try {
            const result = await auth_service_1.authService.register(req.body);
            (0, response_1.sendSuccess)(res, result, 'Compte créé avec succès', 201);
        }
        catch (err) {
            if (err instanceof Error && err.message === 'EMAIL_TAKEN') {
                (0, response_1.sendError)(res, 'Cette adresse email est déjà utilisée', 409);
                return;
            }
            next(err);
        }
    },
    async login(req, res, next) {
        try {
            const result = await auth_service_1.authService.login(req.body);
            (0, response_1.sendSuccess)(res, result, 'Connexion réussie');
        }
        catch (err) {
            if (err instanceof Error) {
                if (err.message === 'INVALID_CREDENTIALS') {
                    (0, response_1.sendError)(res, 'Email ou mot de passe incorrect', 401);
                    return;
                }
                if (err.message === 'ACCOUNT_DISABLED') {
                    (0, response_1.sendError)(res, 'Compte désactivé, contactez l\'administrateur', 403);
                    return;
                }
            }
            next(err);
        }
    },
    async getProfile(req, res, next) {
        try {
            const user = await auth_service_1.authService.getProfile(req.user.userId);
            (0, response_1.sendSuccess)(res, user);
        }
        catch (err) {
            next(err);
        }
    },
    async updateProfile(req, res, next) {
        try {
            const user = await auth_service_1.authService.updateProfile(req.user.userId, req.body);
            (0, response_1.sendSuccess)(res, user, 'Profil mis à jour');
        }
        catch (err) {
            next(err);
        }
    },
    async changePassword(req, res, next) {
        try {
            const { currentPassword, newPassword } = req.body;
            await auth_service_1.authService.changePassword(req.user.userId, currentPassword, newPassword);
            (0, response_1.sendSuccess)(res, null, 'Mot de passe modifié avec succès');
        }
        catch (err) {
            if (err instanceof Error && err.message === 'INVALID_PASSWORD') {
                (0, response_1.sendError)(res, 'Mot de passe actuel incorrect', 400);
                return;
            }
            next(err);
        }
    },
};
//# sourceMappingURL=auth.controller.js.map