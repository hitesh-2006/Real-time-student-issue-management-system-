import crypto from 'crypto'
import express from 'express'
import multer from 'multer'
import path from 'path'
import { config } from '../config.js'
import { query, withConnection } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { HttpError } from '../utils/httpError.js'

const router = express.Router()

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, config.uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '')
    cb(null, `${crypto.randomUUID()}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024, files: 6 },
})

function mapIssueRow(row) {
  return {
    id: Number(row.id),
    title: row.title,
    description: row.description,
    category: row.category,
    hostel: row.hostel,
    block: row.block,
    room: row.room,
    priority: row.priority,
    status: row.status,
    isAnonymous: Boolean(row.is_anonymous),
    reporterUserId: row.reporter_user_id ? Number(row.reporter_user_id) : null,
    assigneeUserId: row.assignee_user_id ? Number(row.assignee_user_id) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

router.get(
  '/stats',
  requireAuth,
  asyncHandler(async (req, res) => {
    const isAdmin = req.user.role === 'admin'
    const where = isAdmin ? '' : 'WHERE reporter_user_id = :uid'

    const rows = await query(
      `SELECT status, COUNT(*) as cnt FROM issues ${where} GROUP BY status`,
      isAdmin ? {} : { uid: req.user.id }
    )

    const stats = { open: 0, in_progress: 0, resolved: 0 }
    for (const r of rows) stats[r.status] = Number(r.cnt)

    res.json({ stats })
  })
)

router.get(
  '/recent',
  requireAuth,
  asyncHandler(async (req, res) => {
    const isAdmin = req.user.role === 'admin'
    const where = isAdmin ? '' : 'WHERE reporter_user_id = :uid'

    const rows = await query(
      `SELECT * FROM issues ${where} ORDER BY created_at DESC LIMIT 10`,
      isAdmin ? {} : { uid: req.user.id }
    )

    res.json({ issues: rows.map(mapIssueRow) })
  })
)

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const isAdmin = req.user.role === 'admin'
    const where = isAdmin ? '' : 'WHERE reporter_user_id = :uid'

    const rows = await query(
      `SELECT * FROM issues ${where} ORDER BY created_at DESC LIMIT 200`,
      isAdmin ? {} : { uid: req.user.id }
    )

    res.json({ issues: rows.map(mapIssueRow) })
  })
)

// Get urgent issues only - MUST be before /:id route
router.get(
  '/urgent',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await query(
      `SELECT * FROM issues WHERE priority = 'urgent' AND status != 'resolved' ORDER BY created_at DESC`,
      {}
    )
    res.json({ issues: rows.map(mapIssueRow) })
  })
)

router.post(
  '/',
  requireAuth,
  upload.array('photos', 6),
  asyncHandler(async (req, res) => {
    const {
      title,
      description,
      category,
      hostel,
      block,
      room,
      priority = 'medium',
      isAnonymous = false,
    } = req.body ?? {}

    if (!title || !description || !category || !hostel || !block || !room) {
      throw new HttpError(400, 'Missing required fields')
    }

    const files = req.files ?? []

    const issueId = await withConnection(async (conn) => {
      await conn.beginTransaction()
      try {
        const [result] = await conn.execute(
          `INSERT INTO issues
            (title, description, category, hostel, block, room, priority, status, is_anonymous, reporter_user_id)
            VALUES (:title, :description, :category, :hostel, :block, :room, :priority, 'open', :is_anonymous, :reporter_user_id)`,
          {
            title,
            description,
            category,
            hostel,
            block,
            room,
            priority,
            is_anonymous: isAnonymous ? 1 : 0,
            reporter_user_id: req.user.id,
          }
        )

        const newId = result.insertId

        for (const f of files) {
          await conn.execute(
            `INSERT INTO issue_photos (issue_id, file_path, original_name, mime_type, size)
             VALUES (:issue_id, :file_path, :original_name, :mime_type, :size)`,
            {
              issue_id: newId,
              file_path: f.filename,
              original_name: f.originalname,
              mime_type: f.mimetype,
              size: f.size,
            }
          )
        }

        await conn.commit()
        return newId
      } catch (e) {
        await conn.rollback()
        throw e
      }
    })

    res.status(201).json({ id: issueId })
  })
)

router.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id)
    if (!Number.isFinite(id)) throw new HttpError(400, 'Invalid issue id')

    const issueRows = await query('SELECT * FROM issues WHERE id = :id LIMIT 1', { id })
    const issue = issueRows[0]
    if (!issue) throw new HttpError(404, 'Issue not found')

    const isAdmin = req.user.role === 'admin'
    if (!isAdmin && issue.reporter_user_id !== req.user.id) {
      throw new HttpError(403, 'Forbidden')
    }

    const photos = await query(
      'SELECT id, file_path, original_name, mime_type, size, created_at FROM issue_photos WHERE issue_id = :id',
      { id }
    )

    const comments = await query(
      `SELECT c.id, c.body, c.created_at, c.user_id, u.username, u.role
       FROM issue_comments c
       LEFT JOIN users u ON u.id = c.user_id
       WHERE c.issue_id = :id
       ORDER BY c.created_at ASC`,
      { id }
    )

    res.json({
      issue: mapIssueRow(issue),
      photos: photos.map((p) => ({
        id: Number(p.id),
        url: `/uploads/${p.file_path}`,
        originalName: p.original_name,
        mimeType: p.mime_type,
        size: p.size,
        createdAt: p.created_at,
      })),
      comments: comments.map((c) => ({
        id: Number(c.id),
        body: c.body,
        createdAt: c.created_at,
        user: c.user_id
          ? { id: Number(c.user_id), username: c.username, role: c.role }
          : null,
      })),
    })
  })
)

router.post(
  '/:id/comments',
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id)
    if (!Number.isFinite(id)) throw new HttpError(400, 'Invalid issue id')

    const { body } = req.body ?? {}
    if (!body) throw new HttpError(400, 'body is required')

    const issueRows = await query('SELECT reporter_user_id FROM issues WHERE id = :id LIMIT 1', { id })
    const issue = issueRows[0]
    if (!issue) throw new HttpError(404, 'Issue not found')

    const isAdmin = req.user.role === 'admin'
    if (!isAdmin && issue.reporter_user_id !== req.user.id) {
      throw new HttpError(403, 'Forbidden')
    }

    const result = await query(
      'INSERT INTO issue_comments (issue_id, user_id, body) VALUES (:issue_id, :user_id, :body)',
      { issue_id: id, user_id: req.user.id, body }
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
    if (!Number.isFinite(id)) throw new HttpError(400, 'Invalid issue id')

    const {
      status,
      priority,
      assigneeUserId,
      category,
    } = req.body ?? {}

    const fields = []
    const params = { id }

    if (status) {
      fields.push('status = :status')
      params.status = status
    }
    if (priority) {
      fields.push('priority = :priority')
      params.priority = priority
    }
    if (typeof assigneeUserId !== 'undefined') {
      fields.push('assignee_user_id = :assignee_user_id')
      params.assignee_user_id = assigneeUserId ? Number(assigneeUserId) : null
    }
    if (category) {
      fields.push('category = :category')
      params.category = category
    }

    if (fields.length === 0) throw new HttpError(400, 'No fields to update')

    await query(`UPDATE issues SET ${fields.join(', ')} WHERE id = :id`, params)
    res.json({ ok: true })
  })
)

// Bulk assign issues to a staff member
router.post(
  '/bulk-assign',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { issueIds, assigneeUserId } = req.body ?? {}

    if (!Array.isArray(issueIds) || issueIds.length === 0) {
      throw new HttpError(400, 'issueIds array is required')
    }

    if (assigneeUserId !== null && !Number.isFinite(Number(assigneeUserId))) {
      throw new HttpError(400, 'Invalid assigneeUserId')
    }

    // Verify staff exists if assigning
    if (assigneeUserId) {
      const staff = await query('SELECT id FROM users WHERE id = :id AND role = :role', {
        id: assigneeUserId,
        role: 'staff',
      })
      if (staff.length === 0) {
        throw new HttpError(404, 'Staff member not found')
      }
    }

    // Update all issues
    const placeholders = issueIds.map((_, i) => `:id${i}`).join(', ')
    const params = { assignee_user_id: assigneeUserId ? Number(assigneeUserId) : null }
    issueIds.forEach((id, i) => {
      params[`id${i}`] = id
    })

    await query(
      `UPDATE issues SET assignee_user_id = :assignee_user_id, status = 'in_progress' WHERE id IN (${placeholders})`,
      params
    )

    res.json({ ok: true, updated: issueIds.length })
  })
)

// Complete all issues assigned to a staff member
router.post(
  '/complete-staff-issues',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { staffId } = req.body ?? {}

    if (!Number.isFinite(Number(staffId))) {
      throw new HttpError(400, 'Valid staffId is required')
    }

    // Verify staff exists
    const staff = await query('SELECT id, full_name, username FROM users WHERE id = :id AND role = :role', {
      id: staffId,
      role: 'staff',
    })
    if (staff.length === 0) {
      throw new HttpError(404, 'Staff member not found')
    }

    // Mark all open/in_progress issues assigned to this staff as resolved
    const result = await query(
      `UPDATE issues SET status = 'resolved' 
       WHERE assignee_user_id = :staff_id AND status IN ('open', 'in_progress')`,
      { staff_id: staffId }
    )

    res.json({ ok: true, resolved: result.affectedRows })
  })
)

export default router
