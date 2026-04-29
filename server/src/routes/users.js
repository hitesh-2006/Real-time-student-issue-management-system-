import crypto from 'crypto'
import express from 'express'
import multer from 'multer'
import path from 'path'
import { config } from '../config.js'
import { query } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { HttpError } from '../utils/httpError.js'
import { hashPassword, verifyPassword } from '../utils/password.js'

const router = express.Router()

// Multer setup for profile photo uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, config.uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '')
    cb(null, `profile_${crypto.randomUUID()}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
    if (allowed.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new HttpError(400, 'Only image files are allowed'))
    }
  },
})

function mapUserRow(row) {
  return {
    id: Number(row.id),
    username: row.username,
    role: row.role,
    profilePhoto: row.profile_photo ? `/uploads/${row.profile_photo}` : null,
    fullName: row.full_name,
    dateOfBirth: row.date_of_birth,
    studentId: row.student_id,
    department: row.department,
    yearSemester: row.year_semester,
    hostelBlock: row.hostel_block,
    collegeEmail: row.college_email,
    phone: row.phone,
    specialty: row.specialty,
    staffBlock: row.staff_block,
    notifyEmail: Boolean(row.notify_email),
    theme: row.theme,
    createdAt: row.created_at,
  }
}

// Get current user's profile
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const rows = await query(
      `SELECT id, username, role, profile_photo, full_name, date_of_birth, 
              student_id, department, year_semester, hostel_block, college_email,
              notify_email, theme, created_at 
       FROM users WHERE id = :id LIMIT 1`,
      { id: req.user.id }
    )
    res.json({ user: rows[0] ? mapUserRow(rows[0]) : null })
  })
)

// Update current user's password
router.patch(
  '/me/password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body ?? {}

    if (!currentPassword || !newPassword) {
      throw new HttpError(400, 'Current password and new password are required')
    }

    if (newPassword.length < 6) {
      throw new HttpError(400, 'New password must be at least 6 characters')
    }

    // Verify current password
    const rows = await query(
      'SELECT password_hash FROM users WHERE id = :id LIMIT 1',
      { id: req.user.id }
    )

    if (!rows[0]) {
      throw new HttpError(404, 'User not found')
    }

    const valid = await verifyPassword(currentPassword, rows[0].password_hash)
    if (!valid) {
      throw new HttpError(401, 'Current password is incorrect')
    }

    // Update password
    const newHash = await hashPassword(newPassword)
    await query(
      'UPDATE users SET password_hash = :hash WHERE id = :id',
      { hash: newHash, id: req.user.id }
    )

    res.json({ ok: true })
  })
)

// Update current user's settings (notifications, theme)
router.patch(
  '/me/settings',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { notifyEmail, theme } = req.body ?? {}

    const updates = []
    const params = { id: req.user.id }

    if (typeof notifyEmail === 'boolean') {
      updates.push('notify_email = :notify_email')
      params.notify_email = notifyEmail ? 1 : 0
    }

    if (theme && ['light', 'dark'].includes(theme)) {
      updates.push('theme = :theme')
      params.theme = theme
    }

    if (updates.length === 0) {
      throw new HttpError(400, 'No valid settings to update')
    }

    await query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = :id`,
      params
    )

    res.json({ ok: true })
  })
)

// Create user (admin only)
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { username, password, role, fullName, phone, specialty, staffBlock } = req.body ?? {}

    if (!username || !password) {
      throw new HttpError(400, 'Username and password are required')
    }

    if (!['student', 'staff', 'admin'].includes(role)) {
      throw new HttpError(400, 'Invalid role')
    }

    // Check if username exists
    const existing = await query('SELECT id FROM users WHERE username = :username', { username })
    if (existing.length > 0) {
      throw new HttpError(409, 'Username already exists')
    }

    const passwordHash = await hashPassword(password)
    const result = await query(
      `INSERT INTO users (username, password_hash, role, full_name, phone, specialty, staff_block)
       VALUES (:username, :password_hash, :role, :full_name, :phone, :specialty, :staff_block)`,
      {
        username,
        password_hash: passwordHash,
        role,
        full_name: fullName || null,
        phone: phone || null,
        specialty: specialty || null,
        staff_block: staffBlock || null,
      }
    )

    res.status(201).json({ id: result.insertId })
  })
)

// List all users (admin only)
router.get(
  '/',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const role = req.query.role
    const specialty = req.query.specialty
    
    const conditions = []
    const params = {}
    
    if (role) {
      conditions.push('role = :role')
      params.role = role
    }
    if (specialty) {
      conditions.push('specialty = :specialty')
      params.specialty = specialty
    }
    
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    const rows = await query(
      `SELECT id, username, role, profile_photo, full_name, student_id, 
              department, college_email, phone, specialty, staff_block, created_at 
       FROM users ${where} ORDER BY username ASC`,
      params
    )

    res.json({ users: rows.map(mapUserRow) })
  })
)

