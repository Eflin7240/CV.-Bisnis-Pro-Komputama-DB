"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const productController_1 = require("../controllers/productController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const uploadMiddleware_1 = require("../middleware/uploadMiddleware");
const router = (0, express_1.Router)();
// Semua user yang login (admin & kasir) bisa lihat produk
router.get('/', productController_1.getProducts);
router.get('/:id', productController_1.getProductById);
// Hanya admin yang bisa tambah, edit, hapus produk
router.post('/', authMiddleware_1.verifyToken, authMiddleware_1.requireAdmin, productController_1.createProduct);
router.put('/:id', authMiddleware_1.verifyToken, authMiddleware_1.requireAdmin, productController_1.updateProduct);
router.delete('/:id', authMiddleware_1.verifyToken, authMiddleware_1.requireAdmin, productController_1.deleteProduct);
// Upload & hapus foto — khusus admin, bisa upload sampai 5 foto sekaligus
router.post('/:id/photos', authMiddleware_1.verifyToken, authMiddleware_1.requireAdmin, uploadMiddleware_1.upload.array('photos', 5), productController_1.uploadProductPhotos);
router.delete('/photos/:photoId', authMiddleware_1.verifyToken, authMiddleware_1.requireAdmin, productController_1.deleteProductPhoto);
exports.default = router;
