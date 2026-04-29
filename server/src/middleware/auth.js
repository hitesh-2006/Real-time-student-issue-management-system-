import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { HttpError } from '../utils/httpError.js'

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return next(new HttpError(401, 'Missing Authorization header'))

  const token = header.slice('Bearer '.length)
  try {
    const payload = jwt.verify(token, config.jwtSecret)
    req.user = {
      id: Number(payload.sub),
      role: payload.role,
    }
    return next()
  } catch {
    return next(new HttpError(401, 'Invalid or expired token'))
  }
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(new HttpError(401, 'Not authenticated'))
    if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Forbidden'))
    return next()
  }
}
