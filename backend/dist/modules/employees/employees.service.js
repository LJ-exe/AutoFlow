"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.employeesService = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const client_1 = require("@prisma/client");
const database_1 = require("../../config/database");
const DEFAULT_MECHANIC_PASSWORD = 'macnicien123';
exports.employeesService = {
    async createMechanic(data) {
        const passwordHash = await bcryptjs_1.default.hash(DEFAULT_MECHANIC_PASSWORD, 12);
        try {
            const user = await database_1.prisma.user.create({
                data: {
                    email: data.email,
                    passwordHash,
                    role: client_1.Role.MECHANIC,
                    employee: {
                        create: {
                            firstName: data.firstName,
                            lastName: data.lastName,
                            phone: data.phone,
                            specialty: data.specialty,
                        },
                    },
                },
                include: {
                    employee: true,
                },
            });
            if (!user.employee)
                throw new Error('EMPLOYEE_PROFILE_CREATE_FAILED');
            return {
                ...user.employee,
                user: { email: user.email, role: user.role, isActive: user.isActive },
            };
        }
        catch (error) {
            if (error instanceof client_1.Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
                throw new Error('EMAIL_TAKEN');
            }
            throw error;
        }
    },
};
//# sourceMappingURL=employees.service.js.map