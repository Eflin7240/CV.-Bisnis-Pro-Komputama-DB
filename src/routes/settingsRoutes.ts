import { Router } from 'express'
import { getSettings, updateSettings, backupDatabase } from '../controllers/settingsController'
import { verifyToken, requireAdmin } from '../middleware/authMiddleware'

const router = Router()

router.get('/', verifyToken, getSettings)
router.put('/', verifyToken, requireAdmin, updateSettings)
router.get('/backup', verifyToken, requireAdmin, backupDatabase)

export default router
