"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTransaction = createTransaction;
exports.getTransactions = getTransactions;
exports.getTransactionById = getTransactionById;
exports.getTransactionSummary = getTransactionSummary;
const database_1 = require("../config/database");
// Generate nomor invoice otomatis: INV-YYYYMMDD-XXX
async function generateInvoiceNumber(category) {
    const prefix = category === 'buy' ? 'BEL' : 'INV';
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const [rows] = await database_1.pool.query(`SELECT COUNT(*) as count FROM transactions WHERE invoice_number LIKE ?`, [`${prefix}-${dateStr}-%`]);
    const nextNumber = (rows[0].count + 1).toString().padStart(3, '0');
    return `${prefix}-${dateStr}-${nextNumber}`;
}
// POST buat transaksi baru
async function createTransaction(req, res) {
    const connection = await database_1.pool.getConnection();
    try {
        await connection.beginTransaction();
        const { items, payment_method, transaction_category, notes } = req.body;
        if (!items || items.length === 0) {
            await connection.rollback();
            return res.status(400).json({ message: 'Transaksi harus memiliki minimal 1 item' });
        }
        if (!payment_method) {
            await connection.rollback();
            return res.status(400).json({ message: 'Metode pembayaran wajib diisi' });
        }
        const category = transaction_category === 'buy' ? 'buy' : 'sell';
        const invoiceNumber = await generateInvoiceNumber(category);
        // Hitung total
        let totalAmount = 0;
        for (const item of items) {
            totalAmount += item.qty * item.unit_price;
        }
        // Insert transaksi utama
        const [transactionResult] = await connection.query(`INSERT INTO transactions
        (invoice_number, total_amount, payment_method, transaction_category, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`, [invoiceNumber, totalAmount, payment_method, category, notes || null, req.user?.id]);
        const transactionId = transactionResult.insertId;
        // Insert setiap item + kurangi stok (kalau sell) atau tambah stok (kalau buy)
        for (const item of items) {
            const subtotal = item.qty * item.unit_price;
            await connection.query(`INSERT INTO transaction_items
          (transaction_id, item_type, item_id, item_name, qty, unit_price, subtotal)
         VALUES (?, ?, ?, ?, ?, ?, ?)`, [transactionId, item.item_type, item.item_id, item.item_name, item.qty, item.unit_price, subtotal]);
            // Update stok produk kalau item_type adalah 'product'
            if (item.item_type === 'product') {
                if (category === 'sell') {
                    // Jual: kurangi stok, cek dulu stok cukup
                    const [productRows] = await connection.query('SELECT stock_qty FROM products WHERE id = ? FOR UPDATE', [item.item_id]);
                    if (productRows.length === 0) {
                        throw new Error(`Produk dengan ID ${item.item_id} tidak ditemukan`);
                    }
                    if (productRows[0].stock_qty < item.qty) {
                        throw new Error(`Stok produk "${item.item_name}" tidak cukup`);
                    }
                    await connection.query('UPDATE products SET stock_qty = stock_qty - ? WHERE id = ?', [item.qty, item.item_id]);
                }
                else {
                    // Beli: tambah stok
                    await connection.query('UPDATE products SET stock_qty = stock_qty + ? WHERE id = ?', [item.qty, item.item_id]);
                }
            }
        }
        await connection.commit();
        res.status(201).json({
            message: 'Transaksi berhasil disimpan',
            invoice_number: invoiceNumber,
            transaction_id: transactionId,
            total_amount: totalAmount,
        });
    }
    catch (error) {
        await connection.rollback();
        console.error('Create transaction error:', error);
        res.status(400).json({ message: error.message || 'Gagal menyimpan transaksi' });
    }
    finally {
        connection.release();
    }
}
// GET semua transaksi (dengan filter periode, metode bayar, search)
async function getTransactions(req, res) {
    try {
        const { start_date, end_date, payment_method, search, category } = req.query;
        let query = `
      SELECT t.*, u.name as created_by_name
      FROM transactions t
      LEFT JOIN users u ON t.created_by = u.id
      WHERE 1=1
    `;
        const params = [];
        if (start_date) {
            query += ' AND DATE(t.transaction_date) >= ?';
            params.push(start_date);
        }
        if (end_date) {
            query += ' AND DATE(t.transaction_date) <= ?';
            params.push(end_date);
        }
        if (payment_method) {
            query += ' AND t.payment_method = ?';
            params.push(payment_method);
        }
        if (category) {
            query += ' AND t.transaction_category = ?';
            params.push(category);
        }
        if (search) {
            query += ' AND t.invoice_number LIKE ?';
            params.push(`%${search}%`);
        }
        query += ' ORDER BY t.transaction_date DESC';
        const [transactions] = await database_1.pool.query(query, params);
        res.json(transactions);
    }
    catch (error) {
        console.error('Get transactions error:', error);
        res.status(500).json({ message: 'Gagal mengambil data transaksi' });
    }
}
// GET detail satu transaksi (dengan item-itemnya)
async function getTransactionById(req, res) {
    try {
        const { id } = req.params;
        const [transactions] = await database_1.pool.query(`SELECT t.*, u.name as created_by_name
       FROM transactions t
       LEFT JOIN users u ON t.created_by = u.id
       WHERE t.id = ?`, [id]);
        if (transactions.length === 0) {
            return res.status(404).json({ message: 'Transaksi tidak ditemukan' });
        }
        const [items] = await database_1.pool.query('SELECT * FROM transaction_items WHERE transaction_id = ?', [id]);
        const transaction = transactions[0];
        transaction.items = items;
        res.json(transaction);
    }
    catch (error) {
        console.error('Get transaction detail error:', error);
        res.status(500).json({ message: 'Gagal mengambil detail transaksi' });
    }
}
// GET ringkasan laporan (total pemasukan, jumlah transaksi, rata-rata)
async function getTransactionSummary(req, res) {
    try {
        const { start_date, end_date } = req.query;
        let query = `
      SELECT
        COUNT(*) as total_transaksi,
        COALESCE(SUM(total_amount), 0) as total_pemasukan
      FROM transactions
      WHERE transaction_category = 'sell'
    `;
        const params = [];
        if (start_date) {
            query += ' AND DATE(transaction_date) >= ?';
            params.push(start_date);
        }
        if (end_date) {
            query += ' AND DATE(transaction_date) <= ?';
            params.push(end_date);
        }
        const [rows] = await database_1.pool.query(query, params);
        const summary = rows[0];
        const rataRata = summary.total_transaksi > 0
            ? Math.round(summary.total_pemasukan / summary.total_transaksi)
            : 0;
        res.json({
            total_transaksi: summary.total_transaksi,
            total_pemasukan: summary.total_pemasukan,
            rata_rata: rataRata,
        });
    }
    catch (error) {
        console.error('Get summary error:', error);
        res.status(500).json({ message: 'Gagal mengambil ringkasan' });
    }
}
