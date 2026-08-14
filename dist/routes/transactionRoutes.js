"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const transactionController_1 = require("../controllers/transactionController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
// PENTING: /summary harus didaftarkan SEBELUM /:id
// supaya "summary" tidak dianggap sebagai parameter :id
router.get('/summary', authMiddleware_1.verifyToken, transactionController_1.getTransactionSummary);
router.get('/chart', authMiddleware_1.verifyToken, transactionController_1.getSalesChart);
router.get('/by-kasir', authMiddleware_1.verifyToken, transactionController_1.getSalesByKasir);
router.post('/', authMiddleware_1.verifyToken, transactionController_1.createTransaction);
router.get('/', authMiddleware_1.verifyToken, transactionController_1.getTransactions);
router.get('/:id', authMiddleware_1.verifyToken, transactionController_1.getTransactionById);
exports.default = router;
