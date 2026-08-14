"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.pool = void 0;
exports.testConnection = testConnection;
const promise_1 = __importDefault(require("mysql2/promise"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const dbPort = process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306;
exports.pool = promise_1.default.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: dbPort,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
});
async function testConnection() {
    try {
        const connection = await exports.pool.getConnection();
        console.log('✅ Koneksi ke MySQL berhasil!');
        connection.release();
    }
    catch (error) {
        console.error('❌ Gagal konek ke MySQL:', error);
    }
}
