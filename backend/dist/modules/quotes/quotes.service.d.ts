import { QuoteStatus } from '@prisma/client';
export declare const quotesService: {
    findAll(query: {
        repairId?: number;
        status?: QuoteStatus;
        page?: number;
        limit?: number;
    }): Promise<{
        quotes: ({
            repair: {
                vehicle: {
                    client: {
                        firstName: string;
                        lastName: string;
                    };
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
            lines: {
                createdAt: Date;
                id: number;
                discount: import("@prisma/client/runtime/library").Decimal;
                description: string;
                quantity: import("@prisma/client/runtime/library").Decimal;
                partId: number | null;
                unitPrice: import("@prisma/client/runtime/library").Decimal;
                totalPrice: import("@prisma/client/runtime/library").Decimal;
                quoteId: number;
            }[];
        } & {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            repairId: number;
            status: import(".prisma/client").$Enums.QuoteStatus;
            subtotal: import("@prisma/client/runtime/library").Decimal;
            taxRate: import("@prisma/client/runtime/library").Decimal;
            taxAmount: import("@prisma/client/runtime/library").Decimal;
            discount: import("@prisma/client/runtime/library").Decimal;
            totalAmount: import("@prisma/client/runtime/library").Decimal;
            sentAt: Date | null;
            quoteNumber: string;
            validUntil: Date | null;
            clientNote: string | null;
            respondedAt: Date | null;
        })[];
        total: number;
        page: number;
        limit: number;
    }>;
    findById(id: number): Promise<{
        repair: {
            vehicle: {
                client: {
                    id: number;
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
        lines: ({
            part: {
                name: string;
                reference: string;
            } | null;
        } & {
            createdAt: Date;
            id: number;
            discount: import("@prisma/client/runtime/library").Decimal;
            description: string;
            quantity: import("@prisma/client/runtime/library").Decimal;
            partId: number | null;
            unitPrice: import("@prisma/client/runtime/library").Decimal;
            totalPrice: import("@prisma/client/runtime/library").Decimal;
            quoteId: number;
        })[];
    } & {
        createdAt: Date;
        updatedAt: Date;
        id: number;
        repairId: number;
        status: import(".prisma/client").$Enums.QuoteStatus;
        subtotal: import("@prisma/client/runtime/library").Decimal;
        taxRate: import("@prisma/client/runtime/library").Decimal;
        taxAmount: import("@prisma/client/runtime/library").Decimal;
        discount: import("@prisma/client/runtime/library").Decimal;
        totalAmount: import("@prisma/client/runtime/library").Decimal;
        sentAt: Date | null;
        quoteNumber: string;
        validUntil: Date | null;
        clientNote: string | null;
        respondedAt: Date | null;
    }>;
    create(repairId: number): Promise<{
        lines: {
            createdAt: Date;
            id: number;
            discount: import("@prisma/client/runtime/library").Decimal;
            description: string;
            quantity: import("@prisma/client/runtime/library").Decimal;
            partId: number | null;
            unitPrice: import("@prisma/client/runtime/library").Decimal;
            totalPrice: import("@prisma/client/runtime/library").Decimal;
            quoteId: number;
        }[];
    } & {
        createdAt: Date;
        updatedAt: Date;
        id: number;
        repairId: number;
        status: import(".prisma/client").$Enums.QuoteStatus;
        subtotal: import("@prisma/client/runtime/library").Decimal;
        taxRate: import("@prisma/client/runtime/library").Decimal;
        taxAmount: import("@prisma/client/runtime/library").Decimal;
        discount: import("@prisma/client/runtime/library").Decimal;
        totalAmount: import("@prisma/client/runtime/library").Decimal;
        sentAt: Date | null;
        quoteNumber: string;
        validUntil: Date | null;
        clientNote: string | null;
        respondedAt: Date | null;
    }>;
    addLine(quoteId: number, data: {
        partId?: number;
        description: string;
        quantity: number;
        unitPrice: number;
        discount?: number;
    }): Promise<{
        createdAt: Date;
        id: number;
        discount: import("@prisma/client/runtime/library").Decimal;
        description: string;
        quantity: import("@prisma/client/runtime/library").Decimal;
        partId: number | null;
        unitPrice: import("@prisma/client/runtime/library").Decimal;
        totalPrice: import("@prisma/client/runtime/library").Decimal;
        quoteId: number;
    }>;
    removeLine(lineId: number): Promise<void>;
    recalculate(quoteId: number): Promise<{
        createdAt: Date;
        updatedAt: Date;
        id: number;
        repairId: number;
        status: import(".prisma/client").$Enums.QuoteStatus;
        subtotal: import("@prisma/client/runtime/library").Decimal;
        taxRate: import("@prisma/client/runtime/library").Decimal;
        taxAmount: import("@prisma/client/runtime/library").Decimal;
        discount: import("@prisma/client/runtime/library").Decimal;
        totalAmount: import("@prisma/client/runtime/library").Decimal;
        sentAt: Date | null;
        quoteNumber: string;
        validUntil: Date | null;
        clientNote: string | null;
        respondedAt: Date | null;
    } | undefined>;
    send(id: number): Promise<{
        createdAt: Date;
        updatedAt: Date;
        id: number;
        repairId: number;
        status: import(".prisma/client").$Enums.QuoteStatus;
        subtotal: import("@prisma/client/runtime/library").Decimal;
        taxRate: import("@prisma/client/runtime/library").Decimal;
        taxAmount: import("@prisma/client/runtime/library").Decimal;
        discount: import("@prisma/client/runtime/library").Decimal;
        totalAmount: import("@prisma/client/runtime/library").Decimal;
        sentAt: Date | null;
        quoteNumber: string;
        validUntil: Date | null;
        clientNote: string | null;
        respondedAt: Date | null;
    }>;
    respond(id: number, accepted: boolean): Promise<{
        accepted: boolean;
        quoteId: number;
    }>;
};
//# sourceMappingURL=quotes.service.d.ts.map