"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateOrderNumber = generateOrderNumber;
exports.generateQRCode = generateQRCode;
/**
 * Generates a unique order/invoice/quote number with a prefix + date + sequence.
 */
function generateOrderNumber(prefix) {
    const now = new Date();
    const year = now.getFullYear().toString().slice(-2);
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const ms = Date.now().toString().slice(-5);
    return `${prefix}-${year}${month}${day}-${ms}`;
}
/**
 * Generates a simple QR code string (UUID-based).
 */
function generateQRCode(prefix) {
    const random = Math.random().toString(36).substring(2, 10).toUpperCase();
    return `${prefix}-${Date.now()}-${random}`;
}
//# sourceMappingURL=generators.js.map