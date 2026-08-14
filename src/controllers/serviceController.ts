import { Response } from 'express'
import { pool } from '../config/database'
import { AuthRequest } from '../middleware/authMiddleware'

async function generateServiceNumber() {
  const [rows]: any = await pool.query('SELECT COUNT(*) as count FROM service_orders')
  const nextNumber = (rows[0].count + 1).toString().padStart(3, '0')
  return `SRV-${nextNumber}`
}

// GET semua service (dengan filter status & search)
export async function getServices(req: AuthRequest, res: Response) {
  try {
    const { status, search } = req.query

    let query = `
      SELECT s.*, u.name as created_by_name
      FROM service_orders s
      LEFT JOIN users u ON s.created_by = u.id
      WHERE 1=1
    `
    const params: any[] = []

    if (status) {
      query += ' AND s.status = ?'
      params.push(status)
    }
    if (search) {
      query += ' AND (s.customer_name LIKE ? OR s.service_number LIKE ? OR s.device_name LIKE ?)'
      params.push(`%${search}%`, `%${search}%`, `%${search}%`)
    }

    query += ' ORDER BY s.created_at DESC'

    const [services]: any = await pool.query(query, params)
    res.json(services)
  } catch (error) {
    console.error('Get services error:', error)
    res.status(500).json({ message: 'Gagal mengambil data service' })
  }
}

// POST buat service baru
export async function createService(req: AuthRequest, res: Response) {
  try {
    const { customer_name, customer_phone, device_name, damage_description, estimated_cost } = req.body

    if (!customer_name || !device_name) {
      return res.status(400).json({ message: 'Nama customer dan nama alat wajib diisi' })
    }

    const serviceNumber = await generateServiceNumber()
    const receivedDate = new Date().toISOString().slice(0, 10)

    const [result]: any = await pool.query(
      `INSERT INTO service_orders
        (service_number, customer_name, customer_phone, device_name, damage_description, estimated_cost, received_date, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [serviceNumber, customer_name, customer_phone || null, device_name, damage_description || null, estimated_cost || 0, receivedDate, req.user?.id]
    )

    res.status(201).json({ message: 'Service berhasil dicatat', id: result.insertId, service_number: serviceNumber })
  } catch (error) {
    console.error('Create service error:', error)
    res.status(500).json({ message: 'Gagal mencatat service' })
  }
}

// PUT update status service
export async function updateServiceStatus(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params
    const { status, final_cost } = req.body

    const validStatuses = ['Pending', 'Diproses', 'Selesai', 'Diambil']
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Status tidak valid' })
    }

    const [existing]: any = await pool.query('SELECT id FROM service_orders WHERE id = ?', [id])
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Service tidak ditemukan' })
    }

    const completedDate = status === 'Selesai' ? new Date().toISOString().slice(0, 10) : null

    if (completedDate) {
      await pool.query(
        'UPDATE service_orders SET status = ?, final_cost = ?, completed_date = ? WHERE id = ?',
        [status, final_cost || null, completedDate, id]
      )
    } else {
      await pool.query('UPDATE service_orders SET status = ? WHERE id = ?', [status, id])
    }

    res.json({ message: 'Status service berhasil diperbarui' })
  } catch (error) {
    console.error('Update service status error:', error)
    res.status(500).json({ message: 'Gagal memperbarui status service' })
  }
}

// DELETE service
export async function deleteService(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params
    const [existing]: any = await pool.query('SELECT id FROM service_orders WHERE id = ?', [id])
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Service tidak ditemukan' })
    }
    await pool.query('DELETE FROM service_orders WHERE id = ?', [id])
    res.json({ message: 'Service berhasil dihapus' })
  } catch (error) {
    console.error('Delete service error:', error)
    res.status(500).json({ message: 'Gagal menghapus service' })
  }
}
