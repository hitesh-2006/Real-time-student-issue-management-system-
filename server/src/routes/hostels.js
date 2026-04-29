import express from 'express'
import { query } from '../db.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { HttpError } from '../utils/httpError.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = express.Router()

// List all hostels
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const activeOnly = req.query.active === 'true'
    const where = activeOnly ? 'WHERE is_active = 1' : ''
    const rows = await query(
      `SELECT id, name, blocks, is_active, created_at FROM hostels ${where} ORDER BY name ASC`,
      {}
    )
    res.json({
      hostels: rows.map(r => ({
        id: r.id,
        name: r.name,
        blocks: r.blocks ? r.blocks.split(',') : [],
        isActive: Boolean(r.is_active),
        createdAt: r.created_at,
      })),
    })
  })
)

// Create hostel
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { name, blocks } = req.body ?? {}
    if (!name) throw new HttpError(400, 'Name is required')

    const blocksStr = Array.isArray(blocks) ? blocks.join(',') : blocks || null
    const result = await query(
      'INSERT INTO hostels (name, blocks) VALUES (:name, :blocks)',
      { name, blocks: blocksStr }
    )
    res.status(201).json({ id: result.insertId })
  })
)

// Update hostel
router.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id)
    const { name, blocks, isActive } = req.body ?? {}

    const updates = []
    const params = { id }

    if (name !== undefined) {
      updates.push('name = :name')
      params.name = name
    }
    if (blocks !== undefined) {
      updates.push('blocks = :blocks')
      params.blocks = Array.isArray(blocks) ? blocks.join(',') : blocks
    }
    if (typeof isActive === 'boolean') {
      updates.push('is_active = :is_active')
      params.is_active = isActive ? 1 : 0
    }

    if (updates.length === 0) throw new HttpError(400, 'No fields to update')

    await query(`UPDATE hostels SET ${updates.join(', ')} WHERE id = :id`, params)
    res.json({ ok: true })
  })
)

// Delete hostel
router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id)
    await query('DELETE FROM hostels WHERE id = :id', { id })
    res.json({ ok: true })
  })
)

export default router
