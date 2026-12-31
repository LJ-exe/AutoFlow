import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import rateLimit from 'express-rate-limit';

import { errorHandler } from './middleware/errorHandler';

// V1 Routes
import authRoutes from './modules/auth/auth.routes';
import clientsRoutes from './modules/clients/clients.routes';
import vehiclesRoutes from './modules/vehicles/vehicles.routes';
import appointmentsRoutes from './modules/appointments/appointments.routes';
import diagnosticsRoutes from './modules/diagnostics/diagnostics.routes';
import repairsRoutes from './modules/repairs/repairs.routes';
import employeesRoutes from './modules/employees/employees.routes';
import stockRoutes from './modules/stock/stock.routes';
import suppliersRoutes from './modules/suppliers/suppliers.routes';
import quotesRoutes from './modules/quotes/quotes.routes';
import invoicesRoutes from './modules/invoices/invoices.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';

// V2 Routes
import financesRoutes from './modules/finances/finances.routes';
import clientSpaceRoutes from './modules/client-space/client-space.routes';
import logbookRoutes from './modules/vehicles/logbook.routes';

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Security ───────────────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || '*',
    credentials: true,
  })
);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// ─── Middleware ──────────────────────────────────────────────
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static files (uploaded images)
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// ─── Health check ────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', version: '2.0.0', timestamp: new Date().toISOString() });
});

// ─── API Routes ──────────────────────────────────────────────
const api = '/api/v1';

// V1
app.use(`${api}/auth`, authRoutes);
app.use(`${api}/clients`, clientsRoutes);
app.use(`${api}/vehicles`, vehiclesRoutes);
app.use(`${api}/appointments`, appointmentsRoutes);
app.use(`${api}/diagnostics`, diagnosticsRoutes);
app.use(`${api}/repairs`, repairsRoutes);
app.use(`${api}/employees`, employeesRoutes);
app.use(`${api}/stock`, stockRoutes);
app.use(`${api}/suppliers`, suppliersRoutes);
app.use(`${api}/quotes`, quotesRoutes);
app.use(`${api}/invoices`, invoicesRoutes);
app.use(`${api}/notifications`, notificationsRoutes);
app.use(`${api}/dashboard`, dashboardRoutes);

// V2
app.use(`${api}/finances`, financesRoutes);
app.use(`${api}/client-space`, clientSpaceRoutes);
app.use(`${api}/logbook`, logbookRoutes);

// ─── 404 ─────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route introuvable' });
});

// ─── Error Handler ───────────────────────────────────────────
app.use(errorHandler);

// ─── Start ───────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 AutoFlow ERP Backend v2.0 running on http://localhost:${PORT}`);
  console.log(`📊 API disponible sur http://localhost:${PORT}/api/v1`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health\n`);
});

export default app;
