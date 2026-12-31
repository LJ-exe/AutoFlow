"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../../config/database");
const jwt_1 = require("../../config/jwt");
const client_1 = require("@prisma/client");
exports.authService = {
    async register(input) {
        const existing = await database_1.prisma.user.findUnique({ where: { email: input.email } });
        if (existing)
            throw new Error('EMAIL_TAKEN');
        const passwordHash = await bcryptjs_1.default.hash(input.password, 12);
        const role = input.role || client_1.Role.CLIENT;
        const user = await database_1.prisma.user.create({
            data: {
                email: input.email,
                passwordHash,
                role,
                ...(role === client_1.Role.CLIENT
                    ? {
                        client: {
                            create: {
                                firstName: input.firstName,
                                lastName: input.lastName,
                                phone: input.phone || '',
                            },
                        },
                    }
                    : {
                        employee: {
                            create: {
                                firstName: input.firstName,
                                lastName: input.lastName,
                                phone: input.phone,
                            },
                        },
                    }),
            },
            include: { client: true, employee: true },
        });
        const token = generateToken(user.id, user.role, user.email);
        return { user: sanitizeUser(user), token };
    },
    async login(input) {
        const user = await database_1.prisma.user.findUnique({
            where: { email: input.email },
            include: { client: true, employee: true },
        });
        if (!user)
            throw new Error('INVALID_CREDENTIALS');
        if (!user.isActive)
            throw new Error('ACCOUNT_DISABLED');
        const valid = await bcryptjs_1.default.compare(input.password, user.passwordHash);
        if (!valid)
            throw new Error('INVALID_CREDENTIALS');
        await database_1.prisma.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
        });
        const token = generateToken(user.id, user.role, user.email);
        return { user: sanitizeUser(user), token };
    },
    async getProfile(userId) {
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
            include: { client: true, employee: true },
        });
        if (!user)
            throw new Error('NOT_FOUND');
        return sanitizeUser(user);
    },
    async updateProfile(userId, data) {
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
            include: { client: true, employee: true },
        });
        if (!user)
            throw new Error('NOT_FOUND');
        if (user.client) {
            await database_1.prisma.client.update({ where: { userId }, data });
        }
        else if (user.employee) {
            await database_1.prisma.employee.update({ where: { userId }, data });
        }
        return this.getProfile(userId);
    },
    async changePassword(userId, currentPassword, newPassword) {
        const user = await database_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new Error('NOT_FOUND');
        const valid = await bcryptjs_1.default.compare(currentPassword, user.passwordHash);
        if (!valid)
            throw new Error('INVALID_PASSWORD');
        const passwordHash = await bcryptjs_1.default.hash(newPassword, 12);
        await database_1.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    },
};
function generateToken(userId, role, email) {
    const payload = { userId, role, email };
    return jsonwebtoken_1.default.sign(payload, jwt_1.jwtConfig.secret, { expiresIn: jwt_1.jwtConfig.expiresIn });
}
function sanitizeUser(user) {
    return {
        id: user.id,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
        profile: user.client || user.employee || null,
    };
}
//# sourceMappingURL=auth.service.js.map