"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
const client_1 = require("@prisma/client");
function errorHandler(err, _req, res, _next) {
    console.error('[Error]', err);
    // Prisma unique constraint
    if (err instanceof client_1.Prisma.PrismaClientKnownRequestError) {
        if (err.code === 'P2002') {
            res.status(409).json({
                success: false,
                message: 'Cette valeur existe déjà dans la base de données.',
                error: err.meta?.target,
            });
            return;
        }
        if (err.code === 'P2025') {
            res.status(404).json({
                success: false,
                message: 'Enregistrement introuvable.',
            });
            return;
        }
        if (err.code === 'P2003') {
            res.status(400).json({
                success: false,
                message: 'Violation de contrainte de clé étrangère.',
            });
            return;
        }
    }
    // Validation errors from express-validator are handled inline, not here.
    res.status(500).json({
        success: false,
        message: 'Erreur serveur interne.',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
}
//# sourceMappingURL=errorHandler.js.map