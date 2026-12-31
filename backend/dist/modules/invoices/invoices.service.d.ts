import { InvoiceStatus, PaymentMode } from '@prisma/client';
export declare const invoicesService: {
    findAll(query: {
        clientId?: number;
        status?: InvoiceStatus;
        page?: number;
        limit?: number;
    }): Promise<{
        invoices: ({
            client: {
                firstName: string;
                lastName: string;
            };
            repair: {
                vehicle: {
                    model: string;
                    licensePlate: string;
                    brand: string;
                };
                orderNumber: string;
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
        repair: {
            vehicle: {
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
                hoursWorked: import("@prisma/client/runtime/library").Decimal;
                hourlyRate: import("@prisma/client/runtime/library").Decimal;
            })[];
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
    }>;
    generateFromRepair(repairId: number): Promise<{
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
    }>;
    recordPayment(invoiceId: number, data: {
        amount: number;
        mode: PaymentMode;
        reference?: string;
        notes?: string;
    }): Promise<{
        createdAt: Date;
        id: number;
        status: import(".prisma/client").$Enums.PaymentStatus;
        paidAt: Date;
        notes: string | null;
        invoiceId: number;
        amount: import("@prisma/client/runtime/library").Decimal;
        mode: import(".prisma/client").$Enums.PaymentMode;
        reference: string | null;
    }>;
};
//# sourceMappingURL=invoices.service.d.ts.map