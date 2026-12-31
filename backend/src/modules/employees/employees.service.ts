import bcrypt from 'bcryptjs';
import { Prisma, Role } from '@prisma/client';
import { prisma } from '../../config/database';

const DEFAULT_MECHANIC_PASSWORD = 'macnicien123';

export const employeesService = {
  async createMechanic(data: {
    email: string;
    firstName: string;
    lastName: string;
    phone?: string;
    specialty?: string;
  }) {
    const passwordHash = await bcrypt.hash(DEFAULT_MECHANIC_PASSWORD, 12);

    try {
      const user = await prisma.user.create({
        data: {
          email: data.email,
          passwordHash,
          role: Role.MECHANIC,
          employee: {
            create: {
              firstName: data.firstName,
              lastName: data.lastName,
              phone: data.phone,
              specialty: data.specialty,
            },
          },
        },
        include: {
          employee: true,
        },
      });

      if (!user.employee) throw new Error('EMPLOYEE_PROFILE_CREATE_FAILED');
      return {
        ...user.employee,
        user: { email: user.email, role: user.role, isActive: user.isActive },
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new Error('EMAIL_TAKEN');
      }
      throw error;
    }
  },
};
