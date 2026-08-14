"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCategories = getCategories;
const database_1 = require("../config/database");
async function getCategories(req, res) {
    try {
        const [categories] = await database_1.pool.query('SELECT * FROM categories ORDER BY id');
        res.json(categories);
    }
    catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({ message: 'Gagal mengambil data kategori' });
    }
}
