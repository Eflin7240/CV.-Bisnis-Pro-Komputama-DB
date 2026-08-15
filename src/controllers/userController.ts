import { Response } from 'express'
import bcrypt from 'bcryptjs'
import { pool } from '../config/database'
import { AuthRequest } from '../middleware/authMiddleware'

// GET semua user (khusus admin)
export async function getAllUsers(req: AuthRequest, res: Response) {
  try {
    const [users]: any = await pool.query(
      'SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC'
    )
    res.json(users)
  } catch (error) {
    console.error('Get all users error:', error)
    res.status(500).json({ message: 'Gagal mengambil data user' })
  }
}

// POST tambah user baru (khusus admin)
export async function createUser(req: AuthRequest, res: Response) {
  try {
    const { name, email, password, role } = req.body

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'Semua field wajib diisi' })
    }

    if (!['admin', 'kasir'].includes(role)) {
      return res.status(400).json({ message: 'Role tidak valid' })
    }

    const [existing]: any = await pool.query('SELECT id FROM users WHERE email = ?', [email])
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Email sudah terdaftar' })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const [result]: any = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hashedPassword, role]
    )

    res.status(201).json({ message: 'User berhasil ditambahkan', id: result.insertId })
  } catch (error) {
    console.error('Create user error:', error)
    res.status(500).json({ message: 'Gagal menambahkan user' })
  }
}

// PUT edit data user: nama, email, dan opsional password baru (khusus admin)
export async function updateUser(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params
    const { name, email, password } = req.body

    if (!name || !email) {
      return res.status(400).json({ message: 'Nama dan email wajib diisi' })
    }

    const [users]: any = await pool.query('SELECT id FROM users WHERE id = ?', [id])
    if (users.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' })
    }

    const [existingEmail]: any = await pool.query(
      'SELECT id FROM users WHERE email = ? AND id != ?',
      [email, id]
    )
    if (existingEmail.length > 0) {
      return res.status(400).json({ message: 'Email sudah dipakai user lain' })
    }

    if (password) {
      if (password.length < 6) {
        return res.status(400).json({ message: 'Password baru minimal 6 karakter' })
      }
      const hashedPassword = await bcrypt.hash(password, 10)
      await pool.query(
        'UPDATE users SET name = ?, email = ?, password = ? WHERE id = ?',
        [name, email, hashedPassword, id]
      )
    } else {
      await pool.query('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, id])
    }

    res.json({ message: 'Akun berhasil diperbarui' })
  } catch (error) {
    console.error('Update user error:', error)
    res.status(500).json({ message: 'Gagal memperbarui akun' })
  }
}

// PUT nonaktifkan / aktifkan user (khusus admin)
export async function toggleUserActive(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params

    if (Number(id) === req.user?.id) {
      return res.status(400).json({ message: 'Tidak bisa menonaktifkan akun sendiri' })
    }

    const [users]: any = await pool.query('SELECT is_active FROM users WHERE id = ?', [id])
    if (users.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' })
    }

    const newStatus = !users[0].is_active
    await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [newStatus, id])

    res.json({ message: newStatus ? 'User diaktifkan' : 'User dinonaktifkan', is_active: newStatus })
  } catch (error) {
    console.error('Toggle user active error:', error)
    res.status(500).json({ message: 'Gagal mengubah status user' })
  }
}

// PUT reset password user (khusus admin)
export async function resetUserPassword(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params
    const { new_password } = req.body

    if (!new_password || new_password.length < 6) {
      return res.status(400).json({ message: 'Password baru minimal 6 karakter' })
    }

    const [users]: any = await pool.query('SELECT id FROM users WHERE id = ?', [id])
    if (users.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' })
    }

    const hashedPassword = await bcrypt.hash(new_password, 10)
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, id])

    res.json({ message: 'Password berhasil direset' })
  } catch (error) {
    console.error('Reset password error:', error)
    res.status(500).json({ message: 'Gagal reset password' })
  }
}
