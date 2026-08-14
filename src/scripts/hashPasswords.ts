import bcrypt from 'bcryptjs'
import { pool } from '../config/database'

async function hashExistingPasswords() {
  const [users]: any = await pool.query('SELECT id, password FROM users')

  for (const user of users) {
    // Skip kalau password sudah di-hash (hash bcrypt selalu mulai dengan $2a$ atau $2b$)
    if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
      console.log(`User ID ${user.id} sudah di-hash, skip.`)
      continue
    }

    const hashedPassword = await bcrypt.hash(user.password, 10)
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, user.id])
    console.log(`User ID ${user.id} berhasil di-hash.`)
  }

  console.log('✅ Semua password berhasil di-hash!')
  process.exit(0)
}

hashExistingPasswords().catch(err => {
  console.error('Error:', err)
  process.exit(1)
})
