export declare const clientsService: {
    findAll(query: {
        search?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        clients: ({
            user: {
                email: string;
                lastLoginAt: Date | null;
            };
            _count: {
                vehicles: number;
                invoices: number;
            };
        } & {
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            id: number;
            firstName: string;
            lastName: string;
            phone: string;
            address: string | null;
            avatarUrl: string | null;
            userId: number;
        })[];
        total: number;
        page: number;
        limit: number;
    }>;
    findById(id: number): Promise<{
        totalInvoiced: number;
        totalPaid: number;
        outstanding: number;
        user: {
            email: string;
            isActive: boolean;
            lastLoginAt: Date | null;
        };
        vehicles: {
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
        }[];
        invoices: ({
            payments: {
                createdAt: Date;
                id: number;
                status: import(".prisma/client").$Enums.PaymentStatus;
                paidAt: Date;
                notes: string | null;
                invoiceId: number;
                amount: import("@prisma/client/runtime/library").Decimal;
                mode: import(".prisma/client").$Enums.PaymentMode;
                reference: string | null;
            }[];
        } & {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            repairId: number;
            clientId: number;
            invoiceNumber: string;
            status: import(".prisma/client").$Enums.InvoiceStatus;
            subtotal: import("@prisma/client/runtime/library").Decimal;
            taxRate: import("@prisma/client/runtime/library").Decimal;
            taxAmount: import("@prisma/client/runtime/library").Decimal;
            discount: import("@prisma/client/runtime/library").Decimal;
            totalAmount: import("@prisma/client/runtime/library").Decimal;
            paidAmount: import("@prisma/client/runtime/library").Decimal;
            dueDate: Date | null;
            paidAt: Date | null;
            sentAt: Date | null;
            notes: string | null;
        })[];
        reviews: {
            createdAt: Date;
            id: number;
            clientId: number;
            rating: number;
            comment: string | null;
        }[];
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        id: number;
        firstName: string;
        lastName: string;
        phone: string;
        address: string | null;
        avatarUrl: string | null;
        userId: number;
    }>;
    create(data: {
        email: string;
        password: string;
        firstName: string;
        lastName: string;
        phone: string;
        address?: string;
        existingVehicleId?: number;
        vehicle?: {
            licensePlate: string;
            brand: string;
            model: string;
            year: number;
            fuelType?: "GASOLINE" | "DIESEL" | "HYBRID" | "ELECTRIC" | "LPG" | "OTHER";
            vin?: string;
            mileage?: number;
            color?: string;
        };
    }): Promise<{
        user: {
            email: string;
        };
        vehicles: {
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
        }[];
        _count: {
            vehicles: number;
            invoices: number;
        };
    } & {
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        id: number;
        firstName: string;
        lastName: string;
        phone: string;
        address: string | null;
        avatarUrl: string | null;
        userId: number;
    }>;
    update(id: number, data: Partial<{
        firstName: string;
        lastName: string;
        phone: string;
        address: string;
    }>): Promise<{
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        id: number;
        firstName: string;
        lastName: string;
        phone: string;
        address: string | null;
        avatarUrl: string | null;
        userId: number;
    }>;
    archive(id: number): Promise<{
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        id: number;
        firstName: string;
        lastName: string;
        phone: string;
        address: string | null;
        avatarUrl: string | null;
        userId: number;
    }>;
    getRepairHistory(clientId: number): Promise<({
        vehicle: {
            model: string;
            licensePlate: string;
            brand: string;
        };
        invoice: {
            status: import(".prisma/client").$Enums.InvoiceStatus;
            totalAmount: import("@prisma/client/runtime/library").Decimal;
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
        laborCostTotal: import("@prisma/client/runtime/library").Decimal;
        partsCostTotal: import("@prisma/client/runtime/library").Decimal;
    })[]>;
};
//# sourceMappingURL=clients.service.d.ts.map