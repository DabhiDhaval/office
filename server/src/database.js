import mongoose from 'mongoose'
import { config } from './config.js'

let connectionPromise

export async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) return mongoose.connection
  if (mongoose.connection.readyState === 2 && connectionPromise) return connectionPromise
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(config.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10
    }).then(() => mongoose.connection).catch((error) => {
      connectionPromise = undefined
      throw error
    })
  }
  return connectionPromise
}
