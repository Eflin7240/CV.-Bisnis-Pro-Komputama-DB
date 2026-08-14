import { Response } from 'express'
import { pool } from '../config/database'
import { AuthRequest } from '../middleware/authMiddleware'

async function generateNoteNumber() {
  const [rows]: any = await pool.query('SELECT COUNT(*) as count FROM consignment_notes')
  const nextNumber = (rows[0].count + 1).toString().padStart(3, '0')
  return `NTA-${nextNumber}`
}

// GET semua nota titip (dengan filter status, search, dan info "hari ke berapa")
export async function getConsignmentNotes(req: AuthRequest, res: Response) {
  try {
    const { status, search } = req.query

    let query = `
      SELECT c.*, u.name as created_by_name,
        DATEDIFF(CURDATE(), c.received_date) as days_ago
      FROM consignment_notes c
      LEFT JOIN users u ON c.created_by = u.id
      WHERE 1=1
    `
    const params: any[] = []

    if (status) {
      query += ' AND c.status = ?'
      params.push(status)
    }
    if (search) {
      query += ' AND (c.customer_name LIKE ? OR c.note_number LIKE ?)'
      params.push(`%${search}%`, `%${search}%`)
    }

    query += ' ORDER BY c.created_at DESC'

    const [notes]: any = await pool.query(query, params)
    res.json(notes)
  } catch (error) {
    console.error('Get consignment notes error:', error)
    res.status(500).json({ message: 'Gagal mengambil data nota titip' })
  }
}

// POST buat nota titip baru
export async function createConsignmentNote(req: AuthRequest, res: Response) {
  try {
    const { customer_name, customer_phone, item_description, notes } = req.body

    if (!customer_name || !item_description) {
      return res.status(400).json({ message: 'Nama customer dan deskripsi barang wajib diisi' })
    }

    const noteNumber = await generateNoteNumber()
    const receivedDate = new Date().toISOString().slice(0, 10)

    const [result]: any = await pool.query(
      `INSERT INTO consignment_notes
        (note_number, customer_name, customer_phone, item_description, received_date, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [noteNumber, customer_name, customer_phone || null, item_description, receivedDate, notes || null, req.user?.id]
    )

    res.status(201).json({ message: 'Nota titip berhasil dicatat', id: result.insertId, note_number: noteNumber })
  } catch (error) {
    console.error('Create consignment note error:', error)
    res.status(500).json({ message: 'Gagal mencatat nota titip' })
  }
}

// PUT tandai sudah diambil
export async function markAsTaken(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params

    const [existing]: any = await pool.query('SELECT id FROM consignment_notes WHERE id = ?', [id])
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Nota titip tidak ditemukan' })
    }

    await pool.query('UPDATE consignment_notes SET status = ? WHERE id = ?', ['Sudah Diambil', id])
    res.json({ message: 'Nota titip ditandai sudah diambil' })
  } catch (error) {
    console.error('Mark as taken error:', error)
    res.status(500).json({ message: 'Gagal memperbarui status' })
  }
}

// PUT update status bebas (dipakai buat balikin ke 'Dititip')
export async function updateConsignmentStatus(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params
    const { status } = req.body

    const validStatuses = ['Dititip', 'Sudah Diambil']
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Status tidak valid' })
    }

    const [existing]: any = await pool.query('SELECT id FROM consignment_notes WHERE id = ?', [id])
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Nota titip tidak ditemukan' })
    }

    await pool.query('UPDATE consignment_notes SET status = ? WHERE id = ?', [status, id])
    res.json({ message: 'Status nota titip berhasil diperbarui' })
  } catch (error) {
    console.error('Update consignment status error:', error)
    res.status(500).json({ message: 'Gagal memperbarui status nota titip' })
  }
}

// DELETE nota titip
export async function deleteConsignmentNote(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params
    const [existing]: any = await pool.query('SELECT id FROM consignment_notes WHERE id = ?', [id])
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Nota titip tidak ditemukan' })
    }
    await pool.query('DELETE FROM consignment_notes WHERE id = ?', [id])
    res.json({ message: 'Nota titip berhasil dihapus' })
  } catch (error) {
    console.error('Delete consignment note error:', error)
    res.status(500).json({ message: 'Gagal menghapus nota titip' })
  }
}
