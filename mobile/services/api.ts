import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

function getExpoHost() {
  const hostUri = Constants.expoConfig?.hostUri;
  return hostUri?.match(/^(?:(?:https?|exp):\/\/)?(\[[^\]]+\]|[^:/]+)/)?.[1]?.replace(/^\[|\]$/g, '');
}

const defaultApiHost = Platform.OS === 'web' ? 'localhost' : getExpoHost() || 'localhost';
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || `http://${defaultApiHost}:3000/api/v1`;

const TOKEN_KEY = 'autoflow_token';

// ─── Token helpers ───────────────────────────────────────────
function getWebStorage(): Storage | null {
  return typeof window === 'undefined' ? null : window.sessionStorage;
}

export const tokenStorage = {
  async get(): Promise<string | null> {
    if (Platform.OS === 'web') {
      return getWebStorage()?.getItem(TOKEN_KEY) ?? null;
    }
    try { return await SecureStore.getItemAsync(TOKEN_KEY); }
    catch { return null; }
  },
  async set(token: string): Promise<void> {
    if (Platform.OS === 'web') {
      const storage = getWebStorage();
      if (!storage) throw new Error('Browser storage is not available.');
      storage.setItem(TOKEN_KEY, token);
      return;
    }
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  },
  async remove(): Promise<void> {
    if (Platform.OS === 'web') {
      const storage = getWebStorage();
      if (!storage) throw new Error('Browser storage is not available.');
      storage.removeItem(TOKEN_KEY);
      return;
    }
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  },
};

