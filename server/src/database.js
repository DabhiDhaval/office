import mongoose from 'mongoose'
import { config } from './config.js'

let connectionPromise

export class MongoConnectionError extends Error {
  constructor(message) {
    super(message)
    this.name = 'MongoConnectionError'
  }
}

export function getMongoConnectionErrorMessage(error) {
  const serverErrors = error?.reason?.servers
  const nestedMessages = serverErrors instanceof Map
    ? [...serverErrors.values()].map((server) => `${server.error?.code || ''} ${server.error?.message || ''}`)
    : []
  const details = [
    error?.name,
    error?.code,
    error?.codeName,
    error?.message,
    error?.cause?.code,
    error?.cause?.message,
    ...nestedMessages
  ].filter(Boolean).join(' ').toLowerCase()

  if (/authentication failed|bad auth|authentication error/.test(details) || error?.code === 18) {
    return 'MongoDB authentication failed. Check the database username and password configured in server/.env or the deployment environment.'
  }
  if (/ip address.*(not allowed|not whitelisted)|not whitelisted|ip access list|network access.*(deny|block)/.test(details)) {
    return 'MongoDB Atlas blocked this network connection. Add this machine or deployment IP to Atlas Network Access, then retry.'
  }
  if (/invalid (mongodb )?connection string|invalid scheme|must be a mongodb/.test(details)) {
    return 'MONGODB_URI is invalid. Set a valid mongodb:// or mongodb+srv:// connection string in server/.env or the deployment environment.'
  }
  if (/econnrefused|enotfound|eai_again|etimedout|ehostunreach|enetunreach|server selection timed out|could not connect to any servers/.test(details)) {
    return 'Could not reach MongoDB. Check MONGODB_URI, cluster status, DNS/network connectivity, and the Atlas Network Access IP allowlist.'
  }
  if (/not authorized|unauthorized|code 13/.test(details) || error?.code === 13) {
    return 'MongoDB denied the operation. Check that the database user has read/write access to the target database.'
  }
  return 'Could not connect to MongoDB. Check MONGODB_URI, Atlas credentials, cluster status, and the Network Access IP allowlist.'
}

export async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) return mongoose.connection
  if (mongoose.connection.readyState === 2 && connectionPromise) return connectionPromise
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(config.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10
    }).then(() => mongoose.connection).catch((error) => {
      connectionPromise = undefined
      throw new MongoConnectionError(getMongoConnectionErrorMessage(error))
    })
  }
  return connectionPromise
}
