"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userController_1 = require("../controllers/userController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
// Semua endpoint di sini khusus admin
router.get('/', authMiddleware_1.verifyToken, authMiddleware_1.requireAdmin, userController_1.getAllUsers);
router.post('/', authMiddleware_1.verifyToken, authMiddleware_1.requireAdmin, userController_1.createUser);
router.put('/:id/toggle-active', authMiddleware_1.verifyToken, authMiddleware_1.requireAdmin, userController_1.toggleUserActive);
router.put('/:id/reset-password', authMiddleware_1.verifyToken, authMiddleware_1.requireAdmin, userController_1.resetUserPassword);
exports.default = router;
