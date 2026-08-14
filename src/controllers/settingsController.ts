import { Response } from 'express'
import { pool } from '../config/database'
import { AuthRequest } from '../middleware/authMiddleware'

export async function getSettings(req: AuthRequest, res: Response) {
  try {
    const [rows]: any = await pool.query('SELECT * FROM store_settings WHERE id = 1')
    res.json(rows[0] || {})
  } catch (error) {
    console.error('Get settings error:', error)
    res.status(500).json({ message: 'Gagal mengambil pengaturan' })
  }
}

export async function updateSettings(req: AuthRequest, res: Response) {
  try {
    const {
      store_name, store_address, store_phone,
      min_stock_atk, max_days_service, max_days_consignment,
    } = req.body

    await pool.query(
      `UPDATE store_settings SET
        store_name = ?, store_address = ?, store_phone = ?,
        min_stock_atk = ?, max_days_service = ?, max_days_consignment = ?
       WHERE id = 1`,
      [store_name, store_address, store_phone, min_stock_atk, max_days_service, max_days_consignment]
    )

    res.json({ message: 'Pengaturan berhasil disimpan' })
  } catch (error) {
    console.error('Update settings error:', error)
    res.status(500).json({ message: 'Gagal menyimpan pengaturan' })
  }
}

// GET backup database (dump SQL lengkap: struktur + data semua tabel)
export async function backupDatabase(req: AuthRequest, res: Response) {
  try {
    const [tables]: any = await pool.query('SHOW TABLES')
    if (tables.length === 0) {
      return res.status(500).json({ message: 'Tidak ada tabel ditemukan di database' })
    }
    const tableKey = Object.keys(tables[0])[0]

    let sql = `-- Backup database cv_bisnis_pro_komputama\n`
    sql += `-- Dibuat otomatis: ${new Date().toISOString()}\n\n`
    sql += `SET NAMES utf8mb4;\n`
    sql += `SET FOREIGN_KEY_CHECKS = 0;\n\n`

    for (const row of tables) {
      const tableName = row[tableKey]

      const [createRows]: any = await pool.query(`SHOW CREATE TABLE \`${tableName}\``)
      const createStatement = createRows[0]['Create Table']

      sql += `-- --------------------------------------------------------\n`
      sql += `-- Struktur tabel: ${tableName}\n`
      sql += `-- --------------------------------------------------------\n\n`
      sql += `DROP TABLE IF EXISTS \`${tableName}\`;\n`
      sql += `${createStatement};\n\n`

      const [dataRows]: any = await pool.query(`SELECT * FROM \`${tableName}\``)
      if (dataRows.length > 0) {
        const columns = Object.keys(dataRows[0])
        const columnList = columns.map(c => `\`${c}\``).join(', ')

        sql += `-- Data tabel: ${tableName} (${dataRows.length} baris)\n`

        const chunkSize = 200
        for (let i = 0; i < dataRows.length; i += chunkSize) {
          const chunk = dataRows.slice(i, i + chunkSize)
          const values = chunk
            .map((r: any) => '(' + columns.map(c => pool.escape(r[c])).join(', ') + ')')
            .join(',\n')
          sql += `INSERT INTO \`${tableName}\` (${columnList}) VALUES\n${values};\n`
        }
        sql += '\n'
      }
    }

    sql += `SET FOREIGN_KEY_CHECKS = 1;\n`

    const filename = `backup-cv-bisnis-pro-komputama-${new Date().toISOString().slice(0, 10)}.sql`
    res.setHeader('Content-Type', 'application/sql; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    res.send(sql)
  } catch (error) {
    console.error('Backup database error:', error)
    res.status(500).json({ message: 'Gagal membuat backup database' })
  }
}
