import mongoose from 'mongoose'
import { app } from './app.js'
import { connectToDatabase } from './database.js'
import { config } from './config.js'

try {
  await connectToDatabase()
  const server = app.listen(config.PORT, () => console.log(`Rudra Gems API listening on port ${config.PORT}`))
  const shutdown = async () => {
    server.close(async () => { await mongoose.disconnect(); process.exit(0) })
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
} catch (error) {
  console.error('Unable to connect to MongoDB:', error.message)
  process.exitCode = 1
}
