import { AppointmentStatus } from '@prisma/client';
export declare const appointmentsService: {
    findAll(query: {
        date?: string;
        employeeId?: number;
        clientId?: number;
        status?: AppointmentStatus;
        page?: number;
        limit?: number;
    }): Promise<{
        appointments: ({
            client: {
                firstName: string;
                lastName: string;
                phone: string;
            };
            employee: {
                firstName: string;
                lastName: string;
                specialty: string | null;
            } | null;
            vehicle: {
                model: string;
                licensePlate: string;
                brand: string;
            };
        } & {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            clientId: number;
            status: import(".prisma/client").$Enums.AppointmentStatus;
            vehicleId: number;
            description: string | null;
            appointmentDate: Date;
            employeeId: number | null;
            durationMinutes: number;
            interventionType: string;
            confirmedAt: Date | null;
            cancelledAt: Date | null;
            cancelReason: string | null;
        })[];
        total: number;
        page: number;
        limit: number;
    }>;
    findById(id: number): Promise<{
        client: {
            id: number;
            firstName: string;
            lastName: string;
            phone: string;
        };
        employee: {
            id: number;
            firstName: string;
            lastName: string;
            specialty: string | null;
        } | null;
        vehicle: {
            model: string;
            year: number;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            id: number;
            clientId: number;
            notes: string | null;
            licensePlate: string;
            brand: string;
            fuelType: import(".prisma/client").$Enums.FuelType;
            engineSize: string | null;
            vin: string | null;
            mileage: number;
            color: string | null;
            qrCode: string | null;
        };
        repair: {
            id: number;
            status: import(".prisma/client").$Enums.RepairStatus;
            orderNumber: string;
        } | null;
    } & {
        createdAt: Date;
        updatedAt: Date;
        id: number;
        clientId: number;
        status: import(".prisma/client").$Enums.AppointmentStatus;
        vehicleId: number;
        description: string | null;
        appointmentDate: Date;
        employeeId: number | null;
        durationMinutes: number;
        interventionType: string;
        confirmedAt: Date | null;
        cancelledAt: Date | null;
        cancelReason: string | null;
    }>;
    create(data: {
        clientId: number;
        vehicleId: number;
        employeeId?: number;
        appointmentDate: string;
        durationMinutes?: number;
        interventionType: string;
        description?: string;
    }): Promise<{
        client: {
            firstName: string;
            lastName: string;
        };
        vehicle: {
            model: string;
            licensePlate: string;
            brand: string;
        };
    } & {
        createdAt: Date;
        updatedAt: Date;
        id: number;
        clientId: number;
        status: import(".prisma/client").$Enums.AppointmentStatus;
        vehicleId: number;
        description: string | null;
        appointmentDate: Date;
        employeeId: number | null;
        durationMinutes: number;
        interventionType: string;
        confirmedAt: Date | null;
        cancelledAt: Date | null;
        cancelReason: string | null;
    }>;
    update(id: number, data: {
        appointmentDate?: string;
        durationMinutes?: number;
        interventionType?: string;
        description?: string;
        employeeId?: number;
        status?: AppointmentStatus;
    }): Promise<{
        createdAt: Date;
        updatedAt: Date;
        id: number;
        clientId: number;
        status: import(".prisma/client").$Enums.AppointmentStatus;
        vehicleId: number;
        description: string | null;
        appointmentDate: Date;
        employeeId: number | null;
        durationMinutes: number;
        interventionType: string;
        confirmedAt: Date | null;
        cancelledAt: Date | null;
        cancelReason: string | null;
    }>;
    cancel(id: number, reason?: string): Promise<{
        createdAt: Date;
        updatedAt: Date;
        id: number;
        clientId: number;
        status: import(".prisma/client").$Enums.AppointmentStatus;
        vehicleId: number;
        description: string | null;
        appointmentDate: Date;
        employeeId: number | null;
        durationMinutes: number;
        interventionType: string;
        confirmedAt: Date | null;
        cancelledAt: Date | null;
        cancelReason: string | null;
    }>;
};
//# sourceMappingURL=appointments.service.d.ts.map