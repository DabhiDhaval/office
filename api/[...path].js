import { app } from '../server/src/app.js'
import { connectToDatabase } from '../server/src/database.js'

export default async function handler(req, res) {
  try {
    await connectToDatabase()
  } catch (error) {
    console.error('Unable to connect to MongoDB:', error.message)
    return res.status(503).json({ message: 'Database is temporarily unavailable' })
  }

  const requestPath = req.url || '/'
  const pathname = requestPath.split('?')[0]
  if (!pathname.startsWith('/api/')) {
    req.url = `/api${requestPath.startsWith('/') ? requestPath : `/${requestPath}`}`
  }
  return app(req, res)
}
