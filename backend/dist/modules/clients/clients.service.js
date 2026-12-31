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
exports.clientsService = void 0;
const database_1 = require("../../config/database");
const generators_1 = require("../../utils/generators");
exports.clientsService = {
    async findAll(query) {
        const page = Math.max(1, query.page || 1);
        const limit = Math.min(100, query.limit || 20);
        const skip = (page - 1) * limit;
        const where = query.search
            ? {
                isActive: true,
                OR: [
                    { firstName: { contains: query.search } },
                    { lastName: { contains: query.search } },
                    { phone: { contains: query.search } },
                    { user: { email: { contains: query.search } } },
                ],
            }
            : { isActive: true };
        const [clients, total] = await Promise.all([
            database_1.prisma.client.findMany({
                where,
                skip,
                take: limit,
                include: {
                    user: { select: { email: true, lastLoginAt: true } },
                    _count: { select: { vehicles: true, invoices: true } },
                },
                orderBy: { lastName: 'asc' },
            }),
            database_1.prisma.client.count({ where }),
        ]);
        return { clients, total, page, limit };
    },
    async findById(id) {
        const client = await database_1.prisma.client.findUnique({
            where: { id },
            include: {
                user: { select: { email: true, lastLoginAt: true, isActive: true } },
                vehicles: { where: { isActive: true } },
                invoices: {
                    include: { payments: true },
                    orderBy: { createdAt: 'desc' },
                    take: 10,
                },
                reviews: { orderBy: { createdAt: 'desc' }, take: 5 },
            },
        });
        if (!client)
            throw new Error('NOT_FOUND');
        // Calculer les créances
        const totalInvoiced = client.invoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0);
        const totalPaid = client.invoices.reduce((sum, inv) => sum + Number(inv.paidAmount), 0);
        const outstanding = totalInvoiced - totalPaid;
        return { ...client, totalInvoiced, totalPaid, outstanding };
    },
    async create(data) {
        if (data.existingVehicleId && data.vehicle)
            throw new Error('VEHICLE_OPTIONS_CONFLICT');
        // Delegate to authService.register with CLIENT role
        const bcrypt = await Promise.resolve().then(() => __importStar(require('bcryptjs')));
        const passwordHash = await bcrypt.hash(data.password || 'client123', 12);
        return database_1.prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    email: data.email,
                    passwordHash,
                    role: 'CLIENT',
                    client: {
                        create: {
                            firstName: data.firstName,
                            lastName: data.lastName,
                            phone: data.phone,
                            address: data.address,
                        },
                    },
                },
                include: { client: true },
            });
            if (!user.client)
                throw new Error('CLIENT_CREATE_FAILED');
            if (data.existingVehicleId) {
                const vehicle = await tx.vehicle.findUnique({
                    where: { id: data.existingVehicleId },
                    select: { id: true, isActive: true },
                });
                if (!vehicle || !vehicle.isActive)
                    throw new Error('VEHICLE_NOT_FOUND');
                await tx.vehicle.update({
                    where: { id: vehicle.id },
                    data: { clientId: user.client.id },
                });
            }
            else if (data.vehicle) {
                const vehicleData = {
                    ...data.vehicle,
                    vin: data.vehicle.vin?.trim() || undefined,
                    color: data.vehicle.color?.trim() || undefined,
                };
                const duplicatePlate = await tx.vehicle.findUnique({
                    where: { licensePlate: vehicleData.licensePlate },
                    select: { id: true },
                });
                if (duplicatePlate)
                    throw new Error('PLATE_EXISTS');
                if (vehicleData.vin) {
                    const duplicateVin = await tx.vehicle.findUnique({
                        where: { vin: vehicleData.vin },
                        select: { id: true },
                    });
                    if (duplicateVin)
                        throw new Error('VIN_EXISTS');
                }
                await tx.vehicle.create({
                    data: {
                        ...vehicleData,
                        clientId: user.client.id,
                        qrCode: (0, generators_1.generateQRCode)('VH'),
                    },
                });
            }
            return tx.client.findUniqueOrThrow({
                where: { id: user.client.id },
                include: {
                    user: { select: { email: true } },
                    vehicles: { where: { isActive: true } },
                    _count: { select: { vehicles: true, invoices: true } },
                },
            });
        });
    },
    async update(id, data) {
        const client = await database_1.prisma.client.findUnique({ where: { id } });
        if (!client)
            throw new Error('NOT_FOUND');
        return database_1.prisma.client.update({ where: { id }, data });
    },
    async archive(id) {
        const client = await database_1.prisma.client.findUnique({ where: { id } });
        if (!client)
            throw new Error('NOT_FOUND');
        return database_1.prisma.client.update({ where: { id }, data: { isActive: false } });
    },
    async getRepairHistory(clientId) {
        const vehicles = await database_1.prisma.vehicle.findMany({
            where: { clientId },
            select: { id: true },
        });
        const vehicleIds = vehicles.map(v => v.id);
        return database_1.prisma.repair.findMany({
            where: { vehicleId: { in: vehicleIds } },
            include: {
                vehicle: { select: { licensePlate: true, brand: true, model: true } },
                invoice: { select: { totalAmount: true, status: true } },
            },
            orderBy: { createdAt: 'desc' },
        });
    },
};
//# sourceMappingURL=clients.service.js.map