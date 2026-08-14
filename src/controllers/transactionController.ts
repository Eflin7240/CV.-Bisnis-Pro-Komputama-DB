import { Response } from 'express'
import { pool } from '../config/database'
import { AuthRequest } from '../middleware/authMiddleware'

// Generate nomor invoice otomatis: INV-YYYYMMDD-XXX
async function generateInvoiceNumber(category: 'buy' | 'sell') {
  const prefix = category === 'buy' ? 'BEL' : 'INV'
  const today = new Date()
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')

  const [rows]: any = await pool.query(
    `SELECT COUNT(*) as count FROM transactions WHERE invoice_number LIKE ?`,
    [`${prefix}-${dateStr}-%`]
  )

  const nextNumber = (rows[0].count + 1).toString().padStart(3, '0')
  return `${prefix}-${dateStr}-${nextNumber}`
}

// POST buat transaksi baru
export async function createTransaction(req: AuthRequest, res: Response) {
  const connection = await pool.getConnection()

  try {
    await connection.beginTransaction()

    const { items, payment_method, transaction_category, notes } = req.body

    if (!items || items.length === 0) {
      await connection.rollback()
      return res.status(400).json({ message: 'Transaksi harus memiliki minimal 1 item' })
    }

    if (!payment_method) {
      await connection.rollback()
      return res.status(400).json({ message: 'Metode pembayaran wajib diisi' })
    }

    const category = transaction_category === 'buy' ? 'buy' : 'sell'
    const invoiceNumber = await generateInvoiceNumber(category)

    // Hitung total
    let totalAmount = 0
    for (const item of items) {
      totalAmount += item.qty * item.unit_price
    }

    // Insert transaksi utama
    const [transactionResult]: any = await connection.query(
      `INSERT INTO transactions
        (invoice_number, total_amount, payment_method, transaction_category, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [invoiceNumber, totalAmount, payment_method, category, notes || null, req.user?.id]
    )

    const transactionId = transactionResult.insertId

    // Insert setiap item + kurangi stok (kalau sell) atau tambah stok (kalau buy)
    for (const item of items) {
      const subtotal = item.qty * item.unit_price

      await connection.query(
        `INSERT INTO transaction_items
          (transaction_id, item_type, item_id, item_name, qty, unit_price, subtotal)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [transactionId, item.item_type, item.item_id, item.item_name, item.qty, item.unit_price, subtotal]
      )

      // Update stok produk kalau item_type adalah 'product'
      if (item.item_type === 'product') {
        if (category === 'sell') {
          // Jual: kurangi stok, cek dulu stok cukup
          const [productRows]: any = await connection.query(
            'SELECT stock_qty FROM products WHERE id = ? FOR UPDATE',
            [item.item_id]
          )
          if (productRows.length === 0) {
            throw new Error(`Produk dengan ID ${item.item_id} tidak ditemukan`)
          }
          if (productRows[0].stock_qty < item.qty) {
            throw new Error(`Stok produk "${item.item_name}" tidak cukup`)
          }
          await connection.query(
            'UPDATE products SET stock_qty = stock_qty - ? WHERE id = ?',
            [item.qty, item.item_id]
          )
        } else {
          // Beli: tambah stok
          await connection.query(
            'UPDATE products SET stock_qty = stock_qty + ? WHERE id = ?',
            [item.qty, item.item_id]
          )
        }
      }
    }

    await connection.commit()

    res.status(201).json({
      message: 'Transaksi berhasil disimpan',
      invoice_number: invoiceNumber,
      transaction_id: transactionId,
      total_amount: totalAmount,
    })
  } catch (error: any) {
    await connection.rollback()
    console.error('Create transaction error:', error)
    res.status(400).json({ message: error.message || 'Gagal menyimpan transaksi' })
  } finally {
    connection.release()
  }
}

