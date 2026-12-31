import {
  PrismaClient,
  Role,
  FuelType,
  AppointmentStatus,
  RepairStatus,
  Priority,
  DiagnosticStatus,
  TaskStatus,
  QuoteStatus,
  InvoiceStatus,
  PaymentMode,
  PaymentStatus,
  ExpenseCategory,
  StockMovementType,
} from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function daysFromNow(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

async function upsertRepairTask(
  repairId: number,
  title: string,
  description: string,
  status: TaskStatus,
  completedAt: Date | null = null,
) {
  const existing = await prisma.repairTask.findFirst({ where: { repairId, title } });
  const data = { description, status, completedAt };
  return existing
    ? prisma.repairTask.update({ where: { id: existing.id }, data })
    : prisma.repairTask.create({ data: { repairId, title, ...data } });
}

async function upsertUsedPart(repairId: number, partId: number, quantity: number, unitPrice: number) {
  const existing = await prisma.usedPart.findFirst({ where: { repairId, partId } });
  const data = { quantity, unitPrice, totalPrice: quantity * unitPrice };
  return existing
    ? prisma.usedPart.update({ where: { id: existing.id }, data })
    : prisma.usedPart.create({ data: { repairId, partId, ...data } });
}

async function upsertStockMovement(
  partId: number,
  reference: string,
  quantity: number,
  balanceAfter: number,
  unitCost: number,
) {
  const existing = await prisma.stockMovement.findFirst({
    where: { partId, type: StockMovementType.EXIT, reference },
  });
  const data = {
    type: StockMovementType.EXIT,
    quantity,
    balanceAfter,
    unitCost,
    notes: `Utilisé pour le dossier ${reference}`,
  };
  return existing
    ? prisma.stockMovement.update({ where: { id: existing.id }, data })
    : prisma.stockMovement.create({ data: { partId, reference, ...data } });
}

async function upsertQuoteLine(
  quoteId: number,
  line: { partId?: number; description: string; quantity: number; unitPrice: number; discount?: number },
) {
  const existing = await prisma.quoteLine.findFirst({ where: { quoteId, description: line.description } });
  const discount = line.discount ?? 0;
  const data = {
    partId: line.partId ?? null,
    quantity: line.quantity,
    unitPrice: line.unitPrice,
    discount,
    totalPrice: line.quantity * line.unitPrice * (1 - discount / 100),
  };
  return existing
    ? prisma.quoteLine.update({ where: { id: existing.id }, data })
    : prisma.quoteLine.create({ data: { quoteId, description: line.description, ...data } });
}

async function upsertMaintenanceLog(
  vehicleId: number,
  operation: string,
  mileageAtService: number,
  serviceDate: Date,
  nextMileage: number,
  nextDate: Date,
  notes: string,
) {
  const existing = await prisma.maintenanceLog.findFirst({ where: { vehicleId, operation } });
  const data = { mileageAtService, serviceDate, nextMileage, nextDate, notes };
  return existing
    ? prisma.maintenanceLog.update({ where: { id: existing.id }, data })
    : prisma.maintenanceLog.create({ data: { vehicleId, operation, ...data } });
}

async function upsertMaintenanceReminder(vehicleId: number, operation: string, dueMileage: number, dueDate: Date) {
  const existing = await prisma.maintenanceReminder.findFirst({ where: { vehicleId, operation } });
  const data = { dueMileage, dueDate, isSent: false, sentAt: null };
  return existing
    ? prisma.maintenanceReminder.update({ where: { id: existing.id }, data })
    : prisma.maintenanceReminder.create({ data: { vehicleId, operation, ...data } });
}

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.AUTOFLOW_ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Demo seed is disabled in production. Set AUTOFLOW_ALLOW_DEMO_SEED=true to opt in.');
  }

  console.log('🌱 Démarrage du seed de démonstration...');

  // ─── Users ──────────────────────────────────────────────────
  const adminPass = await bcrypt.hash('Admin123!', 12);
  const staffPass = await bcrypt.hash('Staff123!', 12);
  const clientPass = await bcrypt.hash('Client123!', 12);

  // Admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@autoflow.ma' },
    update: {},
    create: {
      email: 'admin@autoflow.ma',
      passwordHash: adminPass,
      role: Role.ADMIN,
      employee: {
        create: {
          firstName: 'Mohammed',
          lastName: 'Alami',
          phone: '0661000001',
          specialty: 'Direction',
        },
      },
    },
  });

  // Réceptionniste
  const receptionist = await prisma.user.upsert({
    where: { email: 'receptionniste@autoflow.ma' },
    update: {},
    create: {
      email: 'receptionniste@autoflow.ma',
      passwordHash: staffPass,
      role: Role.RECEPTIONIST,
      employee: {
        create: {
          firstName: 'Fatima',
          lastName: 'Benali',
          phone: '0661000002',
          specialty: 'Accueil',
        },
      },
    },
  });

  // Mécanicien 1
  const mech1 = await prisma.user.upsert({
    where: { email: 'mech1@autoflow.ma' },
    update: {},
    create: {
      email: 'mech1@autoflow.ma',
      passwordHash: staffPass,
      role: Role.MECHANIC,
      employee: {
        create: {
          firstName: 'Youssef',
          lastName: 'Bennani',
          phone: '0661000003',
          specialty: 'Mécanique générale',
        },
      },
    },
  });

  // Mécanicien 2
  const mech2 = await prisma.user.upsert({
    where: { email: 'mech2@autoflow.ma' },
    update: {},
    create: {
      email: 'mech2@autoflow.ma',
      passwordHash: staffPass,
      role: Role.MECHANIC,
      employee: {
        create: {
          firstName: 'Karim',
          lastName: 'Zouheir',
          phone: '0661000004',
          specialty: 'Électricité automobile',
        },
      },
    },
  });

  // Responsable stock
  await prisma.user.upsert({
    where: { email: 'stock@autoflow.ma' },
    update: {},
    create: {
      email: 'stock@autoflow.ma',
      passwordHash: staffPass,
      role: Role.STOCK_MANAGER,
      employee: {
        create: {
          firstName: 'Nadia',
          lastName: 'Chraibi',
          phone: '0661000005',
          specialty: 'Gestion des stocks',
        },
      },
    },
  });

  // Client 1
  const client1 = await prisma.user.upsert({
    where: { email: 'client1@example.ma' },
    update: {},
    create: {
      email: 'client1@example.ma',
      passwordHash: clientPass,
      role: Role.CLIENT,
      client: {
        create: {
          firstName: 'Ahmed',
          lastName: 'Bouazza',
          phone: '0612345678',
          address: '12 Rue Hassan II, Casablanca',
        },
      },
    },
    include: { client: true },
  });

  // Client 2
  const client2 = await prisma.user.upsert({
    where: { email: 'client2@example.ma' },
    update: {},
    create: {
      email: 'client2@example.ma',
      passwordHash: clientPass,
      role: Role.CLIENT,
      client: {
        create: {
          firstName: 'Sara',
          lastName: 'El Idrissi',
          phone: '0623456789',
          address: '45 Boulevard Mohamed V, Rabat',
        },
      },
    },
    include: { client: true },
  });

  // ─── Part Categories ────────────────────────────────────────
  const categories = await Promise.all([
    prisma.partCategory.upsert({ where: { name: 'Freinage' }, update: {}, create: { name: 'Freinage' } }),
    prisma.partCategory.upsert({ where: { name: 'Moteur' }, update: {}, create: { name: 'Moteur' } }),
    prisma.partCategory.upsert({ where: { name: 'Filtres' }, update: {}, create: { name: 'Filtres' } }),
    prisma.partCategory.upsert({ where: { name: 'Suspension' }, update: {}, create: { name: 'Suspension' } }),
    prisma.partCategory.upsert({ where: { name: 'Électrique' }, update: {}, create: { name: 'Électrique' } }),
  ]);

  // ─── Parts ──────────────────────────────────────────────────
  const partsData = [
    { ref: 'FR-001', name: 'Plaquettes de frein avant', catIdx: 0, buy: 120, sell: 220, qty: 15, min: 5 },
    { ref: 'FR-002', name: 'Disque de frein', catIdx: 0, buy: 280, sell: 450, qty: 8, min: 3 },
    { ref: 'MT-001', name: 'Huile moteur 5W30 (5L)', catIdx: 1, buy: 85, sell: 150, qty: 25, min: 10 },
    { ref: 'FL-001', name: 'Filtre à huile', catIdx: 2, buy: 25, sell: 55, qty: 20, min: 8 },
    { ref: 'FL-002', name: 'Filtre à air', catIdx: 2, buy: 35, sell: 70, qty: 12, min: 5 },
    { ref: 'FL-003', name: 'Filtre habitacle', catIdx: 2, buy: 30, sell: 65, qty: 10, min: 4 },
    { ref: 'SU-001', name: 'Amortisseur avant', catIdx: 3, buy: 350, sell: 580, qty: 4, min: 2 },
    { ref: 'EL-001', name: 'Batterie 60Ah', catIdx: 4, buy: 450, sell: 750, qty: 3, min: 2 },
    { ref: 'EL-002', name: 'Bougie d\'allumage', catIdx: 4, buy: 45, sell: 85, qty: 20, min: 8 },
    { ref: 'MT-002', name: 'Courroie de distribution', catIdx: 1, buy: 180, sell: 320, qty: 6, min: 3 },
  ];

  const demoUsedQuantities: Record<string, number> = {
    'FR-001': 2,
    'FR-002': 1,
    'MT-001': 1,
    'FL-001': 1,
    'EL-001': 1,
  };
  const parts = await Promise.all(
    partsData.map(p =>
      prisma.part.upsert({
        where: { reference: p.ref },
        update: { quantityInStock: p.qty - (demoUsedQuantities[p.ref] || 0) },
        create: {
          reference: p.ref,
          name: p.name,
          categoryId: categories[p.catIdx].id,
          purchasePrice: p.buy,
          salePrice: p.sell,
          quantityInStock: p.qty - (demoUsedQuantities[p.ref] || 0),
          minimumStock: p.min,
          qrCode: `PT-${Date.now()}-${p.ref}`,
        },
      })
    )
  );

  // ─── Supplier ───────────────────────────────────────────────
  const supplier = await prisma.supplier.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'AutoParts Maroc',
      phone: '0522334455',
      email: 'commandes@autoparts.ma',
      address: 'Zone Industrielle Ain Sebaa, Casablanca',
    },
  }).catch(() =>
    prisma.supplier.create({
      data: {
        name: 'AutoParts Maroc',
        phone: '0522334455',
        email: 'commandes@autoparts.ma',
        address: 'Zone Industrielle Ain Sebaa, Casablanca',
      },
    })
  );

  // ─── Vehicles ───────────────────────────────────────────────
  const v1 = await prisma.vehicle.upsert({
    where: { licensePlate: '12345-A-1' },
    update: {},
    create: {
      clientId: client1.client!.id,
      licensePlate: '12345-A-1',
      brand: 'Volkswagen',
      model: 'Golf 7',
      year: 2018,
      fuelType: FuelType.GASOLINE,
      mileage: 85000,
      vin: 'WVWZZZ1KZAW123456',
      color: 'Gris',
      qrCode: 'VH-001-GOLF7-2018',
    },
  });

  const v2 = await prisma.vehicle.upsert({
    where: { licensePlate: '67890-B-2' },
    update: {},
    create: {
      clientId: client2.client!.id,
      licensePlate: '67890-B-2',
      brand: 'Dacia',
      model: 'Logan',
      year: 2020,
      fuelType: FuelType.DIESEL,
      mileage: 42000,
      color: 'Blanc',
      qrCode: 'VH-002-LOGAN-2020',
    },
  });

  // ─── Appointment ────────────────────────────────────────────
  const mech1Employee = await prisma.employee.findUnique({ where: { userId: mech1.id } });
  const mech2Employee = await prisma.employee.findUnique({ where: { userId: mech2.id } });
  if (!mech1Employee || !mech2Employee) throw new Error('Demo mechanics must have employee profiles.');

  const appointmentData = {
    clientId: client1.client!.id,
    vehicleId: v1.id,
    employeeId: mech1Employee.id,
    appointmentDate: daysFromNow(0),
    durationMinutes: 120,
    interventionType: 'Vidange + Révision',
    description: 'Vidange, remplacement des filtres et contrôle des points de sécurité.',
    status: AppointmentStatus.CONFIRMED,
    confirmedAt: new Date(),
    cancelledAt: null,
  };
  appointmentData.appointmentDate.setHours(14, 0, 0, 0);
  const existingAppointment = await prisma.appointment.findFirst({
    where: {
      clientId: client1.client!.id,
      vehicleId: v1.id,
      interventionType: appointmentData.interventionType,
    },
  });
  const appointment = existingAppointment
    ? await prisma.appointment.update({ where: { id: existingAppointment.id }, data: appointmentData })
    : await prisma.appointment.create({ data: appointmentData });

  const partsByReference = new Map(parts.map(part => [part.reference, part] as const));
  const getPart = (reference: string) => {
    const part = partsByReference.get(reference);
    if (!part) throw new Error(`Missing demo part ${reference}.`);
    return part;
  };

  // ─── Workshop repairs ──────────────────────────────────────
  const repair1Data = {
    vehicleId: v1.id,
    appointmentId: appointment.id,
    orderNumber: 'REP-DEMO-001',
    priority: Priority.HIGH,
    status: RepairStatus.IN_PROGRESS,
    description: 'Révision moteur et remplacement de la courroie de distribution.',
    startDate: daysFromNow(-2),
    endDate: null,
    laborCostTotal: 1200,
    partsCostTotal: 205,
  };
  const repair1 = await prisma.repair.upsert({
    where: { orderNumber: repair1Data.orderNumber },
    update: repair1Data,
    create: repair1Data,
  });

  const repair2Data = {
    vehicleId: v2.id,
    appointmentId: null,
    orderNumber: 'REP-DEMO-002',
    priority: Priority.NORMAL,
    status: RepairStatus.QUOTED,
    description: 'Diagnostic de patinage de l’embrayage et estimation du remplacement.',
    startDate: null,
    endDate: null,
    laborCostTotal: 1200,
    partsCostTotal: 1550,
  };
  const repair2 = await prisma.repair.upsert({
    where: { orderNumber: repair2Data.orderNumber },
    update: repair2Data,
    create: repair2Data,
  });

  const repair3Data = {
    vehicleId: v2.id,
    appointmentId: null,
    orderNumber: 'REP-DEMO-003',
    priority: Priority.NORMAL,
    status: RepairStatus.DELIVERED,
    description: 'Remplacement des disques et plaquettes de frein avant.',
    startDate: daysFromNow(-9),
    endDate: daysFromNow(-7),
    deliveredAt: daysFromNow(-6),
    laborCostTotal: 900,
    partsCostTotal: 890,
  };
  const repair3 = await prisma.repair.upsert({
    where: { orderNumber: repair3Data.orderNumber },
    update: repair3Data,
    create: repair3Data,
  });

  const repair4Data = {
    vehicleId: v1.id,
    appointmentId: null,
    orderNumber: 'REP-DEMO-004',
    priority: Priority.HIGH,
    status: RepairStatus.COMPLETED,
    description: 'Contrôle du circuit de charge et remplacement de la batterie.',
    startDate: daysFromNow(-16),
    endDate: daysFromNow(-13),
    qualityCheckAt: daysFromNow(-13),
    laborCostTotal: 450,
    partsCostTotal: 750,
  };
  const repair4 = await prisma.repair.upsert({
    where: { orderNumber: repair4Data.orderNumber },
    update: repair4Data,
    create: repair4Data,
  });

  await Promise.all([
    prisma.repairAssignment.upsert({
      where: { repairId_employeeId: { repairId: repair1.id, employeeId: mech1Employee.id } },
      update: { hoursWorked: 2.5, hourlyRate: 400, notes: 'Révision et calage moteur' },
      create: { repairId: repair1.id, employeeId: mech1Employee.id, hoursWorked: 2.5, hourlyRate: 400, notes: 'Révision et calage moteur' },
    }),
    prisma.repairAssignment.upsert({
      where: { repairId_employeeId: { repairId: repair2.id, employeeId: mech2Employee.id } },
      update: { hoursWorked: 0.5, hourlyRate: 300, notes: 'Diagnostic initial' },
      create: { repairId: repair2.id, employeeId: mech2Employee.id, hoursWorked: 0.5, hourlyRate: 300, notes: 'Diagnostic initial' },
    }),
    prisma.repairAssignment.upsert({
      where: { repairId_employeeId: { repairId: repair3.id, employeeId: mech2Employee.id } },
      update: { hoursWorked: 3, hourlyRate: 300, notes: 'Freinage avant' },
      create: { repairId: repair3.id, employeeId: mech2Employee.id, hoursWorked: 3, hourlyRate: 300, notes: 'Freinage avant' },
    }),
    prisma.repairAssignment.upsert({
      where: { repairId_employeeId: { repairId: repair4.id, employeeId: mech1Employee.id } },
      update: { hoursWorked: 1.5, hourlyRate: 300, notes: 'Batterie et circuit de charge' },
      create: { repairId: repair4.id, employeeId: mech1Employee.id, hoursWorked: 1.5, hourlyRate: 300, notes: 'Batterie et circuit de charge' },
    }),
  ]);

  await Promise.all([
    upsertRepairTask(repair1.id, 'Vidange et remplacement des filtres', 'Huile moteur et filtre à huile.', TaskStatus.COMPLETED, daysFromNow(-1)),
    upsertRepairTask(repair1.id, 'Contrôle et calage de la distribution', 'Vérifier le calage moteur et terminer le remontage.', TaskStatus.IN_PROGRESS),
    upsertRepairTask(repair2.id, 'Diagnostic embrayage', 'Essai routier et vérification de la transmission.', TaskStatus.COMPLETED, daysFromNow(-1)),
    upsertRepairTask(repair3.id, 'Remplacement du freinage avant', 'Disques et plaquettes remplacés puis contrôlés.', TaskStatus.COMPLETED, daysFromNow(-7)),
    upsertRepairTask(repair4.id, 'Test du circuit de charge', 'Contrôle alternateur et pose de la batterie.', TaskStatus.COMPLETED, daysFromNow(-13)),
  ]);

  await Promise.all([
    prisma.diagnostic.upsert({
      where: { repairId: repair1.id },
      update: {
        vehicleId: v1.id,
        reportedSymptoms: 'Bruit moteur à froid et échéance de distribution proche.',
        observedProblems: 'Courroie à remplacer selon le kilométrage; niveau d’huile bas.',
        obdCodes: null,
        estimatedCost: 1686,
        estimatedDuration: 240,
        status: DiagnosticStatus.VALIDATED,
        diagnosticDate: daysFromNow(-2),
      },
      create: {
        vehicleId: v1.id,
        repairId: repair1.id,
        reportedSymptoms: 'Bruit moteur à froid et échéance de distribution proche.',
        observedProblems: 'Courroie à remplacer selon le kilométrage; niveau d’huile bas.',
        estimatedCost: 1686,
        estimatedDuration: 240,
        status: DiagnosticStatus.VALIDATED,
        diagnosticDate: daysFromNow(-2),
      },
    }),
    prisma.diagnostic.upsert({
      where: { repairId: repair2.id },
      update: {
        vehicleId: v2.id,
        reportedSymptoms: 'Le régime moteur augmente sans accélération correspondante.',
        observedProblems: 'Patinage confirmé lors de l’essai routier; embrayage à remplacer.',
        estimatedCost: 3300,
        estimatedDuration: 300,
        status: DiagnosticStatus.COMPLETED,
        diagnosticDate: daysFromNow(-1),
      },
      create: {
        vehicleId: v2.id,
        repairId: repair2.id,
        reportedSymptoms: 'Le régime moteur augmente sans accélération correspondante.',
        observedProblems: 'Patinage confirmé lors de l’essai routier; embrayage à remplacer.',
        estimatedCost: 3300,
        estimatedDuration: 300,
        status: DiagnosticStatus.COMPLETED,
        diagnosticDate: daysFromNow(-1),
      },
    }),
  ]);

  const usedParts = [
    { repair: repair1, part: getPart('MT-001'), quantity: 1 },
    { repair: repair1, part: getPart('FL-001'), quantity: 1 },
    { repair: repair3, part: getPart('FR-002'), quantity: 1 },
    { repair: repair3, part: getPart('FR-001'), quantity: 2 },
    { repair: repair4, part: getPart('EL-001'), quantity: 1 },
  ];
  await Promise.all(usedParts.map(async ({ repair, part, quantity }) => {
    await upsertUsedPart(repair.id, part.id, quantity, Number(part.salePrice));
    const remaining = partsData.find(item => item.ref === part.reference)!.qty - demoUsedQuantities[part.reference];
    await upsertStockMovement(part.id, repair.orderNumber, quantity, remaining, Number(part.purchasePrice));
  }));

  // ─── Quotes ────────────────────────────────────────────────
  const quoteRecords = [
    {
      repair: repair1,
      quoteNumber: 'DEV-DEMO-001',
      status: QuoteStatus.ACCEPTED,
      subtotal: 1405,
      taxAmount: 281,
      totalAmount: 1686,
      sentAt: daysFromNow(-2),
      respondedAt: daysFromNow(-1),
      clientNote: 'Devis accepté; travaux en cours.',
      lines: [
        { partId: getPart('MT-001').id, description: 'Huile moteur 5W30 (5L)', quantity: 1, unitPrice: 150 },
        { partId: getPart('FL-001').id, description: 'Filtre à huile', quantity: 1, unitPrice: 55 },
        { description: 'Main-d’œuvre révision et calage moteur', quantity: 3, unitPrice: 400 },
      ],
    },
    {
      repair: repair2,
      quoteNumber: 'DEV-DEMO-002',
      status: QuoteStatus.SENT,
      subtotal: 2750,
      taxAmount: 550,
      totalAmount: 3300,
      sentAt: daysFromNow(-1),
      respondedAt: null,
      clientNote: 'Validité 15 jours; pièces et main-d’œuvre comprises.',
      lines: [
        { description: 'Kit d’embrayage Dacia Logan', quantity: 1, unitPrice: 1550 },
        { description: 'Main-d’œuvre remplacement embrayage', quantity: 4, unitPrice: 300 },
      ],
    },
    {
      repair: repair3,
      quoteNumber: 'DEV-DEMO-003',
      status: QuoteStatus.CONVERTED,
      subtotal: 1790,
      taxAmount: 358,
      totalAmount: 2148,
      sentAt: daysFromNow(-9),
      respondedAt: daysFromNow(-8),
      clientNote: 'Devis accepté et converti en facture.',
      lines: [
        { partId: getPart('FR-002').id, description: 'Disque de frein avant', quantity: 1, unitPrice: 450 },
        { partId: getPart('FR-001').id, description: 'Plaquettes de frein avant', quantity: 2, unitPrice: 220 },
        { description: 'Main-d’œuvre freinage avant', quantity: 3, unitPrice: 300 },
      ],
    },
    {
      repair: repair4,
      quoteNumber: 'DEV-DEMO-004',
      status: QuoteStatus.CONVERTED,
      subtotal: 1200,
      taxAmount: 240,
      totalAmount: 1440,
      sentAt: daysFromNow(-16),
      respondedAt: daysFromNow(-15),
      clientNote: 'Devis accepté et converti en facture.',
      lines: [
        { partId: getPart('EL-001').id, description: 'Batterie 60Ah', quantity: 1, unitPrice: 750 },
        { description: 'Diagnostic électrique et pose', quantity: 1, unitPrice: 450 },
      ],
    },
  ];

  for (const record of quoteRecords) {
    const quote = await prisma.quote.upsert({
      where: { repairId: record.repair.id },
      update: {
        quoteNumber: record.quoteNumber,
        status: record.status,
        subtotal: record.subtotal,
        taxRate: 20,
        taxAmount: record.taxAmount,
        discount: 0,
        totalAmount: record.totalAmount,
        validUntil: daysFromNow(15),
        clientNote: record.clientNote,
        sentAt: record.sentAt,
        respondedAt: record.respondedAt,
      },
      create: {
        repairId: record.repair.id,
        quoteNumber: record.quoteNumber,
        status: record.status,
        subtotal: record.subtotal,
        taxRate: 20,
        taxAmount: record.taxAmount,
        discount: 0,
        totalAmount: record.totalAmount,
        validUntil: daysFromNow(15),
        clientNote: record.clientNote,
        sentAt: record.sentAt,
        respondedAt: record.respondedAt,
      },
    });
    await Promise.all(record.lines.map(line => upsertQuoteLine(quote.id, line)));
  }

  // ─── Invoices and receipts ─────────────────────────────────
  const invoiceRecords = [
    {
      repair: repair3,
      invoiceNumber: 'FAC-DEMO-001',
      status: InvoiceStatus.PARTIALLY_PAID,
      subtotal: 1790,
      taxAmount: 358,
      totalAmount: 2148,
      paidAmount: 900,
      dueDate: daysFromNow(15),
      sentAt: daysFromNow(-5),
      notes: 'Acompte reçu; solde à régler à la prochaine visite.',
    },
    {
      repair: repair4,
      invoiceNumber: 'FAC-DEMO-002',
      status: InvoiceStatus.OVERDUE,
      subtotal: 1200,
      taxAmount: 240,
      totalAmount: 1440,
      paidAmount: 0,
      dueDate: daysFromNow(-5),
      sentAt: daysFromNow(-20),
      notes: 'Facture échue; règlement attendu.',
    },
  ];
  const invoices = [];
  for (const record of invoiceRecords) {
    invoices.push(await prisma.invoice.upsert({
      where: { repairId: record.repair.id },
      update: {
        clientId: record.repair.vehicleId === v1.id ? client1.client!.id : client2.client!.id,
        invoiceNumber: record.invoiceNumber,
        status: record.status,
        subtotal: record.subtotal,
        taxRate: 20,
        taxAmount: record.taxAmount,
        discount: 0,
        totalAmount: record.totalAmount,
        paidAmount: record.paidAmount,
        dueDate: record.dueDate,
        sentAt: record.sentAt,
        notes: record.notes,
      },
      create: {
        repairId: record.repair.id,
        clientId: record.repair.vehicleId === v1.id ? client1.client!.id : client2.client!.id,
        invoiceNumber: record.invoiceNumber,
        status: record.status,
        subtotal: record.subtotal,
        taxRate: 20,
        taxAmount: record.taxAmount,
        discount: 0,
        totalAmount: record.totalAmount,
        paidAmount: record.paidAmount,
        dueDate: record.dueDate,
        sentAt: record.sentAt,
        notes: record.notes,
      },
    }));
  }

  const receiptData = {
    amount: 900,
    mode: PaymentMode.BANK_TRANSFER,
    status: PaymentStatus.COMPLETED,
    reference: 'DEMO-PAYMENT-001',
    paidAt: new Date(),
    notes: 'Acompte sur la facture FAC-DEMO-001.',
  };
  const existingReceipt = await prisma.payment.findFirst({
    where: { invoiceId: invoices[0].id, reference: receiptData.reference },
  });
  if (existingReceipt) {
    await prisma.payment.update({ where: { id: existingReceipt.id }, data: receiptData });
  } else {
    await prisma.payment.create({ data: { invoiceId: invoices[0].id, ...receiptData } });
  }

  const expenseData = {
    category: ExpenseCategory.PARTS_PURCHASE,
    description: 'Achat de pièces et consommables atelier',
    amount: 350,
    expenseDate: new Date(),
    reference: 'DEMO-EXPENSE-001',
    notes: 'Dépense de démonstration liée au réapprovisionnement courant.',
  };
  const existingExpense = await prisma.expense.findFirst({ where: { reference: expenseData.reference } });
  if (existingExpense) {
    await prisma.expense.update({ where: { id: existingExpense.id }, data: expenseData });
  } else {
    await prisma.expense.create({ data: expenseData });
  }

  // ─── Maintenance history and reminders ─────────────────────
  await Promise.all([
    upsertMaintenanceLog(
      v1.id,
      'Révision périodique - vidange et filtres',
      80000,
      daysFromNow(-120),
      90000,
      daysFromNow(60),
      'Huile moteur et filtres remplacés; contrôle visuel effectué.',
    ),
    upsertMaintenanceLog(
      v2.id,
      'Révision périodique - contrôle général',
      38000,
      daysFromNow(-100),
      48000,
      daysFromNow(80),
      'Contrôle des niveaux, freinage et filtres.',
    ),
    upsertMaintenanceReminder(v1.id, 'Prochaine révision', 90000, daysFromNow(60)),
    upsertMaintenanceReminder(v2.id, 'Prochaine révision', 48000, daysFromNow(80)),
  ]);

  console.log('✅ Seed terminé avec succès !');
  console.log('\n📋 Comptes de démonstration :');
  console.log('  Admin       : admin@autoflow.ma / Admin123!');
  console.log('  Réception   : receptionniste@autoflow.ma / Staff123!');
  console.log('  Mécanicien  : mech1@autoflow.ma / Staff123!');
  console.log('  Stock       : stock@autoflow.ma / Staff123!');
  console.log('  Client      : client1@example.ma / Client123!');
  console.log('\n');

  void admin; void receptionist; void mech2; void v2; void parts; void supplier;
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
