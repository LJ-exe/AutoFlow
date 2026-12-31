import { Prisma, RepairStatus, Priority } from '@prisma/client';
export declare const repairsService: {
    findAll(query: {
        status?: RepairStatus;
        vehicleId?: number;
        page?: number;
        limit?: number;
        mechanicUserId?: number;
    }): Promise<{
        repairs: ({
            vehicle: {
                client: {
                    firstName: string;
                    lastName: string;
                    phone: string;
                };
                model: string;
                licensePlate: string;
                brand: string;
            };
            assignments: ({
                employee: {
                    firstName: string;
                    lastName: string;
                };
            } & {
                id: number;
                repairId: number;
                notes: string | null;
                employeeId: number;
                assignedAt: Date;
                hoursWorked: Prisma.Decimal;
                hourlyRate: Prisma.Decimal;
            })[];
            _count: {
                tasks: number;
                usedParts: number;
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
            laborCostTotal: Prisma.Decimal;
            partsCostTotal: Prisma.Decimal;
        })[];
        total: number;
        page: number;
        limit: number;
    }>;
    findById(id: number, mechanicUserId?: number): Promise<{
        vehicle: {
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
        };
        diagnostic: {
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
        } | null;
        quote: ({
            lines: {
                createdAt: Date;
                id: number;
                discount: Prisma.Decimal;
                description: string;
                quantity: Prisma.Decimal;
                partId: number | null;
                unitPrice: Prisma.Decimal;
                totalPrice: Prisma.Decimal;
                quoteId: number;
            }[];
        } & {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            repairId: number;
            status: import(".prisma/client").$Enums.QuoteStatus;
            subtotal: Prisma.Decimal;
            taxRate: Prisma.Decimal;
            taxAmount: Prisma.Decimal;
            discount: Prisma.Decimal;
            totalAmount: Prisma.Decimal;
            sentAt: Date | null;
            quoteNumber: string;
            validUntil: Date | null;
            clientNote: string | null;
            respondedAt: Date | null;
        }) | null;
        invoice: ({
            payments: {
                createdAt: Date;
                id: number;
                status: import(".prisma/client").$Enums.PaymentStatus;
                paidAt: Date;
                notes: string | null;
                invoiceId: number;
                amount: Prisma.Decimal;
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
            subtotal: Prisma.Decimal;
            taxRate: Prisma.Decimal;
            taxAmount: Prisma.Decimal;
            discount: Prisma.Decimal;
            totalAmount: Prisma.Decimal;
            paidAmount: Prisma.Decimal;
            dueDate: Date | null;
            paidAt: Date | null;
            sentAt: Date | null;
            notes: string | null;
        }) | null;
        assignments: ({
            employee: {
                id: number;
                firstName: string;
                lastName: string;
                specialty: string | null;
            };
        } & {
            id: number;
            repairId: number;
            notes: string | null;
            employeeId: number;
            assignedAt: Date;
            hoursWorked: Prisma.Decimal;
            hourlyRate: Prisma.Decimal;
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
        tasks: {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            repairId: number;
            status: import(".prisma/client").$Enums.TaskStatus;
            description: string | null;
            title: string;
            completedAt: Date | null;
        }[];
        usedParts: ({
            part: {
                name: string;
                reference: string;
            };
        } & {
            createdAt: Date;
            id: number;
            repairId: number;
            quantity: number;
            partId: number;
            unitPrice: Prisma.Decimal;
            totalPrice: Prisma.Decimal;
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
        laborCostTotal: Prisma.Decimal;
        partsCostTotal: Prisma.Decimal;
    }>;
    findAssignableMechanics(): Promise<{
        id: number;
        firstName: string;
        lastName: string;
        specialty: string | null;
    }[]>;
    create(data: {
        vehicleId: number;
        employeeId: number;
        appointmentId?: number;
        priority?: Priority;
        description?: string;
        laborCostTotal?: number;
        parts?: {
            partId: number;
            quantity: number;
        }[];
    }): Promise<{
        vehicle: {
            client: {
                firstName: string;
                lastName: string;
            };
            model: string;
            licensePlate: string;
            brand: string;
        };
        invoice: {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            repairId: number;
            clientId: number;
            invoiceNumber: string;
            status: import(".prisma/client").$Enums.InvoiceStatus;
            subtotal: Prisma.Decimal;
            taxRate: Prisma.Decimal;
            taxAmount: Prisma.Decimal;
            discount: Prisma.Decimal;
            totalAmount: Prisma.Decimal;
            paidAmount: Prisma.Decimal;
            dueDate: Date | null;
            paidAt: Date | null;
            sentAt: Date | null;
            notes: string | null;
        } | null;
        assignments: ({
            employee: {
                id: number;
                firstName: string;
                lastName: string;
                specialty: string | null;
            };
        } & {
            id: number;
            repairId: number;
            notes: string | null;
            employeeId: number;
            assignedAt: Date;
            hoursWorked: Prisma.Decimal;
            hourlyRate: Prisma.Decimal;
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
        laborCostTotal: Prisma.Decimal;
        partsCostTotal: Prisma.Decimal;
    }>;
    updateStatus(id: number, status: RepairStatus, mechanicUserId?: number): Promise<{
        invoice: {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            repairId: number;
            clientId: number;
            invoiceNumber: string;
            status: import(".prisma/client").$Enums.InvoiceStatus;
            subtotal: Prisma.Decimal;
            taxRate: Prisma.Decimal;
            taxAmount: Prisma.Decimal;
            discount: Prisma.Decimal;
            totalAmount: Prisma.Decimal;
            paidAmount: Prisma.Decimal;
            dueDate: Date | null;
            paidAt: Date | null;
            sentAt: Date | null;
            notes: string | null;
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
    }>;
    assignEmployee(repairId: number, data: {
        employeeId: number;
        hourlyRate?: number;
    }): Promise<{
        id: number;
        repairId: number;
        notes: string | null;
        employeeId: number;
        assignedAt: Date;
        hoursWorked: Prisma.Decimal;
        hourlyRate: Prisma.Decimal;
    }>;
    addTask(repairId: number, data: {
        title: string;
        description?: string;
    }, mechanicUserId?: number): Promise<{
        createdAt: Date;
        updatedAt: Date;
        id: number;
        repairId: number;
        status: import(".prisma/client").$Enums.TaskStatus;
        description: string | null;
        title: string;
        completedAt: Date | null;
    }>;
    updateTask(taskId: number, data: {
        status?: string;
        title?: string;
        description?: string;
    }, mechanicUserId?: number): Promise<{
        createdAt: Date;
        updatedAt: Date;
        id: number;
        repairId: number;
        status: import(".prisma/client").$Enums.TaskStatus;
        description: string | null;
        title: string;
        completedAt: Date | null;
    }>;
    /**
     * Core interconnection: add a part to a repair and update stock automatically.
     */
    addUsedPart(repairId: number, partId: number, quantity: number, mechanicUserId?: number): Promise<{
        usedPart: {
            createdAt: Date;
            id: number;
            repairId: number;
            quantity: number;
            partId: number;
            unitPrice: Prisma.Decimal;
            totalPrice: Prisma.Decimal;
        };
        isLowStock: boolean;
        newQty: number;
        partName: string;
    }>;
    updateLaborCost(repairId: number): Promise<{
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
    }>;
    updateHours(assignmentId: number, hoursWorked: number, mechanicUserId?: number): Promise<{
        id: number;
        repairId: number;
        notes: string | null;
        employeeId: number;
        assignedAt: Date;
        hoursWorked: Prisma.Decimal;
        hourlyRate: Prisma.Decimal;
    }>;
};
//# sourceMappingURL=repairs.service.d.ts.map