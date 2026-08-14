import { Router } from 'express'
import { getServices, createService, updateServiceStatus, deleteService } from '../controllers/serviceController'
import { verifyToken } from '../middleware/authMiddleware'

const router = Router()

router.get('/', verifyToken, getServices)
router.post('/', verifyToken, createService)
router.put('/:id/status', verifyToken, updateServiceStatus)
router.delete('/:id', verifyToken, deleteService)

export default router
