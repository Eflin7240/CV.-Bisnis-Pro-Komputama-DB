import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import authRoutes from './routes/authRoutes'
import productRoutes from './routes/productRoutes'
import transactionRoutes from './routes/transactionRoutes'
import serviceRoutes from './routes/serviceRoutes'
import consignmentRoutes from './routes/consignmentRoutes'
import categoryRoutes from './routes/categoryRoutes'
import settingsRoutes from './routes/settingsRoutes'
import userRoutes from './routes/userRoutes'

dotenv.config()

const app = express()

// PENTING: tambahin domain Vercel bisnis-pro-web kamu ke WEB_PRODUCTION_URL (env var)
// biar cuma web kamu yang boleh akses, bukan sembarang situs
const allowedOrigins = [
  process.env.WEB_LOCAL_URL,
  process.env.WEB_PRODUCTION_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  // Aplikasi Tauri (admin/kasir): port 1420 dipakai saat mode development,
  // sedangkan 'tauri://localhost' / 'https://tauri.localhost' dipakai versi .exe yang sudah jadi
  'http://localhost:1420',
  'http://127.0.0.1:1420',
  'tauri://localhost',
  'https://tauri.localhost',
  'http://tauri.localhost' ,
].filter((origin): origin is string => Boolean(origin))

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) {
      callback(null, true)
      return
    }

    const normalizedOrigin = origin.replace(/\/$/, '')
    const isAllowed = allowedOrigins.some((allowed) => allowed.replace(/\/$/, '') === normalizedOrigin)

    if (isAllowed || process.env.NODE_ENV !== 'production') {
      callback(null, true)
      return
    }

    callback(new Error('Blocked by CORS'))
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))
app.use(express.json())

// CATATAN: baris `app.use('/uploads', express.static(...))` yang dulu ada di sini
// udah dihapus — foto sekarang di-serve langsung dari Supabase Storage (URL publik),
// jadi backend nggak perlu nge-serve file lokal lagi.

app.get('/', (req, res) => {
  res.json({ message: 'Backend Bisnis Pro Komputama berjalan!' })
})

app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/transactions', transactionRoutes)
app.use('/api/services', serviceRoutes)
app.use('/api/consignment-notes', consignmentRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/users', userRoutes)

export default app
