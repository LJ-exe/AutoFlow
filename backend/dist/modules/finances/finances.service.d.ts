import { ExpenseCategory, PaymentMode } from '@prisma/client';
export declare const financesService: {
    createExpense(data: {
        category: ExpenseCategory;
        description: string;
        amount: number;
        expenseDate: string;
        reference?: string;
        notes?: string;
    }): Promise<{
        createdAt: Date;
        updatedAt: Date;
        id: number;
        notes: string | null;
        amount: import("@prisma/client/runtime/library").Decimal;
        reference: string | null;
        description: string;
        category: import(".prisma/client").$Enums.ExpenseCategory;
        expenseDate: Date;
        recurringPeriod: string | null;
        recurringExpenseId: number | null;
        supplierPaymentId: number | null;
    }>;
    listExpenses(query: {
        category?: ExpenseCategory;
        from?: string;
        to?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        expenses: {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            notes: string | null;
            amount: import("@prisma/client/runtime/library").Decimal;
            reference: string | null;
            description: string;
            category: import(".prisma/client").$Enums.ExpenseCategory;
            expenseDate: Date;
            recurringPeriod: string | null;
            recurringExpenseId: number | null;
            supplierPaymentId: number | null;
        }[];
        total: number;
        page: number;
        limit: number;
    }>;
    getMonthlyReport(year: number, month: number): Promise<{
        period: {
            year: number;
            month: number;
            start: Date;
            end: Date;
        };
        revenue: {
            total: number;
            transactionCount: number;
        };
        expenses: {
            total: number;
            count: number;
            byCategory: {
                category: import(".prisma/client").$Enums.ExpenseCategory;
                total: number;
                count: number;
            }[];
        };
        profit: number;
        margin: number;
    }>;
    getAnnualReport(year: number): Promise<{
        year: number;
        months: {
            period: {
                year: number;
                month: number;
                start: Date;
                end: Date;
            };
            revenue: {
                total: number;
                transactionCount: number;
            };
            expenses: {
                total: number;
                count: number;
                byCategory: {
                    category: import(".prisma/client").$Enums.ExpenseCategory;
                    total: number;
                    count: number;
                }[];
            };
            profit: number;
            margin: number;
            month: number;
        }[];
        totals: {
            revenue: number;
            expenses: number;
            profit: number;
            margin: number;
        };
    }>;
    getClientReceivables(): Promise<{
        outstanding: number;
        client: {
            id: number;
            firstName: string;
            lastName: string;
            phone: string;
        };
        repair: {
            orderNumber: string;
        };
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
    }[]>;
    getSupplierDebts(): Promise<{
        paid: number;
        outstanding: number;
        supplier: {
            id: number;
            phone: string | null;
            name: string;
        };
        payments: {
            amount: import("@prisma/client/runtime/library").Decimal;
        }[];
        createdAt: Date;
        updatedAt: Date;
        id: number;
        status: import(".prisma/client").$Enums.PurchaseOrderStatus;
        totalAmount: import("@prisma/client/runtime/library").Decimal;
        notes: string | null;
        orderNumber: string;
        supplierId: number;
        orderedAt: Date | null;
        receivedAt: Date | null;
    }[]>;
    recordSupplierPayment(orderId: number, data: {
        amount: number;
        mode: PaymentMode;
        reference?: string;
        notes?: string;
    }): Promise<{
        id: number;
        paidAt: Date;
        notes: string | null;
        amount: import("@prisma/client/runtime/library").Decimal;
        mode: import(".prisma/client").$Enums.PaymentMode;
        reference: string | null;
        supplierId: number;
        purchaseOrderId: number | null;
    }>;
    listRecurringExpenses(): Promise<{
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        id: number;
        amount: import("@prisma/client/runtime/library").Decimal;
        description: string;
        category: import(".prisma/client").$Enums.ExpenseCategory;
        startsOn: Date;
        activeFrom: Date;
    }[]>;
    createRecurringExpense(data: {
        category: ExpenseCategory;
        description: string;
        amount: number;
        startsOn: string;
    }): Promise<{
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        id: number;
        amount: import("@prisma/client/runtime/library").Decimal;
        description: string;
        category: import(".prisma/client").$Enums.ExpenseCategory;
        startsOn: Date;
        activeFrom: Date;
    }>;
    setRecurringExpenseActive(id: number, isActive: boolean): Promise<{
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        id: number;
        amount: import("@prisma/client/runtime/library").Decimal;
        description: string;
        category: import(".prisma/client").$Enums.ExpenseCategory;
        startsOn: Date;
        activeFrom: Date;
    }>;
};
//# sourceMappingURL=finances.service.d.ts.map