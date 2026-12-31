export declare const dashboardService: {
    getAdminStats(): Promise<{
        kpis: {
            monthlyRevenue: number;
            revenueGrowth: number;
            activeRepairs: number;
            todayAppointments: number;
            lowStockAlerts: number;
            unpaidInvoices: number;
            unpaidInvoiceBalance: number;
            totalClients: number;
            vehiclesTreatedThisMonth: number;
        };
        charts: {
            revenueByMonth: {
                month: string;
                revenue: number;
            }[];
            repairsByType: {
                type: string;
                count: bigint;
            }[];
            topParts: (import(".prisma/client").Prisma.PickEnumerable<import(".prisma/client").Prisma.UsedPartGroupByOutputType, "partId"[]> & {
                _sum: {
                    quantity: number | null;
                };
            })[];
        };
    }>;
    getMechanicStats(employeeId: number): Promise<{
        myTasks: ({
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
        } & {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            repairId: number;
            status: import(".prisma/client").$Enums.TaskStatus;
            description: string | null;
            title: string;
            completedAt: Date | null;
        })[];
        myRepairs: ({
            vehicle: {
                model: string;
                licensePlate: string;
                brand: string;
            };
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
        totalHoursWorked: number;
    }>;
};
//# sourceMappingURL=dashboard.service.d.ts.map