import { Response } from 'express'
import { pool } from '../config/database'
import { AuthRequest } from '../middleware/authMiddleware'

export async function getCategories(req: AuthRequest, res: Response) {
  try {
    const [categories]: any = await pool.query('SELECT * FROM categories ORDER BY id')
    res.json(categories)
  } catch (error) {
    console.error('Get categories error:', error)
    res.status(500).json({ message: 'Gagal mengambil data kategori' })
  }
}
