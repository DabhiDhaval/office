import { app } from './app.js'
import { connectToDatabase } from './database.js'
import { toExpressRequestUrl } from './vercel-routing.js'

export default async function vercelHandler(req, res) {
  try {
    await connectToDatabase()
  } catch (error) {
    console.error('Unable to connect to MongoDB:', error.message)
    return res.status(503).json({ message: 'Database is temporarily unavailable' })
  }

  req.url = toExpressRequestUrl(req.url, req.query?.__vercel_path)
  return app(req, res)
}
