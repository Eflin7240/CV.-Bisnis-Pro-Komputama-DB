import { Router } from 'express'
import {
  getConsignmentNotes, createConsignmentNote, markAsTaken, updateConsignmentStatus, deleteConsignmentNote,
} from '../controllers/consignmentController'
import { verifyToken } from '../middleware/authMiddleware'

const router = Router()

router.get('/', verifyToken, getConsignmentNotes)
router.post('/', verifyToken, createConsignmentNote)
router.put('/:id/taken', verifyToken, markAsTaken)
router.put('/:id/status', verifyToken, updateConsignmentStatus)
router.delete('/:id', verifyToken, deleteConsignmentNote)

export default router
