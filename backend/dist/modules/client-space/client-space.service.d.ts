export declare const clientSpaceService: {
    /**
     * Returns full dashboard for a connected client.
     * All data is scoped to the client's own records only.
     */
    getDashboard(userId: number): Promise<{
        client: {
            id: number;
            firstName: string;
            lastName: string;
            phone: string;
            address: string | null;
        };
        vehicles: ({
            _count: {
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
        kpis: {
            activeRepairs: number;
            pendingAppointments: number;
            unpaidInvoices: number;
            unreadNotifs: number;
        };
    }>;
    getMyVehicles(userId: number): Promise<({
        _count: {
            repairs: number;
        };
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
    })[]>;
    getMyRepairs(userId: number): Promise<({
        vehicle: {
            model: string;
            licensePlate: string;
            brand: string;
        };
        quote: {
            status: import(".prisma/client").$Enums.QuoteStatus;
            totalAmount: import("@prisma/client/runtime/library").Decimal;
        } | null;
        invoice: {
            status: import(".prisma/client").$Enums.InvoiceStatus;
            totalAmount: import("@prisma/client/runtime/library").Decimal;
            paidAmount: import("@prisma/client/runtime/library").Decimal;
        } | null;
        photos: {
            url: string;
            caption: string | null;
        }[];
        tasks: {
            status: import(".prisma/client").$Enums.TaskStatus;
            title: string;
        }[];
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
    getMyInvoices(userId: number): Promise<({
        repair: {
            vehicle: {
                model: string;
                licensePlate: string;
                brand: string;
            };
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
        };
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
    })[]>;
    simulateInvoicePayment(userId: number, invoiceId: number): Promise<{
        payment: {
            createdAt: Date;
            id: number;
            status: import(".prisma/client").$Enums.PaymentStatus;
            paidAt: Date;
            notes: string | null;
            invoiceId: number;
            amount: import("@prisma/client/runtime/library").Decimal;
            mode: import(".prisma/client").$Enums.PaymentMode;
            reference: string | null;
        };
        invoice: {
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
        };
    }>;
    getMyAppointments(userId: number): Promise<({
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
    })[]>;
    respondToQuote(userId: number, quoteId: number, accepted: boolean): Promise<{
        accepted: boolean;
        quoteId: number;
    }>;
    getMaintenanceLogbook(userId: number, vehicleId: number): Promise<{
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
        logs: {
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
        reminders: {
            createdAt: Date;
            id: number;
            dueDate: Date | null;
            sentAt: Date | null;
            vehicleId: number;
            isSent: boolean;
            operation: string;
            dueMileage: number | null;
        }[];
        repairs: ({
            usedParts: ({
                part: {
                    name: string;
                };
            } & {
                createdAt: Date;
                id: number;
                repairId: number;
                quantity: number;
                partId: number;
                unitPrice: import("@prisma/client/runtime/library").Decimal;
                totalPrice: import("@prisma/client/runtime/library").Decimal;
            })[];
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
        })[];
    }>;
    submitReview(userId: number, rating: number, comment?: string): Promise<{
        createdAt: Date;
        id: number;
        clientId: number;
        rating: number;
        comment: string | null;
    }>;
};
//# sourceMappingURL=client-space.service.d.ts.map