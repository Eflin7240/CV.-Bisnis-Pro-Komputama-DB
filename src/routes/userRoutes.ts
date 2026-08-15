import { Router } from 'express'
import { getAllUsers, createUser, updateUser, toggleUserActive, resetUserPassword } from '../controllers/userController'
import { verifyToken, requireAdmin } from '../middleware/authMiddleware'

const router = Router()

// Semua endpoint di sini khusus admin
router.get('/', verifyToken, requireAdmin, getAllUsers)
router.post('/', verifyToken, requireAdmin, createUser)
router.put('/:id', verifyToken, requireAdmin, updateUser)
router.put('/:id/toggle-active', verifyToken, requireAdmin, toggleUserActive)
router.put('/:id/reset-password', verifyToken, requireAdmin, resetUserPassword)

export default router
