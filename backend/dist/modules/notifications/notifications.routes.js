"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createNotification = createNotification;
const express_1 = require("express");
const database_1 = require("../../config/database");
const auth_1 = require("../../middleware/auth");
const response_1 = require("../../utils/response");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/', async (req, res, next) => {
    try {
        const notifications = await database_1.prisma.notification.findMany({
            where: { recipientId: req.user.userId },
            orderBy: { createdAt: 'desc' },
            take: 50,
        });
        (0, response_1.sendSuccess)(res, notifications);
    }
    catch (err) {
        next(err);
    }
});
router.patch('/:id/read', async (req, res, next) => {
    try {
        const notification = await database_1.prisma.notification.update({
            where: { id: Number(req.params.id), recipientId: req.user.userId },
            data: { isRead: true, readAt: new Date() },
        });
        (0, response_1.sendSuccess)(res, notification, 'Notification marquée comme lue');
    }
    catch (err) {
        next(err);
    }
});
router.patch('/read-all', async (req, res, next) => {
    try {
        await database_1.prisma.notification.updateMany({
            where: { recipientId: req.user.userId, isRead: false },
            data: { isRead: true, readAt: new Date() },
        });
        (0, response_1.sendSuccess)(res, null, 'Toutes les notifications marquées comme lues');
    }
    catch (err) {
        next(err);
    }
});
// Internal helper (used by other modules)
async function createNotification(data) {
    return database_1.prisma.notification.create({ data });
}
exports.default = router;
//# sourceMappingURL=notifications.routes.js.map