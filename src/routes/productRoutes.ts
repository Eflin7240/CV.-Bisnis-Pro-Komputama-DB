import { Router } from 'express'
import {
  getProducts, getProductById, createProduct,
  updateProduct, deleteProduct, uploadProductPhotos, deleteProductPhoto,
} from '../controllers/productController'
import { verifyToken, requireAdmin } from '../middleware/authMiddleware'
import { upload } from '../middleware/uploadMiddleware'

const router = Router()

// Semua user yang login (admin & kasir) bisa lihat produk
router.get('/', getProducts)
router.get('/:id', getProductById)

// Hanya admin yang bisa tambah, edit, hapus produk
router.post('/', verifyToken, requireAdmin, createProduct)
router.put('/:id', verifyToken, requireAdmin, updateProduct)
router.delete('/:id', verifyToken, requireAdmin, deleteProduct)

// Upload & hapus foto — khusus admin, bisa upload sampai 5 foto sekaligus
router.post('/:id/photos', verifyToken, requireAdmin, upload.array('photos', 5), uploadProductPhotos)
router.delete('/photos/:photoId', verifyToken, requireAdmin, deleteProductPhoto)

export default router
