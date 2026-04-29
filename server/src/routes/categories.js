import express from 'express'
import { query } from '../db.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { HttpError } from '../utils/httpError.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = express.Router()

// List all categories
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const activeOnly = req.query.active === 'true'
    const where = activeOnly ? 'WHERE is_active = 1' : ''
    const rows = await query(
      `SELECT id, name, description, is_active, created_at FROM categories ${where} ORDER BY name ASC`,
      {}
    )
    res.json({
      categories: rows.map(r => ({
        id: r.id,
        name: r.name,
        description: r.description,
        isActive: Boolean(r.is_active),
        createdAt: r.created_at,
      })),
    })
  })
)

// Create category
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { name, description } = req.body ?? {}
    if (!name) throw new HttpError(400, 'Name is required')

    const result = await query(
      'INSERT INTO categories (name, description) VALUES (:name, :description)',
      { name, description: description || null }
    )
    res.status(201).json({ id: result.insertId })
  })
)

// Update category
router.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id)
    const { name, description, isActive } = req.body ?? {}

    const updates = []
    const params = { id }

    if (name !== undefined) {
      updates.push('name = :name')
      params.name = name
    }
    if (description !== undefined) {
      updates.push('description = :description')
      params.description = description
    }
    if (typeof isActive === 'boolean') {
      updates.push('is_active = :is_active')
      params.is_active = isActive ? 1 : 0
    }

    if (updates.length === 0) throw new HttpError(400, 'No fields to update')

    await query(`UPDATE categories SET ${updates.join(', ')} WHERE id = :id`, params)
    res.json({ ok: true })
  })
)

// Delete category
router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id)
    await query('DELETE FROM categories WHERE id = :id', { id })
    res.json({ ok: true })
  })
)

export default router
