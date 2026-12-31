import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/database';
import { jwtConfig } from '../../config/jwt';
import { Role } from '@prisma/client';
import { AuthPayload } from '../../middleware/auth';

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

export const authService = {
  async register(input: RegisterInput) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw new Error('EMAIL_TAKEN');

    const passwordHash = await bcrypt.hash(input.password, 12);
    const role = input.role || Role.CLIENT;

    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        role,
        ...(role === Role.CLIENT
          ? {
              client: {
                create: {
                  firstName: input.firstName,
                  lastName: input.lastName,
                  phone: input.phone || '',
                },
              },
            }
          : {
              employee: {
                create: {
                  firstName: input.firstName,
                  lastName: input.lastName,
                  phone: input.phone,
                },
              },
            }),
      },
      include: { client: true, employee: true },
    });

    const token = generateToken(user.id, user.role, user.email);
    return { user: sanitizeUser(user), token };
  },

  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
      include: { client: true, employee: true },
    });

    if (!user) throw new Error('INVALID_CREDENTIALS');
    if (!user.isActive) throw new Error('ACCOUNT_DISABLED');

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) throw new Error('INVALID_CREDENTIALS');

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = generateToken(user.id, user.role, user.email);
    return { user: sanitizeUser(user), token };
  },

  async getProfile(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { client: true, employee: true },
    });
    if (!user) throw new Error('NOT_FOUND');
    return sanitizeUser(user);
  },

  async updateProfile(
    userId: number,
    data: { firstName?: string; lastName?: string; phone?: string }
  ) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { client: true, employee: true },
    });
    if (!user) throw new Error('NOT_FOUND');

    if (user.client) {
      await prisma.client.update({ where: { userId }, data });
    } else if (user.employee) {
      await prisma.employee.update({ where: { userId }, data });
    }

    return this.getProfile(userId);
  },

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('NOT_FOUND');

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw new Error('INVALID_PASSWORD');

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  },
};

function generateToken(userId: number, role: Role, email: string): string {
  const payload: AuthPayload = { userId, role, email };
  return jwt.sign(payload, jwtConfig.secret, { expiresIn: jwtConfig.expiresIn } as jwt.SignOptions);
}

function sanitizeUser(user: {
  id: number;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: Date;
  client?: { firstName: string; lastName: string; phone: string } | null;
  employee?: { firstName: string; lastName: string; specialty?: string | null } | null;
}) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    profile: user.client || user.employee || null,
  };
}
