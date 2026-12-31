"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.vehiclesService = void 0;
const database_1 = require("../../config/database");
const generators_1 = require("../../utils/generators");
function mechanicVehicleScope(mechanicUserId) {
    return mechanicUserId
        ? { repairs: { some: { assignments: { some: { employee: { userId: mechanicUserId } } } } } }
        : {};
}
exports.vehiclesService = {
    async findAll(query) {
        const page = Math.max(1, query.page || 1);
        const limit = Math.min(100, query.limit || 20);
        const skip = (page - 1) * limit;
        const where = { isActive: true, ...mechanicVehicleScope(query.mechanicUserId) };
        if (query.clientId)
            where.clientId = query.clientId;
        if (query.search) {
            where.OR = [
                { licensePlate: { contains: query.search } },
                { brand: { contains: query.search } },
                { model: { contains: query.search } },
                { vin: { contains: query.search } },
            ];
        }
        const [vehicles, total] = await Promise.all([
            database_1.prisma.vehicle.findMany({
                where,
                skip,
                take: limit,
                include: {
                    client: { select: { firstName: true, lastName: true, phone: true } },
                    _count: { select: { repairs: true, appointments: true } },
                },
                orderBy: { createdAt: 'desc' },
            }),
            database_1.prisma.vehicle.count({ where }),
        ]);
        return { vehicles, total, page, limit };
    },
    async findByPlate(plate, mechanicUserId) {
        return database_1.prisma.vehicle.findFirst({
            where: { licensePlate: { equals: plate }, isActive: true, ...mechanicVehicleScope(mechanicUserId) },
            include: {
                client: { select: { id: true, firstName: true, lastName: true, phone: true } },
            },
        });
    },
    async findById(id, mechanicUserId) {
        const vehicle = await database_1.prisma.vehicle.findFirst({
            where: { id, ...mechanicVehicleScope(mechanicUserId) },
            include: {
                client: { select: { id: true, firstName: true, lastName: true, phone: true } },
                repairs: {
                    ...(mechanicUserId ? {
                        where: { assignments: { some: { employee: { userId: mechanicUserId } } } },
                    } : {}),
                    include: { invoice: { select: { status: true, totalAmount: true } } },
                    orderBy: { createdAt: 'desc' },
                },
                diagnostics: { orderBy: { createdAt: 'desc' }, take: 5 },
                appointments: { orderBy: { appointmentDate: 'desc' }, take: 5 },
                photos: true,
                maintenanceLogs: { orderBy: { serviceDate: 'desc' } },
                maintenanceReminders: { where: { isSent: false } },
            },
        });
        if (!vehicle)
            throw new Error('NOT_FOUND');
        return vehicle;
    },
    async create(data) {
        const existing = await database_1.prisma.vehicle.findUnique({
            where: { licensePlate: data.licensePlate },
        });
        if (existing)
            throw new Error('PLATE_EXISTS');
        const qrCode = (0, generators_1.generateQRCode)('VH');
        return database_1.prisma.vehicle.create({
            data: { ...data, qrCode },
            include: {
                client: { select: { firstName: true, lastName: true } },
            },
        });
    },
    async update(id, data) {
        const vehicle = await database_1.prisma.vehicle.findUnique({ where: { id } });
        if (!vehicle)
            throw new Error('NOT_FOUND');
        return database_1.prisma.vehicle.update({ where: { id }, data });
    },
    async archive(id) {
        const vehicle = await database_1.prisma.vehicle.findUnique({ where: { id } });
        if (!vehicle)
            throw new Error('NOT_FOUND');
        return database_1.prisma.vehicle.update({ where: { id }, data: { isActive: false } });
    },
    async addMaintenanceLog(vehicleId, data, mechanicUserId) {
        if (mechanicUserId && !(await database_1.prisma.vehicle.findFirst({
            where: { id: vehicleId, ...mechanicVehicleScope(mechanicUserId) },
            select: { id: true },
        })))
            throw new Error('NOT_FOUND');
        return database_1.prisma.maintenanceLog.create({
            data: {
                vehicleId,
                operation: data.operation,
                mileageAtService: data.mileageAtService,
                serviceDate: new Date(data.serviceDate),
                nextMileage: data.nextMileage,
                nextDate: data.nextDate ? new Date(data.nextDate) : undefined,
                notes: data.notes,
            },
        });
    },
};
//# sourceMappingURL=vehicles.service.js.map