import express from 'express'
import { query } from '../db.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { HttpError } from '../utils/httpError.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = express.Router()

router.get(
  '/',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const rows = await query(
      'SELECT id, title, body, created_at FROM announcements ORDER BY created_at DESC LIMIT 50',
      {}
    )
    res.json({ announcements: rows })
  })
)

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { title, body } = req.body ?? {}
    if (!title || !body) throw new HttpError(400, 'title and body are required')

    const result = await query(
      'INSERT INTO announcements (title, body) VALUES (:title, :body)',
      { title, body }
    )

    res.status(201).json({ id: result.insertId })
  })
)

router.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id)
    const { title, body } = req.body ?? {}

    const updates = []
    const params = { id }

    if (title !== undefined) {
      updates.push('title = :title')
      params.title = title
    }
    if (body !== undefined) {
      updates.push('body = :body')
      params.body = body
    }

    if (updates.length === 0) throw new HttpError(400, 'No fields to update')

    await query(`UPDATE announcements SET ${updates.join(', ')} WHERE id = :id`, params)
    res.json({ ok: true })
  })
)

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id)
    await query('DELETE FROM announcements WHERE id = :id', { id })
    res.json({ ok: true })
  })
)

export default router
