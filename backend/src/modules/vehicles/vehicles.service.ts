import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { generateQRCode } from '../../utils/generators';
import { FuelType } from '@prisma/client';

function mechanicVehicleScope(mechanicUserId?: number): Prisma.VehicleWhereInput {
  return mechanicUserId
    ? { repairs: { some: { assignments: { some: { employee: { userId: mechanicUserId } } } } } }
    : {};
}

export interface CreateVehicleInput {
  clientId: number;
  licensePlate: string;
  brand: string;
  model: string;
  year: number;
  fuelType?: FuelType;
  engineSize?: string;
  vin?: string;
  mileage?: number;
  color?: string;
  notes?: string;
}

export const vehiclesService = {
  async findAll(query: { clientId?: number; search?: string; page?: number; limit?: number; mechanicUserId?: number }) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, query.limit || 20);
    const skip = (page - 1) * limit;

    const where: Prisma.VehicleWhereInput = { isActive: true, ...mechanicVehicleScope(query.mechanicUserId) };
    if (query.clientId) where.clientId = query.clientId;
    if (query.search) {
      where.OR = [
        { licensePlate: { contains: query.search } },
        { brand: { contains: query.search } },
        { model: { contains: query.search } },
        { vin: { contains: query.search } },
      ];
    }

    const [vehicles, total] = await Promise.all([
      prisma.vehicle.findMany({
        where,
        skip,
        take: limit,
        include: {
          client: { select: { firstName: true, lastName: true, phone: true } },
          _count: { select: { repairs: true, appointments: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.vehicle.count({ where }),
    ]);

    return { vehicles, total, page, limit };
  },

  async findByPlate(plate: string, mechanicUserId?: number) {
    return prisma.vehicle.findFirst({
      where: { licensePlate: { equals: plate }, isActive: true, ...mechanicVehicleScope(mechanicUserId) },
      include: {
        client: { select: { id: true, firstName: true, lastName: true, phone: true } },
      },
    });
  },

  async findById(id: number, mechanicUserId?: number) {
    const vehicle = await prisma.vehicle.findFirst({
      where: { id, ...mechanicVehicleScope(mechanicUserId) },
      include: {
        client: { select: { id: true, firstName: true, lastName: true, phone: true } },
        repairs: {
          ...(mechanicUserId ? {
            where: { assignments: { some: { employee: { userId: mechanicUserId } } } },
          } : {}),
          include: { invoice: { select: { status: true, totalAmount: true } } },
          orderBy: { createdAt: 'desc' },
        },
        diagnostics: { orderBy: { createdAt: 'desc' }, take: 5 },
        appointments: { orderBy: { appointmentDate: 'desc' }, take: 5 },
        photos: true,
        maintenanceLogs: { orderBy: { serviceDate: 'desc' } },
        maintenanceReminders: { where: { isSent: false } },
      },
    });
    if (!vehicle) throw new Error('NOT_FOUND');
    return vehicle;
  },

  async create(data: CreateVehicleInput) {
    const existing = await prisma.vehicle.findUnique({
      where: { licensePlate: data.licensePlate },
    });
    if (existing) throw new Error('PLATE_EXISTS');

    const qrCode = generateQRCode('VH');
    return prisma.vehicle.create({
      data: { ...data, qrCode },
      include: {
        client: { select: { firstName: true, lastName: true } },
      },
    });
  },

  async update(id: number, data: Partial<CreateVehicleInput>) {
    const vehicle = await prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) throw new Error('NOT_FOUND');
    return prisma.vehicle.update({ where: { id }, data });
  },

  async archive(id: number) {
    const vehicle = await prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) throw new Error('NOT_FOUND');
    return prisma.vehicle.update({ where: { id }, data: { isActive: false } });
  },

  async addMaintenanceLog(vehicleId: number, data: {
    operation: string;
    mileageAtService: number;
    serviceDate: string;
    nextMileage?: number;
    nextDate?: string;
    notes?: string;
  }, mechanicUserId?: number) {
    if (mechanicUserId && !(await prisma.vehicle.findFirst({
      where: { id: vehicleId, ...mechanicVehicleScope(mechanicUserId) },
      select: { id: true },
    }))) throw new Error('NOT_FOUND');
    return prisma.maintenanceLog.create({
      data: {
        vehicleId,
        operation: data.operation,
        mileageAtService: data.mileageAtService,
        serviceDate: new Date(data.serviceDate),
        nextMileage: data.nextMileage,
        nextDate: data.nextDate ? new Date(data.nextDate) : undefined,
        notes: data.notes,
      },
    });
  },
};
