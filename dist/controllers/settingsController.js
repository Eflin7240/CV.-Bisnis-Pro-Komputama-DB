"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSettings = getSettings;
exports.updateSettings = updateSettings;
const database_1 = require("../config/database");
async function getSettings(req, res) {
    try {
        const [rows] = await database_1.pool.query('SELECT * FROM store_settings WHERE id = 1');
        res.json(rows[0] || {});
    }
    catch (error) {
        console.error('Get settings error:', error);
        res.status(500).json({ message: 'Gagal mengambil pengaturan' });
    }
}
async function updateSettings(req, res) {
    try {
        const { store_name, store_address, store_phone, min_stock_atk, max_days_service, max_days_consignment, } = req.body;
        await database_1.pool.query(`UPDATE store_settings SET
        store_name = ?, store_address = ?, store_phone = ?,
        min_stock_atk = ?, max_days_service = ?, max_days_consignment = ?
       WHERE id = 1`, [store_name, store_address, store_phone, min_stock_atk, max_days_service, max_days_consignment]);
        res.json({ message: 'Pengaturan berhasil disimpan' });
    }
    catch (error) {
        console.error('Update settings error:', error);
        res.status(500).json({ message: 'Gagal menyimpan pengaturan' });
    }
}