// DELETE transaksi (khusus admin) — otomatis mengembalikan stok produk terkait
export async function deleteTransaction(req: AuthRequest, res: Response) {
  const connection = await pool.getConnection()

  try {
    await connection.beginTransaction()

    const { id } = req.params

    const [transactions]: any = await connection.query(
      'SELECT id, transaction_category FROM transactions WHERE id = ?',
      [id]
    )

    if (transactions.length === 0) {
      await connection.rollback()
      return res.status(404).json({ message: 'Transaksi tidak ditemukan' })
    }

    const category = transactions[0].transaction_category

    const [items]: any = await connection.query(
      'SELECT item_type, item_id, qty FROM transaction_items WHERE transaction_id = ?',
      [id]
    )

    // Balikin stok produk sesuai kategori transaksi (kebalikan dari saat transaksi dibuat)
    for (const item of items) {
      if (item.item_type === 'product') {
        if (category === 'sell') {
          // Dulu jual (stok berkurang) -> sekarang dibalikin (stok nambah lagi)
          await connection.query(
            'UPDATE products SET stock_qty = stock_qty + ? WHERE id = ?',
            [item.qty, item.item_id]
          )
        } else {
          // Dulu beli (stok nambah) -> sekarang dibalikin (stok berkurang lagi)
          await connection.query(
            'UPDATE products SET stock_qty = GREATEST(stock_qty - ?, 0) WHERE id = ?',
            [item.qty, item.item_id]
          )
        }
      }
    }

    await connection.query('DELETE FROM transaction_items WHERE transaction_id = ?', [id])
    await connection.query('DELETE FROM transactions WHERE id = ?', [id])

    await connection.commit()

    res.json({ message: 'Transaksi berhasil dihapus dan stok produk telah disesuaikan' })
  } catch (error) {
    await connection.rollback()
    console.error('Delete transaction error:', error)
    res.status(500).json({ message: 'Gagal menghapus transaksi' })
  } finally {
    connection.release()
  }
}

// GET semua transaksi (dengan filter periode, metode bayar, search)
export async function getTransactions(req: AuthRequest, res: Response) {
  try {
    const { start_date, end_date, payment_method, search, category } = req.query

    let query = `
      SELECT t.*, u.name as created_by_name
      FROM transactions t
      LEFT JOIN users u ON t.created_by = u.id
      WHERE 1=1
    `
    const params: any[] = []

    if (start_date) {
      query += ' AND DATE(t.transaction_date) >= ?'
      params.push(start_date)
    }
    if (end_date) {
      query += ' AND DATE(t.transaction_date) <= ?'
      params.push(end_date)
    }
    if (payment_method) {
      query += ' AND t.payment_method = ?'
      params.push(payment_method)
    }
    if (category) {
      query += ' AND t.transaction_category = ?'
      params.push(category)
    }
    if (search) {
      query += ' AND t.invoice_number LIKE ?'
      params.push(`%${search}%`)
    }

    query += ' ORDER BY t.transaction_date DESC'

    const [transactions]: any = await pool.query(query, params)

    res.json(transactions)
  } catch (error) {
    console.error('Get transactions error:', error)
    res.status(500).json({ message: 'Gagal mengambil data transaksi' })
  }
}

// GET detail satu transaksi (dengan item-itemnya)
export async function getTransactionById(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params

    const [transactions]: any = await pool.query(
      `SELECT t.*, u.name as created_by_name
       FROM transactions t
       LEFT JOIN users u ON t.created_by = u.id
       WHERE t.id = ?`,
      [id]
    )

    if (transactions.length === 0) {
      return res.status(404).json({ message: 'Transaksi tidak ditemukan' })
    }

    const [items]: any = await pool.query(
      'SELECT * FROM transaction_items WHERE transaction_id = ?',
      [id]
    )

    const transaction = transactions[0]
    transaction.items = items

    res.json(transaction)
  } catch (error) {
    console.error('Get transaction detail error:', error)
    res.status(500).json({ message: 'Gagal mengambil detail transaksi' })
  }
}

// GET ringkasan laporan (total pemasukan, jumlah transaksi, rata-rata)
export async function getTransactionSummary(req: AuthRequest, res: Response) {
  try {
    const { start_date, end_date } = req.query

    let query = `
      SELECT
        COUNT(*) as total_transaksi,
        COALESCE(SUM(total_amount), 0) as total_pemasukan
      FROM transactions
      WHERE transaction_category = 'sell'
    `
    const params: any[] = []

    if (start_date) {
      query += ' AND DATE(transaction_date) >= ?'
      params.push(start_date)
    }
    if (end_date) {
      query += ' AND DATE(transaction_date) <= ?'
      params.push(end_date)
    }

    const [rows]: any = await pool.query(query, params)
    const summary = rows[0]
    const rataRata = summary.total_transaksi > 0
      ? Math.round(summary.total_pemasukan / summary.total_transaksi)
      : 0

    res.json({
      total_transaksi: summary.total_transaksi,
      total_pemasukan: summary.total_pemasukan,
      rata_rata: rataRata,
    })
  } catch (error) {
    console.error('Get summary error:', error)
    res.status(500).json({ message: 'Gagal mengambil ringkasan' })
  }
}

