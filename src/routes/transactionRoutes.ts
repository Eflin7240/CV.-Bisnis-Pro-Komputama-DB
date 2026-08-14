import { Router } from 'express'
import {
  createTransaction, getTransactions, getTransactionById, getTransactionSummary,
  getSalesChart,
  getSalesByCategory,
  deleteTransaction,
} from '../controllers/transactionController'
import { verifyToken, requireAdmin } from '../middleware/authMiddleware'

const router = Router()

// PENTING: route spesifik (summary, chart, by-kasir) harus didaftarkan
// SEBELUM /:id, supaya tidak dianggap sebagai parameter :id
router.get('/summary', verifyToken, getTransactionSummary)
router.get('/chart', verifyToken, getSalesChart)
router.get("/by-category", verifyToken, getSalesByCategory)

router.post('/', verifyToken, createTransaction)
router.get('/', verifyToken, getTransactions)
router.get('/:id', verifyToken, getTransactionById)
router.delete('/:id', verifyToken, requireAdmin, deleteTransaction)

export default router
