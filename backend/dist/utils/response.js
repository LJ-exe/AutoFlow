"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendSuccess = sendSuccess;
exports.sendError = sendError;
exports.paginate = paginate;
function sendSuccess(res, data, message, statusCode = 200, meta) {
    const response = { success: true, data };
    if (message)
        response.message = message;
    if (meta)
        response.meta = meta;
    return res.status(statusCode).json(response);
}
function sendError(res, message, statusCode = 400, error) {
    const response = { success: false, message };
    if (error)
        response.error = error;
    return res.status(statusCode).json(response);
}
function paginate(page, limit, total) {
    return {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    };
}
//# sourceMappingURL=response.js.map