// TAMBAHKAN dua fungsi ini ke file src/controllers/transactionController.ts yang sudah ada
// (jangan hapus fungsi yang lama, tambahkan di bagian bawah file)

// GANTI seluruh fungsi getSalesChart yang lama di transactionController.ts dengan ini

export async function getSalesChart(req: AuthRequest, res: Response) {
  try {
    const { period, start_date, end_date, cashier_id } = req.query

    let query = ''
    const params: any[] = []

    if (period === 'today') {
      query = `
        SELECT
          DATE_FORMAT(transaction_date, '%H:00') AS label,
          HOUR(transaction_date) AS sort_key,
          SUM(total_amount) AS total
        FROM transactions
        WHERE transaction_category = 'sell'
          AND DATE(transaction_date) = ?
      `

      params.push(start_date)

      if (cashier_id && cashier_id !== 'all') {
        query += ` AND created_by = ?`
        params.push(cashier_id)
      }

      query += `
        GROUP BY
          HOUR(transaction_date),
          DATE_FORMAT(transaction_date,'%H:00')
        ORDER BY sort_key
      `

    } else if (period === 'year') {

      query = `
        SELECT
          DATE_FORMAT(transaction_date,'%b') AS label,
          MONTH(transaction_date) AS sort_key,
          SUM(total_amount) AS total
        FROM transactions
        WHERE transaction_category='sell'
          AND DATE(transaction_date)>=?
          AND DATE(transaction_date)<=?
      `

      params.push(start_date, end_date)

      if (cashier_id && cashier_id !== 'all') {
        query += ` AND created_by = ?`
        params.push(cashier_id)
      }

      query += `
        GROUP BY
          MONTH(transaction_date),
          DATE_FORMAT(transaction_date,'%b')
        ORDER BY sort_key
      `

    } else {

      query = `
        SELECT
          DATE_FORMAT(transaction_date,'%d %b') AS label,
          DATE(transaction_date) AS sort_key,
          SUM(total_amount) AS total
        FROM transactions
        WHERE transaction_category='sell'
          AND DATE(transaction_date)>=?
          AND DATE(transaction_date)<=?
      `

      params.push(start_date, end_date)

      if (cashier_id && cashier_id !== 'all') {
        query += ` AND created_by = ?`
        params.push(cashier_id)
      }

      query += `
        GROUP BY
          DATE(transaction_date),
          DATE_FORMAT(transaction_date,'%d %b')
        ORDER BY sort_key
      `
    }

    const [rows]: any = await pool.query(query, params)

    res.json(rows)

  } catch (error) {

    console.error('Get sales chart error:', error)

    res.status(500).json({
      message: 'Gagal mengambil data grafik'
    })

  }
}

export async function getSalesByCategory(req: AuthRequest, res: Response) {
  try {

    const { start_date, end_date, cashier_id } = req.query

    let query = `
      SELECT
        c.name AS category_name,
        COUNT(ti.id) AS total_transaksi,
        COALESCE(SUM(ti.subtotal),0) AS total_pemasukan
      FROM transactions t
      INNER JOIN transaction_items ti
        ON t.id = ti.transaction_id
      INNER JOIN products p
        ON p.id = ti.item_id
      LEFT JOIN categories c
        ON c.id = p.category_id
      WHERE
        t.transaction_category = 'sell'
        AND ti.item_type = 'product'
    `

    const params:any[]=[]

    if(start_date){
      query += ` AND DATE(t.transaction_date)>=?`
      params.push(start_date)
    }

    if(end_date){
      query += ` AND DATE(t.transaction_date)<=?`
      params.push(end_date)
    }

    if(cashier_id && cashier_id!=='all'){
      query += ` AND t.created_by=?`
      params.push(cashier_id)
    }

    query += `
      GROUP BY
        c.id,
        c.name
      ORDER BY
        total_pemasukan DESC
    `

    const [rows]:any = await pool.query(query,params)

    res.json(rows)

  } catch(error){

    console.error("Get sales by category error:",error)

    res.status(500).json({
      message:"Gagal mengambil data kategori"
    })

  }}