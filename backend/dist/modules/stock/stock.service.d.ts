import { StockMovementType } from '@prisma/client';
export declare const stockService: {
    findAll(query: {
        search?: string;
        categoryId?: number;
        lowStock?: boolean;
        page?: number;
        limit?: number;
    }): Promise<{
        parts: {
            isLowStock: boolean;
            isOutOfStock: boolean;
            _count: {
                usedParts: number;
            };
            category: {
                name: string;
            } | null;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
            id: number;
            name: string;
            reference: string;
            qrCode: string | null;
            description: string | null;
            categoryId: number | null;
            barcode: string | null;
            quantityInStock: number;
            minimumStock: number;
            purchasePrice: import("@prisma/client/runtime/library").Decimal;
            salePrice: import("@prisma/client/runtime/library").Decimal;
            unit: string;
        }[];
        total: number;
        page: number;
        limit: number;
    }>;
    findLowStock(): Promise<({
        category: {
            name: string;
        } | null;
    } & {
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        id: number;
        name: string;
        reference: string;
        qrCode: string | null;
        description: string | null;
        categoryId: number | null;
        barcode: string | null;
        quantityInStock: number;
        minimumStock: number;
        purchasePrice: import("@prisma/client/runtime/library").Decimal;
        salePrice: import("@prisma/client/runtime/library").Decimal;
        unit: string;
    })[]>;
    findById(id: number): Promise<{
        isLowStock: boolean;
        category: {
            createdAt: Date;
            id: number;
            name: string;
        } | null;
        stockMovements: {
            createdAt: Date;
            id: number;
            notes: string | null;
            reference: string | null;
            quantity: number;
            partId: number;
            type: import(".prisma/client").$Enums.StockMovementType;
            balanceAfter: number;
            unitCost: import("@prisma/client/runtime/library").Decimal | null;
        }[];
        supplierOffers: ({
            supplier: {
                name: string;
            };
        } & {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            purchasePrice: import("@prisma/client/runtime/library").Decimal;
            partId: number;
            supplierId: number;
            leadTimeDays: number;
            minQuantity: number;
            isPreferred: boolean;
        })[];
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        id: number;
        name: string;
        reference: string;
        qrCode: string | null;
        description: string | null;
        categoryId: number | null;
        barcode: string | null;
        quantityInStock: number;
        minimumStock: number;
        purchasePrice: import("@prisma/client/runtime/library").Decimal;
        salePrice: import("@prisma/client/runtime/library").Decimal;
        unit: string;
    }>;
    create(data: {
        categoryId?: number;
        reference: string;
        name: string;
        description?: string;
        barcode?: string;
        minimumStock?: number;
        purchasePrice: number;
        salePrice: number;
        unit?: string;
        quantityInStock?: number;
    }): Promise<{
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        id: number;
        name: string;
        reference: string;
        qrCode: string | null;
        description: string | null;
        categoryId: number | null;
        barcode: string | null;
        quantityInStock: number;
        minimumStock: number;
        purchasePrice: import("@prisma/client/runtime/library").Decimal;
        salePrice: import("@prisma/client/runtime/library").Decimal;
        unit: string;
    }>;
    update(id: number, data: Partial<{
        name: string;
        description: string;
        minimumStock: number;
        purchasePrice: number;
        salePrice: number;
        categoryId: number;
    }>): Promise<{
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        id: number;
        name: string;
        reference: string;
        qrCode: string | null;
        description: string | null;
        categoryId: number | null;
        barcode: string | null;
        quantityInStock: number;
        minimumStock: number;
        purchasePrice: import("@prisma/client/runtime/library").Decimal;
        salePrice: import("@prisma/client/runtime/library").Decimal;
        unit: string;
    }>;
    adjustStock(partId: number, quantity: number, type: StockMovementType, notes?: string): Promise<{
        createdAt: Date;
        id: number;
        notes: string | null;
        reference: string | null;
        quantity: number;
        partId: number;
        type: import(".prisma/client").$Enums.StockMovementType;
        balanceAfter: number;
        unitCost: import("@prisma/client/runtime/library").Decimal | null;
    }>;
    archive(id: number): Promise<{
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        id: number;
        name: string;
        reference: string;
        qrCode: string | null;
        description: string | null;
        categoryId: number | null;
        barcode: string | null;
        quantityInStock: number;
        minimumStock: number;
        purchasePrice: import("@prisma/client/runtime/library").Decimal;
        salePrice: import("@prisma/client/runtime/library").Decimal;
        unit: string;
    }>;
    getMovements(partId: number): Promise<{
        createdAt: Date;
        id: number;
        notes: string | null;
        reference: string | null;
        quantity: number;
        partId: number;
        type: import(".prisma/client").$Enums.StockMovementType;
        balanceAfter: number;
        unitCost: import("@prisma/client/runtime/library").Decimal | null;
    }[]>;
    getCategories(): Promise<{
        createdAt: Date;
        id: number;
        name: string;
    }[]>;
    createCategory(name: string): Promise<{
        createdAt: Date;
        id: number;
        name: string;
    }>;
};
//# sourceMappingURL=stock.service.d.ts.map