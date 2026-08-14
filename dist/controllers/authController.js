"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = login;
exports.getUsers = getUsers;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../config/database");
const JWT_SECRET = process.env.JWT_SECRET || 'ganti_ini_dengan_secret_yang_lebih_aman';
async function login(req, res) {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: 'Email dan password wajib diisi' });
        }
        const [rows] = await database_1.pool.query('SELECT * FROM users WHERE email = ? AND is_active = TRUE', [email]);
        if (rows.length === 0) {
            return res.status(401).json({ message: 'Email atau password salah' });
        }
        const user = rows[0];
        const isPasswordValid = await bcryptjs_1.default.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: 'Email atau password salah' });
        }
        const token = jsonwebtoken_1.default.sign({ id: user.id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '1d' });
        res.json({
            message: 'Login berhasil',
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    }
    catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Terjadi kesalahan server' });
    }
}
async function getUsers(req, res) {
    try {
        const [rows] = await database_1.pool.query('SELECT id, name, email, role FROM users WHERE is_active = TRUE');
        res.json(rows);
    }
    catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ message: 'Terjadi kesalahan server' });
    }
}
