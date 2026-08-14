import { Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool } from '../config/database'

const JWT_SECRET = process.env.JWT_SECRET || 'ganti_ini_dengan_secret_yang_lebih_aman'

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan password wajib diisi' })
    }

    const [rows]: any = await pool.query(
      'SELECT * FROM users WHERE email = ? AND is_active = TRUE',
      [email]
    )

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email atau password salah' })
    }

    const user = rows[0]
    const isPasswordValid = await bcrypt.compare(password, user.password)

    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Email atau password salah' })
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: '1d' }
    )

    res.json({
      message: 'Login berhasil',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ message: 'Terjadi kesalahan server' })
  }
}

export async function getUsers(req: Request, res: Response) {
  try {
    const [rows]: any = await pool.query(
      'SELECT id, name, email, role FROM users WHERE is_active = TRUE'
    )
    res.json(rows)
  } catch (error) {
    console.error('Get users error:', error)
    res.status(500).json({ message: 'Terjadi kesalahan server' })
  }
}
