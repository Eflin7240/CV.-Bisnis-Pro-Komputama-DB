import { Router } from 'express'
import { getCategories } from '../controllers/categoryController'
import { verifyToken } from '../middleware/authMiddleware'

const router = Router()
router.get('/', verifyToken, getCategories)

export default router
