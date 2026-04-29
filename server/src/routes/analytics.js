import express from 'express'
import { query } from '../db.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = express.Router()

// Get overview stats
router.get(
  '/overview',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const [statusStats] = await Promise.all([
      query(`SELECT status, COUNT(*) as count FROM issues GROUP BY status`, {}),
    ])

    const totalUsers = await query(`SELECT COUNT(*) as count FROM users`, {})
    const totalStaff = await query(`SELECT COUNT(*) as count FROM users WHERE role = 'staff'`, {})
    const totalStudents = await query(`SELECT COUNT(*) as count FROM users WHERE role = 'student'`, {})

    const stats = { open: 0, in_progress: 0, resolved: 0 }
    for (const r of statusStats) stats[r.status] = Number(r.count)

    res.json({
      issues: stats,
      totalIssues: stats.open + stats.in_progress + stats.resolved,
      totalUsers: Number(totalUsers[0].count),
      totalStaff: Number(totalStaff[0].count),
      totalStudents: Number(totalStudents[0].count),
    })
  })
)

// Issues by status (for pie chart)
router.get(
  '/issues-by-status',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await query(
      `SELECT status, COUNT(*) as count FROM issues GROUP BY status`,
      {}
    )
    res.json({ data: rows })
  })
)

// Issues by category (for bar chart)
router.get(
  '/issues-by-category',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await query(
      `SELECT category, COUNT(*) as count FROM issues GROUP BY category ORDER BY count DESC`,
      {}
    )
    res.json({ data: rows })
  })
)

// Issues by hostel
router.get(
  '/issues-by-hostel',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await query(
      `SELECT hostel, COUNT(*) as count FROM issues GROUP BY hostel ORDER BY count DESC`,
      {}
    )
    res.json({ data: rows })
  })
)

// Issues over time (last 30 days)
router.get(
  '/issues-over-time',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await query(
      `SELECT DATE(created_at) as date, COUNT(*) as count 
       FROM issues 
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       GROUP BY DATE(created_at) 
       ORDER BY date ASC`,
      {}
    )
    res.json({ data: rows })
  })
)

// Average resolution time
router.get(
  '/resolution-time',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await query(
      `SELECT AVG(TIMESTAMPDIFF(HOUR, created_at, updated_at)) as avg_hours
       FROM issues WHERE status = 'resolved'`,
      {}
    )
    const avgHours = rows[0]?.avg_hours || 0
    res.json({ avgHours: Math.round(avgHours * 10) / 10 })
  })
)

// Staff performance
router.get(
  '/staff-performance',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await query(
      `SELECT 
        u.id, u.username, u.full_name, u.specialty,
        COUNT(i.id) as total_assigned,
        SUM(CASE WHEN i.status = 'resolved' THEN 1 ELSE 0 END) as resolved,
        SUM(CASE WHEN i.status = 'in_progress' THEN 1 ELSE 0 END) as in_progress
       FROM users u
       LEFT JOIN issues i ON i.assignee_user_id = u.id
       WHERE u.role = 'staff'
       GROUP BY u.id
       ORDER BY resolved DESC`,
      {}
    )
    res.json({
      data: rows.map(r => ({
        id: r.id,
        username: r.username,
        fullName: r.full_name,
        specialty: r.specialty,
        totalAssigned: Number(r.total_assigned),
        resolved: Number(r.resolved),
        inProgress: Number(r.in_progress),
      })),
    })
  })
)

export default router
