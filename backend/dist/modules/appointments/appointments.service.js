"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appointmentsService = void 0;
const database_1 = require("../../config/database");
const client_1 = require("@prisma/client");
exports.appointmentsService = {
    async findAll(query) {
        const page = Math.max(1, query.page || 1);
        const limit = Math.min(100, query.limit || 20);
        const skip = (page - 1) * limit;
        const where = {};
        if (query.status)
            where.status = query.status;
        if (query.employeeId)
            where.employeeId = query.employeeId;
        if (query.clientId)
            where.clientId = query.clientId;
        if (query.date) {
            const start = new Date(query.date);
            start.setHours(0, 0, 0, 0);
            const end = new Date(query.date);
            end.setHours(23, 59, 59, 999);
            where.appointmentDate = { gte: start, lte: end };
        }
        const [appointments, total] = await Promise.all([
            database_1.prisma.appointment.findMany({
                where,
                skip,
                take: limit,
                include: {
                    client: { select: { firstName: true, lastName: true, phone: true } },
                    vehicle: { select: { licensePlate: true, brand: true, model: true } },
                    employee: { select: { firstName: true, lastName: true, specialty: true } },
                },
                orderBy: { appointmentDate: 'asc' },
            }),
            database_1.prisma.appointment.count({ where }),
        ]);
        return { appointments, total, page, limit };
    },
    async findById(id) {
        const appointment = await database_1.prisma.appointment.findUnique({
            where: { id },
            include: {
                client: { select: { id: true, firstName: true, lastName: true, phone: true } },
                vehicle: true,
                employee: { select: { id: true, firstName: true, lastName: true, specialty: true } },
                repair: { select: { id: true, orderNumber: true, status: true } },
            },
        });
        if (!appointment)
            throw new Error('NOT_FOUND');
        return appointment;
    },
    async create(data) {
        // Check for conflicts on the same mechanic at the same time
        if (data.employeeId) {
            const start = new Date(data.appointmentDate);
            const duration = data.durationMinutes || 60;
            const end = new Date(start.getTime() + duration * 60000);
            const conflict = await database_1.prisma.appointment.findFirst({
                where: {
                    employeeId: data.employeeId,
                    status: { notIn: [client_1.AppointmentStatus.CANCELLED, client_1.AppointmentStatus.COMPLETED] },
                    appointmentDate: { lt: end },
                    // appointmentDate + duration > start — approximate check
                },
            });
            if (conflict) {
                const conflictEnd = new Date(new Date(conflict.appointmentDate).getTime() + conflict.durationMinutes * 60000);
                if (conflictEnd > start)
                    throw new Error('CONFLICT');
            }
        }
        return database_1.prisma.appointment.create({
            data: {
                clientId: data.clientId,
                vehicleId: data.vehicleId,
                employeeId: data.employeeId,
                appointmentDate: new Date(data.appointmentDate),
                durationMinutes: data.durationMinutes || 60,
                interventionType: data.interventionType,
                description: data.description,
                status: client_1.AppointmentStatus.PENDING,
            },
            include: {
                client: { select: { firstName: true, lastName: true } },
                vehicle: { select: { licensePlate: true, brand: true, model: true } },
            },
        });
    },
    async update(id, data) {
        const appointment = await database_1.prisma.appointment.findUnique({ where: { id } });
        if (!appointment)
            throw new Error('NOT_FOUND');
        const updateData = { ...data };
        if (data.appointmentDate)
            updateData.appointmentDate = new Date(data.appointmentDate);
        if (data.status === client_1.AppointmentStatus.CONFIRMED)
            updateData.confirmedAt = new Date();
        if (data.status === client_1.AppointmentStatus.CANCELLED)
            updateData.cancelledAt = new Date();
        return database_1.prisma.appointment.update({ where: { id }, data: updateData });
    },
    async cancel(id, reason) {
        return this.update(id, { status: client_1.AppointmentStatus.CANCELLED });
        // Store reason separately if needed
        void reason;
    },
};
//# sourceMappingURL=appointments.service.js.map