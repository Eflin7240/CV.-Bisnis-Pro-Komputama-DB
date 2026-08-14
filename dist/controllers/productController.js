"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProducts = getProducts;
exports.getProductById = getProductById;
exports.createProduct = createProduct;
exports.updateProduct = updateProduct;
exports.deleteProduct = deleteProduct;
exports.uploadProductPhotos = uploadProductPhotos;
exports.deleteProductPhoto = deleteProductPhoto;
const database_1 = require("../config/database");
// GET semua produk (dengan foto-fotonya)
async function getProducts(req, res) {
    try {
        const { category_id, search, show_on_web } = req.query;
        let query = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
        const params = [];
        if (category_id) {
            query += ' AND p.category_id = ?';
            params.push(category_id);
        }
        if (search) {
            query += ' AND (p.name LIKE ? OR p.brand LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }
        if (show_on_web === '1' || show_on_web === 'true') {
            query += ' AND p.show_on_web = 1';
        }
        query += ' ORDER BY p.created_at DESC';
        const [products] = await database_1.pool.query(query, params);
        // Ambil foto-foto untuk setiap produk
        for (const product of products) {
            const [photos] = await database_1.pool.query('SELECT id, photo_url FROM product_photos WHERE product_id = ?', [product.id]);
            product.photos = photos;
            product.photo_url = photos[0]?.photo_url || null;
            product.category = product.category_name || 'Umum';
            product.in_stock = Number(product.stock_qty || 0) > 0;
        }
        res.json(products);
    }
    catch (error) {
        console.error('Get products error:', error);
        res.status(500).json({ message: 'Gagal mengambil data produk' });
    }
}
// GET satu produk by ID
async function getProductById(req, res) {
    try {
        const { id } = req.params;
        const [products] = await database_1.pool.query(`SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`, [id]);
        if (products.length === 0) {
            return res.status(404).json({ message: 'Produk tidak ditemukan' });
        }
        const [photos] = await database_1.pool.query('SELECT id, photo_url FROM product_photos WHERE product_id = ?', [id]);
        const product = products[0];
        product.photos = photos;
        product.photo_url = photos[0]?.photo_url || null;
        product.category = product.category_name || 'Umum';
        product.in_stock = Number(product.stock_qty || 0) > 0;
        res.json(product);
    }
    catch (error) {
        console.error('Get product by id error:', error);
        res.status(500).json({ message: 'Gagal mengambil data produk' });
    }
}
// POST tambah produk baru (khusus admin)
async function createProduct(req, res) {
    try {
        const { category_id, name, brand, purchase_price, selling_price, stock_qty, unit, show_on_web, purchase_date, product_code, } = req.body;
        if (!name || !selling_price) {
            return res.status(400).json({ message: 'Nama produk dan harga jual wajib diisi' });
        }
        const [result] = await database_1.pool.query(`INSERT INTO products
        (category_id, name, brand, purchase_price, selling_price, stock_qty, unit, show_on_web, purchase_date, product_code)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
            category_id || null, name, brand || null,
            purchase_price || 0, selling_price, stock_qty || 0,
            unit || 'pcs', show_on_web || false,
            purchase_date || null, product_code || null,
        ]);
        res.status(201).json({ message: 'Produk berhasil ditambahkan', id: result.insertId });
    }
    catch (error) {
        console.error('Create product error:', error);
        res.status(500).json({ message: 'Gagal menambahkan produk' });
    }
}
// PUT update produk (khusus admin)
async function updateProduct(req, res) {
    try {
        const { id } = req.params;
        const { category_id, name, brand, purchase_price, selling_price, stock_qty, unit, show_on_web, purchase_date, product_code, } = req.body;
        const [existing] = await database_1.pool.query('SELECT id FROM products WHERE id = ?', [id]);
        if (existing.length === 0) {
            return res.status(404).json({ message: 'Produk tidak ditemukan' });
        }
        await database_1.pool.query(`UPDATE products SET
        category_id = ?, name = ?, brand = ?, purchase_price = ?, selling_price = ?,
        stock_qty = ?, unit = ?, show_on_web = ?, purchase_date = ?, product_code = ?
       WHERE id = ?`, [
            category_id || null, name, brand || null,
            purchase_price || 0, selling_price, stock_qty || 0,
            unit || 'pcs', show_on_web || false,
            purchase_date || null, product_code || null, id,
        ]);
        res.json({ message: 'Produk berhasil diperbarui' });
    }
    catch (error) {
        console.error('Update product error:', error);
        res.status(500).json({ message: 'Gagal memperbarui produk' });
    }
}
// DELETE produk (khusus admin)
async function deleteProduct(req, res) {
    try {
        const { id } = req.params;
        const [existing] = await database_1.pool.query('SELECT id FROM products WHERE id = ?', [id]);
        if (existing.length === 0) {
            return res.status(404).json({ message: 'Produk tidak ditemukan' });
        }
        await database_1.pool.query('DELETE FROM products WHERE id = ?', [id]);
        res.json({ message: 'Produk berhasil dihapus' });
    }
    catch (error) {
        console.error('Delete product error:', error);
        res.status(500).json({ message: 'Gagal menghapus produk' });
    }
}
// POST upload foto produk (khusus admin, bisa banyak foto sekaligus)
async function uploadProductPhotos(req, res) {
    try {
        const { id } = req.params;
        const files = req.files;
        if (!files || files.length === 0) {
            return res.status(400).json({ message: 'Tidak ada file yang di-upload' });
        }
        const [existing] = await database_1.pool.query('SELECT id FROM products WHERE id = ?', [id]);
        if (existing.length === 0) {
            return res.status(404).json({ message: 'Produk tidak ditemukan' });
        }
        const insertedPhotos = [];
        for (const file of files) {
            const photoUrl = `/uploads/${file.filename}`;
            const [result] = await database_1.pool.query('INSERT INTO product_photos (product_id, photo_url) VALUES (?, ?)', [id, photoUrl]);
            insertedPhotos.push({ id: result.insertId, photo_url: photoUrl });
        }
        res.status(201).json({ message: 'Foto berhasil di-upload', photos: insertedPhotos });
    }
    catch (error) {
        console.error('Upload photos error:', error);
        res.status(500).json({ message: 'Gagal upload foto' });
    }
}
// DELETE satu foto produk (khusus admin)
async function deleteProductPhoto(req, res) {
    try {
        const { photoId } = req.params;
        const [existing] = await database_1.pool.query('SELECT id FROM product_photos WHERE id = ?', [photoId]);
        if (existing.length === 0) {
            return res.status(404).json({ message: 'Foto tidak ditemukan' });
        }
        await database_1.pool.query('DELETE FROM product_photos WHERE id = ?', [photoId]);
        res.json({ message: 'Foto berhasil dihapus' });
    }
    catch (error) {
        console.error('Delete photo error:', error);
        res.status(500).json({ message: 'Gagal menghapus foto' });
    }
}
