import mysql from 'mysql2/promise'
import dotenv from 'dotenv'

dotenv.config()

const dbPort = process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: dbPort,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Aiven mewajibkan koneksi SSL. rejectUnauthorized: false cukup buat langkah awal;
  // kalau nanti mau lebih ketat, bisa pasang CA cert yang Aiven kasih di dashboard mereka.
  ssl: {
    rejectUnauthorized: false,
  },
})

export async function testConnection() {
  try {
    const connection = await pool.getConnection()
    console.log('✅ Koneksi ke MySQL (Aiven) berhasil!')
    connection.release()
  } catch (error) {
    console.error('❌ Gagal konek ke MySQL:', error)
  }
}
