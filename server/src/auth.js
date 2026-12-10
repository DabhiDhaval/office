import jwt from 'jsonwebtoken'
import { User } from './models.js'
import { config } from './config.js'

export async function authenticate(req, res, next) {
  const header = req.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return res.status(401).json({ message: 'Authentication required' })
  try {
    const payload = jwt.verify(token, config.JWT_SECRET)
    const user = await User.findById(payload.sub).select('_id name email role active tokenVersion')
    if (!user?.active) return res.status(401).json({ message: 'Account is inactive' })
    if (payload.ver !== user.tokenVersion) return res.status(401).json({ message: 'Session has been signed out' })
    req.user = user
    return next()
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session' })
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ message: 'You do not have permission to perform this action' })
    return next()
  }
}
