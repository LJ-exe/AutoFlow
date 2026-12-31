"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const auth_controller_1 = require("./auth.controller");
const auth_1 = require("../../middleware/auth");
const validate_1 = require("../../middleware/validate");
const router = (0, express_1.Router)();
router.post('/register', [
    (0, express_validator_1.body)('email').isEmail().normalizeEmail(),
    (0, express_validator_1.body)('password').isLength({ min: 6 }),
    (0, express_validator_1.body)('firstName').trim().notEmpty(),
    (0, express_validator_1.body)('lastName').trim().notEmpty(),
], validate_1.validate, auth_controller_1.authController.register);
router.post('/login', [(0, express_validator_1.body)('email').isEmail().normalizeEmail(), (0, express_validator_1.body)('password').notEmpty()], validate_1.validate, auth_controller_1.authController.login);
router.get('/profile', auth_1.authenticate, auth_controller_1.authController.getProfile);
router.put('/profile', auth_1.authenticate, [(0, express_validator_1.body)('firstName').optional().trim().notEmpty(), (0, express_validator_1.body)('lastName').optional().trim().notEmpty()], validate_1.validate, auth_controller_1.authController.updateProfile);
router.put('/change-password', auth_1.authenticate, [
    (0, express_validator_1.body)('currentPassword').notEmpty(),
    (0, express_validator_1.body)('newPassword').isLength({ min: 6 }),
], validate_1.validate, auth_controller_1.authController.changePassword);
exports.default = router;
//# sourceMappingURL=auth.routes.js.map