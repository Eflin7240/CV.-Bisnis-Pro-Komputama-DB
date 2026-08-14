import app from '../src/app'

// Vercel otomatis ngedeteksi ini sebagai Express app dan nge-handle semua
// request yang masuk lewat instance app ini — semua route (/api/auth, /api/products,
// dst) tetap jalan normal karena itu didefinisikan di dalam app.ts
export default app
