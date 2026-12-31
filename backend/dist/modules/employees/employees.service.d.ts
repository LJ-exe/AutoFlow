export declare const employeesService: {
    createMechanic(data: {
        email: string;
        firstName: string;
        lastName: string;
        phone?: string;
        specialty?: string;
    }): Promise<{
        user: {
            email: string;
            role: import(".prisma/client").$Enums.Role;
            isActive: boolean;
        };
        createdAt: Date;
        updatedAt: Date;
        id: number;
        firstName: string;
        lastName: string;
        phone: string | null;
        avatarUrl: string | null;
        specialty: string | null;
        bio: string | null;
        isAvailable: boolean;
        hiredAt: Date;
        userId: number;
    }>;
};
//# sourceMappingURL=employees.service.d.ts.map