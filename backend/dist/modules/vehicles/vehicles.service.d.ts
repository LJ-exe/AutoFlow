import { Prisma } from '@prisma/client';
import { FuelType } from '@prisma/client';
export interface CreateVehicleInput {
    clientId: number;
    licensePlate: string;
    brand: string;
    model: string;
    year: number;
    fuelType?: FuelType;
    engineSize?: string;
    vin?: string;
    mileage?: number;
    color?: string;
    notes?: string;
}
export declare const vehiclesService: {
    findAll(query: {
        clientId?: number;
        search?: string;
        page?: number;
        limit?: number;
        mechanicUserId?: number;
    }): Promise<{
        vehicles: ({
            client: {
                firstName: string;
                lastName: string;
                phone: string;
            };
            _count: {
                appointments: number;
                repairs: number;
            };
        } & {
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
        })[];
        total: number;
        page: number;
        limit: number;
    }>;
    findByPlate(plate: string, mechanicUserId?: number): Promise<({
        client: {
            id: number;
            firstName: string;
            lastName: string;
            phone: string;
        };
    } & {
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
    }) | null>;
    findById(id: number, mechanicUserId?: number): Promise<{
        client: {
            id: number;
            firstName: string;
            lastName: string;
            phone: string;
        };
        appointments: {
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
        }[];
        diagnostics: {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            repairId: number | null;
            status: import(".prisma/client").$Enums.DiagnosticStatus;
            vehicleId: number;
            reportedSymptoms: string;
            observedProblems: string | null;
            obdCodes: string | null;
            observations: string | null;
            estimatedCost: Prisma.Decimal | null;
            estimatedDuration: number | null;
            diagnosticDate: Date;
        }[];
        repairs: ({
            invoice: {
                status: import(".prisma/client").$Enums.InvoiceStatus;
                totalAmount: Prisma.Decimal;
            } | null;
        } & {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            status: import(".prisma/client").$Enums.RepairStatus;
            vehicleId: number;
            appointmentId: number | null;
            orderNumber: string;
            priority: import(".prisma/client").$Enums.Priority;
            description: string | null;
            startDate: Date | null;
            endDate: Date | null;
            qualityCheckAt: Date | null;
            qualityCheckNote: string | null;
            deliveredAt: Date | null;
            laborCostTotal: Prisma.Decimal;
            partsCostTotal: Prisma.Decimal;
        })[];
        photos: {
            id: number;
            repairId: number | null;
            vehicleId: number | null;
            diagnosticId: number | null;
            url: string;
            caption: string | null;
            uploadedAt: Date;
        }[];
        maintenanceLogs: {
            createdAt: Date;
            id: number;
            notes: string | null;
            vehicleId: number;
            serviceDate: Date;
            operation: string;
            mileageAtService: number;
            nextMileage: number | null;
            nextDate: Date | null;
        }[];
        maintenanceReminders: {
            createdAt: Date;
            id: number;
            dueDate: Date | null;
            sentAt: Date | null;
            vehicleId: number;
            isSent: boolean;
            operation: string;
            dueMileage: number | null;
        }[];
    } & {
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
    }>;
    create(data: CreateVehicleInput): Promise<{
        client: {
            firstName: string;
            lastName: string;
        };
    } & {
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
    }>;
    update(id: number, data: Partial<CreateVehicleInput>): Promise<{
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
    }>;
    archive(id: number): Promise<{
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
    }>;
    addMaintenanceLog(vehicleId: number, data: {
        operation: string;
        mileageAtService: number;
        serviceDate: string;
        nextMileage?: number;
        nextDate?: string;
        notes?: string;
    }, mechanicUserId?: number): Promise<{
        createdAt: Date;
        id: number;
        notes: string | null;
        vehicleId: number;
        serviceDate: Date;
        operation: string;
        mileageAtService: number;
        nextMileage: number | null;
        nextDate: Date | null;
    }>;
};
//# sourceMappingURL=vehicles.service.d.ts.map