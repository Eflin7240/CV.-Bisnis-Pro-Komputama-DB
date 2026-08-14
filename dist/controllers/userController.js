"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllUsers = getAllUsers;
exports.createUser = createUser;
exports.toggleUserActive = toggleUserActive;
exports.resetUserPassword = resetUserPassword;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_1 = require("../config/database");
// GET semua user (khusus admin)
async function getAllUsers(req, res) {
    try {
        const [users] = await database_1.pool.query('SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC');
        res.json(users);
    }
    catch (error) {
        console.error('Get all users error:', error);
        res.status(500).json({ message: 'Gagal mengambil data user' });
    }
}
// POST tambah user baru (khusus admin)
async function createUser(req, res) {
    try {
        const { name, email, password, role } = req.body;
        if (!name || !email || !password || !role) {
            return res.status(400).json({ message: 'Semua field wajib diisi' });
        }
        if (!['admin', 'kasir'].includes(role)) {
            return res.status(400).json({ message: 'Role tidak valid' });
        }
        const [existing] = await database_1.pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ message: 'Email sudah terdaftar' });
        }
        const hashedPassword = await bcryptjs_1.default.hash(password, 10);
        const [result] = await database_1.pool.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [name, email, hashedPassword, role]);
        res.status(201).json({ message: 'User berhasil ditambahkan', id: result.insertId });
    }
    catch (error) {
        console.error('Create user error:', error);
        res.status(500).json({ message: 'Gagal menambahkan user' });
    }
}
// PUT nonaktifkan / aktifkan user (khusus admin)
async function toggleUserActive(req, res) {
    try {
        const { id } = req.params;
        if (Number(id) === req.user?.id) {
            return res.status(400).json({ message: 'Tidak bisa menonaktifkan akun sendiri' });
        }
        const [users] = await database_1.pool.query('SELECT is_active FROM users WHERE id = ?', [id]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'User tidak ditemukan' });
        }
        const newStatus = !users[0].is_active;
        await database_1.pool.query('UPDATE users SET is_active = ? WHERE id = ?', [newStatus, id]);
        res.json({ message: newStatus ? 'User diaktifkan' : 'User dinonaktifkan', is_active: newStatus });
    }
    catch (error) {
        console.error('Toggle user active error:', error);
        res.status(500).json({ message: 'Gagal mengubah status user' });
    }
}
// PUT reset password user (khusus admin)
async function resetUserPassword(req, res) {
    try {
        const { id } = req.params;
        const { new_password } = req.body;
        if (!new_password || new_password.length < 6) {
            return res.status(400).json({ message: 'Password baru minimal 6 karakter' });
        }
        const [users] = await database_1.pool.query('SELECT id FROM users WHERE id = ?', [id]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'User tidak ditemukan' });
        }
        const hashedPassword = await bcryptjs_1.default.hash(new_password, 10);
        await database_1.pool.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, id]);
        res.json({ message: 'Password berhasil direset' });
    }
    catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({ message: 'Gagal reset password' });
    }
}
