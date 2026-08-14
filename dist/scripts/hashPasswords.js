"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_1 = require("../config/database");
async function hashExistingPasswords() {
    const [users] = await database_1.pool.query('SELECT id, password FROM users');
    for (const user of users) {
        // Skip kalau password sudah di-hash (hash bcrypt selalu mulai dengan $2a$ atau $2b$)
        if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
            console.log(`User ID ${user.id} sudah di-hash, skip.`);
            continue;
        }
        const hashedPassword = await bcryptjs_1.default.hash(user.password, 10);
        await database_1.pool.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, user.id]);
        console.log(`User ID ${user.id} berhasil di-hash.`);
    }
    console.log('✅ Semua password berhasil di-hash!');
    process.exit(0);
}
hashExistingPasswords().catch(err => {
    console.error('Error:', err);
    process.exit(1);
});
