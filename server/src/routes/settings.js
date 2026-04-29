import express from 'express'
import { query } from '../db.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = express.Router()

// Get all settings
router.get(
  '/',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await query('SELECT setting_key, setting_value FROM system_settings', {})
    const settings = {}
    for (const r of rows) {
      settings[r.setting_key] = r.setting_value
    }
    res.json({ settings })
  })
)

// Update settings
router.patch(
  '/',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const updates = req.body ?? {}

    for (const [key, value] of Object.entries(updates)) {
      await query(
        `INSERT INTO system_settings (setting_key, setting_value) 
         VALUES (:key, :value) 
         ON DUPLICATE KEY UPDATE setting_value = :value`,
        { key, value: String(value) }
      )
    }

    res.json({ ok: true })
  })
)

export default router