// Get staff with busy/free status (admin only)
router.get(
  '/staff-with-status',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    // Get all staff with count of their open/in_progress issues
    const rows = await query(
      `SELECT u.id, u.username, u.full_name, u.phone, u.specialty, u.staff_block, u.profile_photo,
              COUNT(CASE WHEN i.status IN ('open', 'in_progress') THEN 1 END) as active_issues,
              GROUP_CONCAT(
                CASE WHEN i.status IN ('open', 'in_progress') 
                THEN CONCAT(i.id, ':', i.title, ':', i.block, ':', i.room) 
                END SEPARATOR '||'
              ) as current_issues
       FROM users u
       LEFT JOIN issues i ON i.assignee_user_id = u.id
       WHERE u.role = 'staff'
       GROUP BY u.id
       ORDER BY u.full_name ASC, u.username ASC`,
      {}
    )

    const staff = rows.map(row => {
      const currentIssues = row.current_issues
        ? row.current_issues.split('||').filter(Boolean).map(issue => {
            const [id, title, block, room] = issue.split(':')
            return { id: Number(id), title, block, room }
          })
        : []

      return {
        id: Number(row.id),
        username: row.username,
        fullName: row.full_name,
        phone: row.phone,
        specialty: row.specialty,
        staffBlock: row.staff_block,
        profilePhoto: row.profile_photo ? `/uploads/${row.profile_photo}` : null,
        isBusy: Number(row.active_issues) > 0,
        activeIssueCount: Number(row.active_issues),
        currentIssues,
      }
    })

    res.json({ staff })
  })
)

// Get specific user (admin only)
router.get(
  '/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const userId = Number(req.params.id)
    if (!Number.isFinite(userId)) {
      throw new HttpError(400, 'Invalid user id')
    }

    const rows = await query(
      `SELECT id, username, role, profile_photo, full_name, date_of_birth, 
              student_id, department, year_semester, hostel_block, college_email,
              notify_email, theme, created_at 
       FROM users WHERE id = :id LIMIT 1`,
      { id: userId }
    )

    if (!rows[0]) {
      throw new HttpError(404, 'User not found')
    }

    res.json({ user: mapUserRow(rows[0]) })
  })
)

// Update user profile (admin only)
router.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  upload.single('profilePhoto'),
  asyncHandler(async (req, res) => {
    const userId = Number(req.params.id)
    if (!Number.isFinite(userId)) {
      throw new HttpError(400, 'Invalid user id')
    }

    const {
      fullName,
      dateOfBirth,
      studentId,
      department,
      yearSemester,
      hostelBlock,
      collegeEmail,
    } = req.body ?? {}

    const updates = []
    const params = { id: userId }

    if (req.file) {
      updates.push('profile_photo = :profile_photo')
      params.profile_photo = req.file.filename
    }

    if (fullName !== undefined) {
      updates.push('full_name = :full_name')
      params.full_name = fullName || null
    }

    if (dateOfBirth !== undefined) {
      updates.push('date_of_birth = :date_of_birth')
      params.date_of_birth = dateOfBirth || null
    }

    if (studentId !== undefined) {
      updates.push('student_id = :student_id')
      params.student_id = studentId || null
    }

    if (department !== undefined) {
      updates.push('department = :department')
      params.department = department || null
    }

    if (yearSemester !== undefined) {
      updates.push('year_semester = :year_semester')
      params.year_semester = yearSemester || null
    }

    if (hostelBlock !== undefined) {
      updates.push('hostel_block = :hostel_block')
      params.hostel_block = hostelBlock || null
    }

    if (collegeEmail !== undefined) {
      updates.push('college_email = :college_email')
      params.college_email = collegeEmail || null
    }

    // Staff-specific fields
    const { phone, specialty, staffBlock } = req.body ?? {}
    
    if (phone !== undefined) {
      updates.push('phone = :phone')
      params.phone = phone || null
    }

    if (specialty !== undefined) {
      updates.push('specialty = :specialty')
      params.specialty = specialty || null
    }

    if (staffBlock !== undefined) {
      updates.push('staff_block = :staff_block')
      params.staff_block = staffBlock || null
    }

    if (updates.length === 0) {
      throw new HttpError(400, 'No fields to update')
    }

    const result = await query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = :id`,
      params
    )

    if (result.affectedRows === 0) {
      throw new HttpError(404, 'User not found')
    }

    res.json({ ok: true })
  })
)

// Delete user (admin only)
router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const userId = Number(req.params.id)
    if (!Number.isFinite(userId)) {
      throw new HttpError(400, 'Invalid user id')
    }

    // Prevent deleting self
    if (userId === req.user.id) {
      throw new HttpError(400, 'Cannot delete your own account')
    }

    const result = await query('DELETE FROM users WHERE id = :id', { id: userId })
    
    if (result.affectedRows === 0) {
      throw new HttpError(404, 'User not found')
    }

    res.json({ ok: true })
  })
)

export default router
