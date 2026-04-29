import express from 'express'
import jwt from 'jsonwebtoken'
import { query } from '../db.js'
import { config } from '../config.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { HttpError } from '../utils/httpError.js'
import { verifyPassword } from '../utils/password.js'

const router = express.Router()

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { username, password } = req.body ?? {}
    if (!username || !password) throw new HttpError(400, 'username and password are required')

    const rows = await query(
      'SELECT id, username, password_hash, role FROM users WHERE username = :username LIMIT 1',
      { username }
    )

    const user = rows[0]
    if (!user) throw new HttpError(401, 'Invalid credentials')

    const ok = await verifyPassword(password, user.password_hash)
    if (!ok) throw new HttpError(401, 'Invalid credentials')

    const token = jwt.sign(
      { sub: String(user.id), role: user.role },
      config.jwtSecret,
      { expiresIn: '7d' }
    )

    res.json({
      token,
      user: { id: user.id, username: user.username, role: user.role },
    })
  })
)

export default router
