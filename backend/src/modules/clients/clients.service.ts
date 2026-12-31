import { prisma } from '../../config/database';
import { generateQRCode } from '../../utils/generators';

export const clientsService = {
  async findAll(query: { search?: string; page?: number; limit?: number }) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, query.limit || 20);
    const skip = (page - 1) * limit;

    const where = query.search
      ? {
          isActive: true,
          OR: [
            { firstName: { contains: query.search } },
            { lastName: { contains: query.search } },
            { phone: { contains: query.search } },
            { user: { email: { contains: query.search } } },
          ],
        }
      : { isActive: true };

    const [clients, total] = await Promise.all([
      prisma.client.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: { select: { email: true, lastLoginAt: true } },
          _count: { select: { vehicles: true, invoices: true } },
        },
        orderBy: { lastName: 'asc' },
      }),
      prisma.client.count({ where }),
    ]);

    return { clients, total, page, limit };
  },

  async findById(id: number) {
    const client = await prisma.client.findUnique({
      where: { id },
      include: {
        user: { select: { email: true, lastLoginAt: true, isActive: true } },
        vehicles: { where: { isActive: true } },
        invoices: {
          include: { payments: true },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        reviews: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });
    if (!client) throw new Error('NOT_FOUND');

    // Calculer les créances
    const totalInvoiced = client.invoices.reduce(
      (sum, inv) => sum + Number(inv.totalAmount),
      0
    );
    const totalPaid = client.invoices.reduce(
      (sum, inv) => sum + Number(inv.paidAmount),
      0
    );
    const outstanding = totalInvoiced - totalPaid;

    return { ...client, totalInvoiced, totalPaid, outstanding };
  },

  async create(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone: string;
    address?: string;
    existingVehicleId?: number;
    vehicle?: {
      licensePlate: string;
      brand: string;
      model: string;
      year: number;
      fuelType?: 'GASOLINE' | 'DIESEL' | 'HYBRID' | 'ELECTRIC' | 'LPG' | 'OTHER';
      vin?: string;
      mileage?: number;
      color?: string;
    };
  }) {
    if (data.existingVehicleId && data.vehicle) throw new Error('VEHICLE_OPTIONS_CONFLICT');

    // Delegate to authService.register with CLIENT role
    const bcrypt = await import('bcryptjs');
    const passwordHash = await bcrypt.hash(data.password || 'client123', 12);

    return prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          passwordHash,
          role: 'CLIENT',
          client: {
            create: {
              firstName: data.firstName,
              lastName: data.lastName,
              phone: data.phone,
              address: data.address,
            },
          },
        },
        include: { client: true },
      });

      if (!user.client) throw new Error('CLIENT_CREATE_FAILED');

      if (data.existingVehicleId) {
        const vehicle = await tx.vehicle.findUnique({
          where: { id: data.existingVehicleId },
          select: { id: true, isActive: true },
        });
        if (!vehicle || !vehicle.isActive) throw new Error('VEHICLE_NOT_FOUND');
        await tx.vehicle.update({
          where: { id: vehicle.id },
          data: { clientId: user.client.id },
        });
      } else if (data.vehicle) {
        const vehicleData = {
          ...data.vehicle,
          vin: data.vehicle.vin?.trim() || undefined,
          color: data.vehicle.color?.trim() || undefined,
        };
        const duplicatePlate = await tx.vehicle.findUnique({
          where: { licensePlate: vehicleData.licensePlate },
          select: { id: true },
        });
        if (duplicatePlate) throw new Error('PLATE_EXISTS');
        if (vehicleData.vin) {
          const duplicateVin = await tx.vehicle.findUnique({
            where: { vin: vehicleData.vin },
            select: { id: true },
          });
          if (duplicateVin) throw new Error('VIN_EXISTS');
        }

        await tx.vehicle.create({
          data: {
            ...vehicleData,
            clientId: user.client.id,
            qrCode: generateQRCode('VH'),
          },
        });
      }

      return tx.client.findUniqueOrThrow({
        where: { id: user.client.id },
        include: {
          user: { select: { email: true } },
          vehicles: { where: { isActive: true } },
          _count: { select: { vehicles: true, invoices: true } },
        },
      });
    });
  },

  async update(id: number, data: Partial<{ firstName: string; lastName: string; phone: string; address: string }>) {
    const client = await prisma.client.findUnique({ where: { id } });
    if (!client) throw new Error('NOT_FOUND');
    return prisma.client.update({ where: { id }, data });
  },

  async archive(id: number) {
    const client = await prisma.client.findUnique({ where: { id } });
    if (!client) throw new Error('NOT_FOUND');
    return prisma.client.update({ where: { id }, data: { isActive: false } });
  },

  async getRepairHistory(clientId: number) {
    const vehicles = await prisma.vehicle.findMany({
      where: { clientId },
      select: { id: true },
    });
    const vehicleIds = vehicles.map(v => v.id);

    return prisma.repair.findMany({
      where: { vehicleId: { in: vehicleIds } },
      include: {
        vehicle: { select: { licensePlate: true, brand: true, model: true } },
        invoice: { select: { totalAmount: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  },
};
