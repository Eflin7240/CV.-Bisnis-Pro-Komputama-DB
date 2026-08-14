import app from './app'
import { testConnection } from './config/database'

const PORT = process.env.PORT || 5000

app.listen(PORT, async () => {
  console.log(`🚀 Server jalan di http://localhost:${PORT}`)
  await testConnection()
})