// ─── Core fetch wrapper ──────────────────────────────────────
interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
  withAuth?: boolean;
}

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestOptions = {}
): Promise<{ data: T; meta?: Record<string, number>; message?: string }> {
  const { method = 'GET', body, params, withAuth = true } = options;

  // Build URL with query params
  let url = `${BASE_URL}${path}`;
  if (params) {
    const query = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    if (query) url += `?${query}`;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  if (withAuth) {
    const token = await tokenStorage.get();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = await response.json();

  if (!response.ok || !json.success) {
    throw new ApiError(json.message || 'Une erreur est survenue', response.status, json.error);
  }

  return { data: json.data, meta: json.meta, message: json.message };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public detail?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// ─── Auth ────────────────────────────────────────────────────
export const authApi = {
  async login(email: string, password: string) {
    return apiRequest<{ token: string; user: User }>('/auth/login', {
      method: 'POST', body: { email, password }, withAuth: false,
    });
  },
  async register(data: RegisterInput) {
    return apiRequest<{ token: string; user: User }>('/auth/register', {
      method: 'POST', body: data, withAuth: false,
    });
  },
  async getProfile() {
    return apiRequest<User>('/auth/profile');
  },
  async updateProfile(data: Partial<ProfileInput>) {
    return apiRequest<User>('/auth/profile', { method: 'PUT', body: data });
  },
  async changePassword(currentPassword: string, newPassword: string) {
    return apiRequest('/auth/change-password', { method: 'PUT', body: { currentPassword, newPassword } });
  },
};

// ─── Clients ─────────────────────────────────────────────────
export const clientsApi = {
  async list(params?: { search?: string; page?: number; limit?: number }) {
    return apiRequest<Client[]>('/clients', { params });
  },
  async getById(id: number) {
    return apiRequest<ClientDetail>(`/clients/${id}`);
  },
  async create(data: CreateClientInput) {
    return apiRequest<Client>('/clients', { method: 'POST', body: data });
  },
  async update(id: number, data: Partial<CreateClientInput>) {
    return apiRequest<Client>(`/clients/${id}`, { method: 'PUT', body: data });
  },
  async archive(id: number) {
    return apiRequest(`/clients/${id}/archive`, { method: 'PATCH' });
  },
  async getRepairHistory(id: number) {
    return apiRequest<Repair[]>(`/clients/${id}/repairs`);
  },
};

// ─── Vehicles ────────────────────────────────────────────────
export const vehiclesApi = {
  async list(params?: { clientId?: number; search?: string; page?: number; limit?: number }) {
    return apiRequest<Vehicle[]>('/vehicles', { params });
  },
  async getByPlate(plate: string) {
    return apiRequest<Vehicle>(`/vehicles/plate/${encodeURIComponent(plate)}`);
  },
  async getById(id: number) {
    return apiRequest<VehicleDetail>(`/vehicles/${id}`);
  },
  async create(data: CreateVehicleInput) {
    return apiRequest<Vehicle>('/vehicles', { method: 'POST', body: data });
  },
  async update(id: number, data: Partial<CreateVehicleInput>) {
    return apiRequest<Vehicle>(`/vehicles/${id}`, { method: 'PUT', body: data });
  },
  async archive(id: number) {
    return apiRequest(`/vehicles/${id}/archive`, { method: 'PATCH' });
  },
  async addMaintenanceLog(id: number, data: MaintenanceLogInput) {
    return apiRequest(`/vehicles/${id}/maintenance-logs`, { method: 'POST', body: data });
  },
};

// ─── Appointments ────────────────────────────────────────────
export const appointmentsApi = {
  async list(params?: { date?: string; employeeId?: number; clientId?: number; status?: string; page?: number }) {
    return apiRequest<Appointment[]>('/appointments', { params });
  },
  async getById(id: number) {
    return apiRequest<Appointment>(`/appointments/${id}`);
  },
  async create(data: CreateAppointmentInput) {
    return apiRequest<Appointment>('/appointments', { method: 'POST', body: data });
  },
  async update(id: number, data: Partial<CreateAppointmentInput & { status: string }>) {
    return apiRequest<Appointment>(`/appointments/${id}`, { method: 'PUT', body: data });
  },
  async cancel(id: number, reason?: string) {
    return apiRequest(`/appointments/${id}/cancel`, { method: 'PATCH', body: { reason } });
  },
};

// ─── Repairs ─────────────────────────────────────────────────
export const repairsApi = {
  async list(params?: { status?: string; vehicleId?: number; page?: number }) {
    return apiRequest<Repair[]>('/repairs', { params });
  },
  async getById(id: number) {
    return apiRequest<RepairDetail>(`/repairs/${id}`);
  },
  async getMechanics() {
    return apiRequest<AssignableMechanic[]>('/repairs/mechanics');
  },
  async create(data: {
    vehicleId: number;
    employeeId: number;
    appointmentId?: number;
    priority?: string;
    description?: string;
    laborCostTotal?: number;
    parts?: { partId: number; quantity: number }[];
  }) {
    return apiRequest<Repair>('/repairs', { method: 'POST', body: data });
  },
  async updateStatus(id: number, status: string) {
    return apiRequest<Repair>(`/repairs/${id}/status`, { method: 'PATCH', body: { status } });
  },
  async assignEmployee(id: number, employeeId: number, hourlyRate?: number) {
    return apiRequest(`/repairs/${id}/assignments`, { method: 'POST', body: { employeeId, hourlyRate } });
  },
  async addTask(id: number, title: string, description?: string) {
    return apiRequest(`/repairs/${id}/tasks`, { method: 'POST', body: { title, description } });
  },
  async updateTask(taskId: number, data: { status?: string }) {
    return apiRequest(`/repairs/tasks/${taskId}`, { method: 'PATCH', body: data });
  },
  async addPart(id: number, partId: number, quantity: number) {
    return apiRequest(`/repairs/${id}/parts`, { method: 'POST', body: { partId, quantity } });
  },
  async updateHours(assignmentId: number, hoursWorked: number) {
    return apiRequest(`/repairs/assignments/${assignmentId}/hours`, { method: 'PATCH', body: { hoursWorked } });
  },
};

// ─── Stock ───────────────────────────────────────────────────
export const stockApi = {
  async list(params?: { search?: string; categoryId?: number; lowStock?: boolean; page?: number; limit?: number }) {
    return apiRequest<Part[]>('/stock', { params });
  },
  async getLowStock() {
    return apiRequest<Part[]>('/stock/low-stock');
  },
  async getById(id: number) {
    return apiRequest<PartDetail>(`/stock/${id}`);
  },
  async getMovements(id: number) {
    return apiRequest<StockMovement[]>(`/stock/${id}/movements`);
  },
  async create(data: CreatePartInput) {
    return apiRequest<Part>('/stock', { method: 'POST', body: data });
  },
  async update(id: number, data: Partial<CreatePartInput>) {
    return apiRequest<Part>(`/stock/${id}`, { method: 'PUT', body: data });
  },
  async adjust(id: number, quantity: number, type: string, notes?: string) {
    return apiRequest(`/stock/${id}/adjust`, { method: 'POST', body: { quantity, type, notes } });
  },
  async archive(id: number) {
    return apiRequest(`/stock/${id}/archive`, { method: 'PATCH' });
  },
  async getCategories() {
    return apiRequest<PartCategory[]>('/stock/categories');
  },
};

// ─── Suppliers ───────────────────────────────────────────────
export const suppliersApi = {
  async list(params?: { search?: string; page?: number }) {
    return apiRequest<Supplier[]>('/suppliers', { params });
  },
  async getById(id: number) {
    return apiRequest<Supplier>(`/suppliers/${id}`);
  },
  async create(data: CreateSupplierInput) {
    return apiRequest<Supplier>('/suppliers', { method: 'POST', body: data });
  },
  async update(id: number, data: Partial<CreateSupplierInput>) {
    return apiRequest<Supplier>(`/suppliers/${id}`, { method: 'PUT', body: data });
  },
  async getOrders(params?: { page?: number }) {
    return apiRequest<PurchaseOrder[]>('/suppliers/orders/all', { params });
  },
  async createOrder(supplierId: number, notes?: string) {
    return apiRequest<PurchaseOrder>('/suppliers/orders', { method: 'POST', body: { supplierId, notes } });
  },
  async addOrderLine(orderId: number, data: { partId: number; quantity: number; unitPrice: number }) {
    return apiRequest(`/suppliers/orders/${orderId}/lines`, { method: 'POST', body: data });
  },
  async receiveOrder(orderId: number) {
    return apiRequest(`/suppliers/orders/${orderId}/receive`, { method: 'PATCH' });
  },
};

// ─── Quotes ──────────────────────────────────────────────────
export const quotesApi = {
  async list(params?: { repairId?: number; status?: string; page?: number }) {
    return apiRequest<Quote[]>('/quotes', { params });
  },
  async getById(id: number) {
    return apiRequest<QuoteDetail>(`/quotes/${id}`);
  },
  async create(repairId: number) {
    return apiRequest<Quote>('/quotes', { method: 'POST', body: { repairId } });
  },
  async addLine(id: number, data: QuoteLineInput) {
    return apiRequest(`/quotes/${id}/lines`, { method: 'POST', body: data });
  },
  async removeLine(lineId: number) {
    return apiRequest(`/quotes/lines/${lineId}`, { method: 'DELETE' });
  },
  async send(id: number) {
    return apiRequest(`/quotes/${id}/send`, { method: 'PATCH' });
  },
  async respond(id: number, accepted: boolean) {
    return apiRequest(`/quotes/${id}/respond`, { method: 'PATCH', body: { accepted } });
  },
};

// ─── Invoices ────────────────────────────────────────────────
export const invoicesApi = {
  async list(params?: { clientId?: number; status?: string; page?: number }) {
    return apiRequest<Invoice[]>('/invoices', { params });
  },
  async getById(id: number) {
    return apiRequest<InvoiceDetail>(`/invoices/${id}`);
  },
  async generate(repairId: number) {
    return apiRequest<Invoice>('/invoices/generate', { method: 'POST', body: { repairId } });
  },
  async recordPayment(id: number, data: { amount: number; mode: string; reference?: string }) {
    return apiRequest(`/invoices/${id}/payments`, { method: 'POST', body: data });
  },
};

// ─── Diagnostics ─────────────────────────────────────────────
export const diagnosticsApi = {
  async list(vehicleId?: number) {
    return apiRequest<Diagnostic[]>('/diagnostics', { params: vehicleId ? { vehicleId } : undefined });
  },
  async getById(id: number) {
    return apiRequest<Diagnostic>(`/diagnostics/${id}`);
  },
  async create(data: CreateDiagnosticInput) {
    return apiRequest<Diagnostic>('/diagnostics', { method: 'POST', body: data });
  },
  async update(id: number, data: Partial<CreateDiagnosticInput>) {
    return apiRequest<Diagnostic>(`/diagnostics/${id}`, { method: 'PUT', body: data });
  },
  async addPart(id: number, data: { partName: string; quantity: number; partId?: number; estimatedPrice?: number }) {
    return apiRequest(`/diagnostics/${id}/parts`, { method: 'POST', body: data });
  },
};

// ─── Employees ───────────────────────────────────────────────
export const employeesApi = {
  async list(params?: { search?: string; page?: number }) {
    return apiRequest<Employee[]>('/employees', { params });
  },
  async createMechanic(data: CreateMechanicInput) {
    return apiRequest<Employee>('/employees', { method: 'POST', body: data });
  },
  async getById(id: number) {
    return apiRequest<Employee>(`/employees/${id}`);
  },
  async update(id: number, data: Partial<Employee>) {
    return apiRequest<Employee>(`/employees/${id}`, { method: 'PUT', body: data });
  },
  async setAvailability(id: number, isAvailable: boolean) {
    return apiRequest(`/employees/${id}/availability`, { method: 'PATCH', body: { isAvailable } });
  },
};

// ─── Dashboard ───────────────────────────────────────────────
export const dashboardApi = {
  async getAdminStats() {
    return apiRequest<AdminStats>('/dashboard/admin');
  },
  async getMechanicStats() {
    return apiRequest<MechanicStats>('/dashboard/mechanic');
  },
};

// ─── Notifications ───────────────────────────────────────────
export const notificationsApi = {
  async list() {
    return apiRequest<Notification[]>('/notifications');
  },
  async markRead(id: number) {
    return apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
  },
  async markAllRead() {
    return apiRequest('/notifications/read-all', { method: 'PATCH' });
  },
};

// ─── Types ───────────────────────────────────────────────────
export interface User {
  id: number; email: string; role: string; isActive: boolean; createdAt: string;
  profile: { firstName: string; lastName: string; phone?: string; specialty?: string } | null;
}
export interface RegisterInput { email: string; password: string; firstName: string; lastName: string; phone?: string; }
export interface ProfileInput { firstName: string; lastName: string; phone?: string; }
export interface Client {
  id: number; userId: number; firstName: string; lastName: string;
  phone: string; address?: string; isActive: boolean; createdAt: string;
  user?: { email: string };
  _count?: { vehicles: number; invoices: number };
}
export interface ClientDetail extends Client {
  vehicles: Vehicle[]; invoices: Invoice[]; reviews: Review[];
  totalInvoiced: number; totalPaid: number; outstanding: number;
}
export interface CreateClientInput {
  email: string; password?: string; firstName: string; lastName: string; phone: string; address?: string;
  existingVehicleId?: number;
  vehicle?: Omit<CreateVehicleInput, 'clientId'>;
}
export interface Vehicle {
  id: number; clientId: number; licensePlate: string; brand: string; model: string;
  year: number; fuelType: string; vin?: string; mileage: number; color?: string;
  qrCode?: string; isActive: boolean; createdAt: string;
  client?: { firstName: string; lastName: string; phone: string };
  _count?: { repairs: number; appointments: number };
}
export interface VehicleDetail extends Vehicle {
  repairs: Repair[]; diagnostics: Diagnostic[]; appointments: Appointment[];
  photos: Photo[]; maintenanceLogs: MaintenanceLog[]; maintenanceReminders: MaintenanceReminder[];
}
export interface CreateVehicleInput { clientId: number; licensePlate: string; brand: string; model: string; year: number; fuelType?: string; vin?: string; mileage?: number; color?: string; }
export interface MaintenanceLogInput { operation: string; mileageAtService: number; serviceDate: string; nextMileage?: number; nextDate?: string; notes?: string; }
export interface Appointment {
  id: number; clientId: number; vehicleId: number; employeeId?: number;
  appointmentDate: string; durationMinutes: number; interventionType: string;
  description?: string; status: string; createdAt: string;
  client?: { firstName: string; lastName: string; phone: string };
  vehicle?: { licensePlate: string; brand: string; model: string };
  employee?: { firstName: string; lastName: string; specialty?: string };
}
export interface CreateAppointmentInput { clientId: number; vehicleId: number; employeeId?: number; appointmentDate: string; interventionType: string; description?: string; durationMinutes?: number; }
export interface Repair {
  id: number; vehicleId: number; orderNumber: string; priority: string;
  status: string; description?: string; startDate?: string; endDate?: string;
  laborCostTotal: number; partsCostTotal: number; createdAt: string;
  invoice?: Invoice | null;
  vehicle?: { licensePlate: string; brand: string; model: string; client?: { firstName: string; lastName: string; phone: string } };
  assignments?: RepairAssignment[];
  _count?: { tasks: number; usedParts: number };
}
export interface RepairDetail extends Repair {
  diagnostic?: Diagnostic; tasks: RepairTask[]; usedParts: UsedPart[];
  photos: Photo[]; quote?: Quote | null; invoice?: Invoice | null;
}
export interface RepairAssignment { id: number; employeeId: number; hoursWorked: number; hourlyRate: number; employee?: { id: number; firstName: string; lastName: string; specialty?: string }; }
export interface AssignableMechanic { id: number; firstName: string; lastName: string; specialty?: string | null; }
export interface RepairTask { id: number; repairId: number; title: string; description?: string; status: string; completedAt?: string; }
export interface UsedPart { id: number; partId: number; quantity: number; unitPrice: number; totalPrice: number; part?: { name: string; reference: string }; }
export interface Part {
  id: number; reference: string; name: string; description?: string; barcode?: string;
  quantityInStock: number; minimumStock: number; purchasePrice: number; salePrice: number;
  unit: string; isActive: boolean; isLowStock?: boolean; isOutOfStock?: boolean;
  category?: { name: string };
  _count?: { usedParts: number };
}
export interface PartDetail extends Part { stockMovements: StockMovement[]; supplierOffers: SupplierOffer[]; }
export interface CreatePartInput {
  reference: string; name: string; description?: string; barcode?: string; categoryId?: number;
  minimumStock?: number; purchasePrice: number; salePrice: number; unit?: string; quantityInStock?: number;
}
export interface PartCategory { id: number; name: string; }
export interface StockMovement { id: number; partId: number; type: string; quantity: number; balanceAfter: number; unitCost?: number; notes?: string; createdAt: string; }
export interface SupplierOffer { id: number; supplierId: number; purchasePrice: number; leadTimeDays: number; supplier?: { name: string }; }
export interface Supplier { id: number; name: string; phone?: string; email?: string; address?: string; rating?: number; isActive: boolean; }
export interface CreateSupplierInput { name: string; phone?: string; email?: string; address?: string; }
export interface PurchaseOrder { id: number; supplierId: number; orderNumber: string; status: string; totalAmount: number; createdAt: string; supplier?: { name: string }; lines?: OrderLine[]; }
export interface OrderLine { id: number; partId: number; quantity: number; unitPrice: number; quantityReceived: number; part?: { name: string }; }
export interface Quote { id: number; repairId: number; quoteNumber: string; status: string; subtotal: number; discount: number; taxRate: number; taxAmount: number; totalAmount: number; validUntil?: string | null; createdAt: string; }
export interface QuoteDetail extends Quote { lines: QuoteLine[]; repair: { vehicle: { licensePlate: string; brand: string; model: string; client?: { id: number; firstName: string; lastName: string } } }; }
export interface QuoteLine { id: number; quoteId: number; description: string; quantity: number; unitPrice: number; discount: number; totalPrice: number; part?: { name: string }; }
export interface QuoteLineInput { description: string; quantity: number; unitPrice: number; partId?: number; discount?: number; }
export interface Invoice { id: number; repairId: number; clientId: number; invoiceNumber: string; status: string; subtotal: number; discount: number; taxRate: number; taxAmount: number; totalAmount: number; paidAmount: number; createdAt: string; }
export interface InvoiceDetail extends Invoice { payments: Payment[]; client: { firstName: string; lastName: string; phone: string }; repair: { orderNumber: string; vehicle: { licensePlate: string; brand: string; model: string } }; }
export interface Payment { id: number; invoiceId: number; amount: number; mode: string; status?: string; paidAt: string; reference?: string; notes?: string; }
export interface Diagnostic { id: number; vehicleId: number; reportedSymptoms: string; observedProblems?: string; obdCodes?: string; estimatedCost?: number; estimatedDuration?: number; status: string; diagnosticDate: string; recommendedParts?: DiagnosticPart[]; }
export interface DiagnosticPart { id: number; partName: string; quantity: number; estimatedPrice?: number; }
export interface CreateDiagnosticInput { vehicleId: number; repairId?: number; reportedSymptoms: string; observedProblems?: string; obdCodes?: string; observations?: string; estimatedCost?: number; estimatedDuration?: number; }
export interface Employee { id: number; userId: number; firstName: string; lastName: string; phone?: string; specialty?: string; isAvailable: boolean; user?: { email: string; role: string; isActive: boolean }; }
export interface CreateMechanicInput { email: string; firstName: string; lastName: string; phone?: string; specialty?: string; }
export interface Photo { id: number; url: string; caption?: string; uploadedAt: string; }
export interface MaintenanceLog { id: number; operation: string; mileageAtService: number; serviceDate: string; nextMileage?: number; nextDate?: string; notes?: string | null; }
export interface MaintenanceReminder { id: number; operation: string; dueMileage?: number; dueDate?: string; isSent: boolean; }
export interface Review { id: number; rating: number; comment?: string; createdAt: string; }
export interface Notification { id: number; type: string; title: string; message: string; isRead: boolean; createdAt: string; referenceId?: number; referenceType?: string; }
export interface AdminStats {
  kpis: { monthlyRevenue: number; revenueGrowth: number; activeRepairs: number; todayAppointments: number; lowStockAlerts: number; unpaidInvoices: number; unpaidInvoiceBalance: number; totalClients: number; vehiclesTreatedThisMonth: number };
  charts: { revenueByMonth: { month: string; revenue: number }[]; repairsByType: { type: string; count: number }[]; topParts: { partId: number; _sum: { quantity: number } }[] };
}
export interface MechanicStats {
  myTasks: (RepairTask & {
    repair: { orderNumber: string; vehicle?: Pick<Vehicle, 'licensePlate' | 'brand' | 'model'> };
  })[];
  myRepairs: Repair[];
  totalHoursWorked: number;
}

// ─── V2 APIs ─────────────────────────────────────────────────

// Finances
export const financesApi = {
  async listExpenses(params?: { category?: string; from?: string; to?: string; page?: number; limit?: number }) {
    return apiRequest<Expense[]>('/finances/expenses', { params });
  },
  async createExpense(data: CreateExpenseInput) {
    return apiRequest<Expense>('/finances/expenses', { method: 'POST', body: data });
  },
  async getMonthlyReport(year: number, month: number) {
    return apiRequest<MonthlyReport>('/finances/report/monthly', { params: { year, month } });
  },
  async getAnnualReport(year: number) {
    return apiRequest<AnnualReport>('/finances/report/annual', { params: { year } });
  },
  async getReceivables() {
    return apiRequest<ReceivableItem[]>('/finances/receivables');
  },
  async getDebts() {
    return apiRequest<DebtItem[]>('/finances/debts');
  },
  async recordSupplierPayment(orderId: number, data: { amount: number; mode: 'CASH' | 'CARD' | 'BANK_TRANSFER'; reference?: string; notes?: string }) {
    return apiRequest(`/finances/debts/${orderId}/payments`, { method: 'POST', body: data });
  },
  async listRecurringExpenses() {
    return apiRequest<RecurringExpense[]>('/finances/recurring-expenses');
  },
  async createRecurringExpense(data: CreateRecurringExpenseInput) {
    return apiRequest<RecurringExpense>('/finances/recurring-expenses', { method: 'POST', body: data });
  },
  async setRecurringExpenseActive(id: number, isActive: boolean) {
    return apiRequest<RecurringExpense>(`/finances/recurring-expenses/${id}/active`, { method: 'PATCH', body: { isActive } });
  },
};

// Client Space
export const clientSpaceApi = {
  async getDashboard() {
    return apiRequest<ClientDashboard>('/client-space/dashboard');
  },
  async getMyVehicles() {
    return apiRequest<VehicleDetail[]>('/client-space/vehicles');
  },
  async getMyRepairs() {
    return apiRequest<RepairDetail[]>('/client-space/repairs');
  },
  async getMyInvoices() {
    return apiRequest<InvoiceDetail[]>('/client-space/invoices');
  },
  async simulateInvoicePayment(invoiceId: number) {
    return apiRequest(`/client-space/invoices/${invoiceId}/simulate-payment`, { method: 'POST' });
  },
  async getMyAppointments() {
    return apiRequest<Appointment[]>('/client-space/appointments');
  },
  async respondToQuote(quoteId: number, accepted: boolean) {
    return apiRequest(`/client-space/quotes/${quoteId}/respond`, { method: 'PATCH', body: { accepted } });
  },
  async getMaintenanceLogbook(vehicleId: number) {
    return apiRequest<Logbook>(`/client-space/vehicles/${vehicleId}/logbook`);
  },
  async submitReview(rating: number, comment?: string) {
    return apiRequest<Review>('/client-space/reviews', { method: 'POST', body: { rating, comment } });
  },
};

// Logbook (staff)
export const logbookApi = {
  async get(vehicleId: number) {
    return apiRequest<Logbook>(`/logbook/${vehicleId}`);
  },
  async addLog(vehicleId: number, data: MaintenanceLogInput) {
    return apiRequest<MaintenanceLog>(`/logbook/${vehicleId}/logs`, { method: 'POST', body: data });
  },
  async addReminder(vehicleId: number, data: { operation: string; dueMileage?: number; dueDate?: string }) {
    return apiRequest<MaintenanceReminder>(`/logbook/${vehicleId}/reminders`, { method: 'POST', body: data });
  },
};

// ─── V2 Types ─────────────────────────────────────────────────

export interface Expense {
  id: number; category: string; description: string; amount: number;
  expenseDate: string; reference?: string; notes?: string; createdAt: string;
}
export interface CreateExpenseInput {
  category: string; description: string; amount: number;
  expenseDate: string; reference?: string; notes?: string;
}
export interface RecurringExpense {
  id: number; category: string; description: string; amount: number; startsOn: string; isActive: boolean;
}
export interface CreateRecurringExpenseInput {
  category: string; description: string; amount: number; startsOn: string;
}
export interface MonthlyReport {
  period: { year: number; month: number };
  revenue: { total: number; transactionCount: number };
  expenses: { total: number; count: number; byCategory: { category: string; total: number; count: number }[] };
  profit: number; margin: number;
}
export interface AnnualReport {
  year: number;
  months: (MonthlyReport & { month: number })[];
  totals: { revenue: number; expenses: number; profit: number; margin: number };
}
export interface ReceivableItem extends Invoice {
  client: { id: number; firstName: string; lastName: string; phone: string };
  outstanding: number;
}
export interface DebtItem extends PurchaseOrder {
  supplier: { id: number; name: string; phone?: string };
  paid: number; outstanding: number;
}
export interface ClientDashboard {
  client: { id: number; firstName: string; lastName: string; phone: string; address?: string };
  vehicles: Vehicle[];
  kpis: { activeRepairs: number; pendingAppointments: number; unpaidInvoices: number; unreadNotifs: number };
}
export interface Logbook {
  vehicle: Vehicle;
  logs: MaintenanceLog[];
  reminders: MaintenanceReminder[];
  repairs: RepairDetail[];
}
