import { Role } from '@prisma/client';
export interface RegisterInput {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role?: Role;
}
export interface LoginInput {
    email: string;
    password: string;
}
export declare const authService: {
    register(input: RegisterInput): Promise<{
        user: {
            id: number;
            email: string;
            role: import(".prisma/client").$Enums.Role;
            isActive: boolean;
            createdAt: Date;
            profile: {
                firstName: string;
                lastName: string;
                phone: string;
            } | {
                firstName: string;
                lastName: string;
                specialty?: string | null;
            } | null;
        };
        token: string;
    }>;
    login(input: LoginInput): Promise<{
        user: {
            id: number;
            email: string;
            role: import(".prisma/client").$Enums.Role;
            isActive: boolean;
            createdAt: Date;
            profile: {
                firstName: string;
                lastName: string;
                phone: string;
            } | {
                firstName: string;
                lastName: string;
                specialty?: string | null;
            } | null;
        };
        token: string;
    }>;
    getProfile(userId: number): Promise<{
        id: number;
        email: string;
        role: import(".prisma/client").$Enums.Role;
        isActive: boolean;
        createdAt: Date;
        profile: {
            firstName: string;
            lastName: string;
            phone: string;
        } | {
            firstName: string;
            lastName: string;
            specialty?: string | null;
        } | null;
    }>;
    updateProfile(userId: number, data: {
        firstName?: string;
        lastName?: string;
        phone?: string;
    }): Promise<{
        id: number;
        email: string;
        role: import(".prisma/client").$Enums.Role;
        isActive: boolean;
        createdAt: Date;
        profile: {
            firstName: string;
            lastName: string;
            phone: string;
        } | {
            firstName: string;
            lastName: string;
            specialty?: string | null;
        } | null;
    }>;
    changePassword(userId: number, currentPassword: string, newPassword: string): Promise<void>;
};
//# sourceMappingURL=auth.service.d.ts.map