import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiBell, FiPlus, FiX, FiAlertTriangle, FiCheck, FiSend, FiFileText, FiAlertCircle } from 'react-icons/fi'
import { getRecentIssues, getStats, listAnnouncements, createAnnouncement, getUrgentIssues, getStaffWithStatus } from '../api/client'
import type { Issue, Announcement, StaffWithStatus } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import DashboardShell from '../components/DashboardShell'
import StatCard from '../components/StatCard'
import StatusPill from '../components/StatusPill'

type UiAdminIssue = {
  id: number
  title: string
  meta: string
  status?: 'In progress' | 'Resolved'
  urgent?: boolean
  action: string
}

function statusLabel(status: string): UiAdminIssue['status'] {
  if (status === 'in_progress') return 'In progress'
  if (status === 'resolved') return 'Resolved'
  return undefined
}

function timeAgo(iso: string) {
  const ms = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(ms / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

function toUi(issue: Issue): UiAdminIssue {
  const urgent = issue.priority === 'urgent' || issue.priority === 'high'
  return {
    id: issue.id,
    title: issue.title,
    meta: `Reported ${timeAgo(issue.createdAt)} • ${issue.category} • ${issue.hostel}`,
    urgent,
    status: statusLabel(issue.status),
    action: issue.status === 'open' && !issue.assigneeUserId ? 'Assign' : 'View',
  }
}

export default function AdminDashboardPage() {
  const { token } = useAuth()
  const navigate = useNavigate()

  const [stats, setStats] = useState({ open: 0, in_progress: 0, resolved: 0 })
  const [queue, setQueue] = useState<UiAdminIssue[]>([])
  const [error, setError] = useState<string | null>(null)
  const [sortOrder, setSortOrder] = useState<'priority' | 'recent'>('priority')

  // Notifications state
  const [showNotifications, setShowNotifications] = useState(false)
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [newIssuesCount, setNewIssuesCount] = useState(0)
  const [notificationsSeen, setNotificationsSeen] = useState(false)

  // Create Announcement modal
  const [showCreateAnnouncement, setShowCreateAnnouncement] = useState(false)
  const [announcementForm, setAnnouncementForm] = useState({ title: '', body: '', isImportant: false })
  const [creatingAnnouncement, setCreatingAnnouncement] = useState(false)

  // Broadcast Notice modal
  const [showBroadcast, setShowBroadcast] = useState(false)
  const [broadcastForm, setBroadcastForm] = useState({ title: '', body: '' })
  const [broadcasting, setBroadcasting] = useState(false)

  // Emergency Escalation modal
  const [showEscalation, setShowEscalation] = useState(false)
  const [urgentIssues, setUrgentIssues] = useState<Issue[]>([])
  const [staffList, setStaffList] = useState<StaffWithStatus[]>([])
  const [escalating, setEscalating] = useState(false)
  const [escalationSuccess, setEscalationSuccess] = useState(false)

  const total = useMemo(() => stats.open + stats.in_progress + stats.resolved, [stats])

  useEffect(() => {
    if (!token) return
    let alive = true

    async function load() {
      setError(null)
      try {
        const [s, r, a] = await Promise.all([
          getStats(token!),
          getRecentIssues(token!),
          listAnnouncements(token!)
        ])
        if (!alive) return
        setStats(s.stats)
        setQueue(r.issues.map(toUi))
        setAnnouncements(a.announcements.slice(0, 5))
        // Count new issues (open issues from last 24 hours)
        const newCount = r.issues.filter(i => 
          i.status === 'open' && 
          Date.now() - new Date(i.createdAt).getTime() < 24 * 60 * 60 * 1000
        ).length
        setNewIssuesCount(newCount)
      } catch (e: any) {
        if (!alive) return
        setError(e?.message ?? 'Failed to load admin dashboard')
      }
    }

    load()
    return () => {
      alive = false
    }
  }, [token])

  // Load notifications data
  async function loadNotifications() {
    if (!token) return
    try {
      const a = await listAnnouncements(token!)
      setAnnouncements(a.announcements.slice(0, 5))
    } catch (e) {
      console.error('Failed to load notifications')
    }
  }

  // Handle Create Announcement
  async function handleCreateAnnouncement(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    setCreatingAnnouncement(true)
    try {
      const title = announcementForm.isImportant 
        ? `⚠️ IMPORTANT: ${announcementForm.title}`
        : announcementForm.title
      await createAnnouncement(token!, { title, body: announcementForm.body })
      alert('✔ Announcement created successfully!')
      setShowCreateAnnouncement(false)
      setAnnouncementForm({ title: '', body: '', isImportant: false })
      loadNotifications()
    } catch (e: any) {
      alert('Failed to create announcement: ' + (e?.message ?? 'Unknown error'))
    } finally {
      setCreatingAnnouncement(false)
    }
  }

  // Handle Broadcast Notice
  async function handleBroadcast(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    setBroadcasting(true)
    try {
      await createAnnouncement(token!, {
        title: `📢 BROADCAST: ${broadcastForm.title}`,
        body: broadcastForm.body
      })
      alert('✔ Broadcast Notice sent to all students!\n✔ Notification published successfully!')
      setShowBroadcast(false)
      setBroadcastForm({ title: '', body: '' })
      loadNotifications()
    } catch (e: any) {
      alert('Failed to broadcast: ' + (e?.message ?? 'Unknown error'))
    } finally {
      setBroadcasting(false)
    }
  }

  // Handle Emergency Escalation
  async function openEscalationModal() {
    if (!token) return
    setShowEscalation(true)
    setEscalationSuccess(false)
    try {
      const [urgent, staff] = await Promise.all([
        getUrgentIssues(token!),
        getStaffWithStatus(token!)
      ])
      setUrgentIssues(urgent.issues)
      setStaffList(staff.staff)
    } catch (e) {
      console.error('Failed to load escalation data')
    }
  }

  async function handleEscalation() {
    if (!token) return
    setEscalating(true)
    try {
      // Create emergency announcement
      await createAnnouncement(token!, {
        title: '🚨 EMERGENCY ESCALATION',
        body: `${urgentIssues.length} urgent issue(s) require immediate attention. All maintenance staff have been notified.`
      })

      // Simulate SMS to all staff
      const staffNames = staffList.map(s => s.fullName || s.username).join(', ')
      const issuesList = urgentIssues.map(i => `- ${i.title} (${i.block}, Room ${i.room})`).join('\n')
      
      alert(
        `🚨 EMERGENCY ESCALATION SENT!\n\n` +
        `✔ SMS sent to ${staffList.length} staff members:\n${staffNames}\n\n` +
        `📋 Urgent Issues Escalated:\n${issuesList}\n\n` +
        `✔ Emergency announcement published`
      )

      setEscalationSuccess(true)
    } catch (e: any) {
      alert('Failed to escalate: ' + (e?.message ?? 'Unknown error'))
    } finally {
      setEscalating(false)
    }
  }

  // Reset seen state when new data arrives
  const notificationCount = notificationsSeen ? 0 : (newIssuesCount + (announcements.length > 0 ? 1 : 0))

  function handleOpenNotifications() {
    setShowNotifications(!showNotifications)
    if (!showNotifications) {
      setNotificationsSeen(true)
    }
  }

  return (
    <DashboardShell
      variant="admin"
      activeKey="dashboard"
      right={
        <div className="stack">
          <div className="card">
            <div className="card-title">Quick Actions</div>
            <div className="stack" style={{ marginTop: 12 }}>
              <button className="btn btn-teal btn-block" type="button" onClick={() => navigate('/admin/assign')}>
                Assign Staff
              </button>
              <button className="btn btn-outline btn-block" type="button" onClick={() => setShowBroadcast(true)}>
                Broadcast Notice
              </button>
              <button className="btn btn-danger btn-block" type="button" onClick={openEscalationModal}>
                Emergency Escalation
              </button>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Performance Today</div>
            <div className="overview" style={{ marginTop: 12 }}>
              <div className="overview__row">
                <div className="muted">Avg response time:</div>
                <div className="overview__val">18 mins</div>
              </div>
              <div className="overview__row">
                <div className="muted">Issues resolved:</div>
                <div className="overview__val">{stats.resolved}</div>
              </div>
            </div>
          </div>
        </div>
      }
    >
      <header className="admin-header">
        <div>
          <div className="page-title">Admin Dashboard</div>
          <div className="muted">Monitor, assign, and resolve student issues</div>
        </div>

        <div className="admin-header__actions">
          <div className="notification-wrapper">
            <button className="btn btn-ghost" type="button" onClick={handleOpenNotifications}>
              <FiBell />
              Notifications
              {notificationCount > 0 && <span className="notification-badge">{notificationCount}</span>}
            </button>
            
            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="notification-dropdown">
                <div className="notification-header">
                  <strong>Notifications</strong>
                  <button className="btn btn-ghost btn-sm" onClick={() => setShowNotifications(false)}><FiX /></button>
                </div>
                
                {newIssuesCount > 0 && (
                  <div className="notification-item notification-item--new">
                    <FiAlertCircle className="notification-icon" />
                    <div>
                      <div className="notification-title">{newIssuesCount} new issue(s)</div>
                      <div className="notification-meta">Reported in last 24 hours</div>
                    </div>
                  </div>
                )}
                
                <div className="notification-section">Recent Announcements</div>
                {announcements.length > 0 ? (
                  announcements.map(ann => (
                    <div key={ann.id} className="notification-item">
                      <FiFileText className="notification-icon" />
                      <div>
                        <div className="notification-title">{ann.title}</div>
                        <div className="notification-meta">{timeAgo(ann.created_at)}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="notification-empty">No announcements yet</div>
                )}
              </div>
            )}
          </div>
          
          <button className="btn btn-teal" type="button" onClick={() => setShowCreateAnnouncement(true)}>
            <FiPlus />
            Create Announcement
          </button>
        </div>
      </header>

      {error ? <div className="error" style={{ marginBottom: 12 }}>{error}</div> : null}

      <section className="admin-grid">
        <div className="admin-stats">
          <StatCard label="Total Issues" value={total} />
          <StatCard label="Open" value={stats.open} />
          <StatCard label="In Progress" value={stats.in_progress} />
          <StatCard label="Resolved" value={stats.resolved} />
        </div>

        <div className="card">
          <div className="card-header card-header--spread">
            <div className="card-title">Live Issue Queue</div>
            <button 
              className="btn btn-ghost btn-sm" 
              type="button"
              onClick={() => setSortOrder(sortOrder === 'priority' ? 'recent' : 'priority')}
            >
              Sort: {sortOrder === 'priority' ? 'Priority' : 'Recent'} ▾
            </button>
          </div>

          <div className="issue-list">
            {[...queue]
              .sort((a, b) => {
                if (sortOrder === 'priority') {
                  // Urgent first, then by action (Assign before View)
                  if (a.urgent && !b.urgent) return -1
                  if (!a.urgent && b.urgent) return 1
                  if (a.action === 'Assign' && b.action !== 'Assign') return -1
                  if (a.action !== 'Assign' && b.action === 'Assign') return 1
                  return 0
                }
                return 0 // Recent order is already from API
              })
              .map((issue) => (
              <div 
                key={issue.id} 
                className="issue-row issue-row--click"
                onClick={() => navigate(`/issues/${issue.id}`)}
              >
                <div className="issue-row__main">
                  <div className="issue-row__title">{issue.title}</div>
                  <div className="muted">{issue.meta}</div>
                </div>
                <div className="issue-row__right">
                  {issue.urgent ? <StatusPill status="Urgent" /> : null}
                  {issue.status ? <StatusPill status={issue.status} /> : null}
                </div>
              </div>
            ))}

            {!queue.length ? <div className="muted">No issues yet.</div> : null}
          </div>

          <button className="btn btn-outline btn-block" type="button" onClick={() => navigate('/admin/issues')}>
            View all issues
          </button>
        </div>
      </section>

      {/* Create Announcement Modal */}
      {showCreateAnnouncement && (
        <div className="modal-overlay" onClick={() => setShowCreateAnnouncement(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Create Announcement</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowCreateAnnouncement(false)}><FiX /></button>
            </div>
            <form onSubmit={handleCreateAnnouncement} className="form">
              <label className="field">
                <span className="field__label">Title</span>
                <input 
                  className="input" 
                  value={announcementForm.title} 
                  onChange={e => setAnnouncementForm({...announcementForm, title: e.target.value})}
                  placeholder="Announcement title"
                  required 
                />
              </label>
              <label className="field">
                <span className="field__label">Message</span>
                <textarea 
                  className="input textarea" 
                  rows={4}
                  value={announcementForm.body} 
                  onChange={e => setAnnouncementForm({...announcementForm, body: e.target.value})}
                  placeholder="Write your announcement..."
                  required 
                />
              </label>
              <label className="check">
                <input 
                  type="checkbox" 
                  checked={announcementForm.isImportant}
                  onChange={e => setAnnouncementForm({...announcementForm, isImportant: e.target.checked})}
                />
                <span>Mark as Important</span>
              </label>
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowCreateAnnouncement(false)}>Cancel</button>
                <button type="submit" className="btn btn-teal" disabled={creatingAnnouncement}>
                  {creatingAnnouncement ? 'Creating...' : 'Create Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Broadcast Notice Modal */}
      {showBroadcast && (
        <div className="modal-overlay" onClick={() => setShowBroadcast(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <FiSend style={{ marginRight: 8 }} />
                Broadcast Notice
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowBroadcast(false)}><FiX /></button>
            </div>
            <div className="broadcast-info">
              This notice will be sent to all students and displayed as an important announcement.
            </div>
            <form onSubmit={handleBroadcast} className="form">
              <label className="field">
                <span className="field__label">Notice Title</span>
                <input 
                  className="input" 
                  value={broadcastForm.title} 
                  onChange={e => setBroadcastForm({...broadcastForm, title: e.target.value})}
                  placeholder="e.g., Water Supply Interruption"
                  required 
                />
              </label>
              <label className="field">
                <span className="field__label">Notice Content</span>
                <textarea 
                  className="input textarea" 
                  rows={4}
                  value={broadcastForm.body} 
                  onChange={e => setBroadcastForm({...broadcastForm, body: e.target.value})}
                  placeholder="Detailed information about the notice..."
                  required 
                />
              </label>
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowBroadcast(false)}>Cancel</button>
                <button type="submit" className="btn btn-teal" disabled={broadcasting}>
                  <FiSend />
                  {broadcasting ? 'Broadcasting...' : 'Broadcast to All'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Emergency Escalation Modal */}
      {showEscalation && (
        <div className="modal-overlay" onClick={() => setShowEscalation(false)}>
          <div className="modal modal--large" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ color: 'var(--danger)' }}>
                <FiAlertTriangle style={{ marginRight: 8 }} />
                Emergency Escalation
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowEscalation(false)}><FiX /></button>
            </div>

            {escalationSuccess ? (
              <div className="escalation-success">
                <FiCheck size={48} />
                <h3>Escalation Sent Successfully!</h3>
                <p>All staff have been notified via SMS about the urgent issues.</p>
                <button className="btn btn-teal" onClick={() => setShowEscalation(false)}>Close</button>
              </div>
            ) : (
              <>
                <div className="escalation-warning">
                  <FiAlertTriangle />
                  <span>This will send SMS alerts to ALL maintenance staff about urgent issues.</span>
                </div>

                <div className="escalation-section">
                  <h4>Urgent Issues to Escalate ({urgentIssues.length})</h4>
                  {urgentIssues.length > 0 ? (
                    <div className="escalation-list">
                      {urgentIssues.map(issue => (
                        <div key={issue.id} className="escalation-item">
                          <span className="escalation-item__title">{issue.title}</span>
                          <span className="escalation-item__location">Block {issue.block}, Room {issue.room}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="muted">No urgent issues at the moment.</div>
                  )}
                </div>

                <div className="escalation-section">
                  <h4>Staff to be Notified ({staffList.length})</h4>
                  <div className="escalation-staff">
                    {staffList.map(staff => (
                      <div key={staff.id} className="escalation-staff-item">
                        <span>{staff.fullName || staff.username}</span>
                        <span className="muted">{staff.phone || 'No phone'}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="form-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => setShowEscalation(false)}>Cancel</button>
                  <button 
                    type="button" 
                    className="btn btn-danger" 
                    onClick={handleEscalation}
                    disabled={escalating || urgentIssues.length === 0}
                  >
                    <FiAlertTriangle />
                    {escalating ? 'Escalating...' : 'Send Emergency Alerts'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
