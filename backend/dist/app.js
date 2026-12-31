"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const path_1 = __importDefault(require("path"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const errorHandler_1 = require("./middleware/errorHandler");
// V1 Routes
const auth_routes_1 = __importDefault(require("./modules/auth/auth.routes"));
const clients_routes_1 = __importDefault(require("./modules/clients/clients.routes"));
const vehicles_routes_1 = __importDefault(require("./modules/vehicles/vehicles.routes"));
const appointments_routes_1 = __importDefault(require("./modules/appointments/appointments.routes"));
const diagnostics_routes_1 = __importDefault(require("./modules/diagnostics/diagnostics.routes"));
const repairs_routes_1 = __importDefault(require("./modules/repairs/repairs.routes"));
const employees_routes_1 = __importDefault(require("./modules/employees/employees.routes"));
const stock_routes_1 = __importDefault(require("./modules/stock/stock.routes"));
const suppliers_routes_1 = __importDefault(require("./modules/suppliers/suppliers.routes"));
const quotes_routes_1 = __importDefault(require("./modules/quotes/quotes.routes"));
const invoices_routes_1 = __importDefault(require("./modules/invoices/invoices.routes"));
const notifications_routes_1 = __importDefault(require("./modules/notifications/notifications.routes"));
const dashboard_routes_1 = __importDefault(require("./modules/dashboard/dashboard.routes"));
// V2 Routes
const finances_routes_1 = __importDefault(require("./modules/finances/finances.routes"));
const client_space_routes_1 = __importDefault(require("./modules/client-space/client-space.routes"));
const logbook_routes_1 = __importDefault(require("./modules/vehicles/logbook.routes"));
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3000;
// ─── Security ───────────────────────────────────────────────
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: process.env.CLIENT_URL || '*',
    credentials: true,
}));
// Rate limiting
const limiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
});
app.use(limiter);
// ─── Middleware ──────────────────────────────────────────────
app.use((0, morgan_1.default)('dev'));
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
// Static files (uploaded images)
app.use('/uploads', express_1.default.static(path_1.default.join(__dirname, '..', 'uploads')));
// ─── Health check ────────────────────────────────────────────
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', version: '2.0.0', timestamp: new Date().toISOString() });
});
// ─── API Routes ──────────────────────────────────────────────
const api = '/api/v1';
// V1
app.use(`${api}/auth`, auth_routes_1.default);
app.use(`${api}/clients`, clients_routes_1.default);
app.use(`${api}/vehicles`, vehicles_routes_1.default);
app.use(`${api}/appointments`, appointments_routes_1.default);
app.use(`${api}/diagnostics`, diagnostics_routes_1.default);
app.use(`${api}/repairs`, repairs_routes_1.default);
app.use(`${api}/employees`, employees_routes_1.default);
app.use(`${api}/stock`, stock_routes_1.default);
app.use(`${api}/suppliers`, suppliers_routes_1.default);
app.use(`${api}/quotes`, quotes_routes_1.default);
app.use(`${api}/invoices`, invoices_routes_1.default);
app.use(`${api}/notifications`, notifications_routes_1.default);
app.use(`${api}/dashboard`, dashboard_routes_1.default);
// V2
app.use(`${api}/finances`, finances_routes_1.default);
app.use(`${api}/client-space`, client_space_routes_1.default);
app.use(`${api}/logbook`, logbook_routes_1.default);
// ─── 404 ─────────────────────────────────────────────────────
app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'Route introuvable' });
});
// ─── Error Handler ───────────────────────────────────────────
app.use(errorHandler_1.errorHandler);
// ─── Start ───────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`\n🚀 AutoFlow ERP Backend v2.0 running on http://localhost:${PORT}`);
    console.log(`📊 API disponible sur http://localhost:${PORT}/api/v1`);
    console.log(`🏥 Health check: http://localhost:${PORT}/health\n`);
});
exports.default = app;
//# sourceMappingURL=app.js.map