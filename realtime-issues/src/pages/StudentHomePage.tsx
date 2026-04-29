import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiFlag, FiSearch } from 'react-icons/fi'
import { getRecentIssues, getStats } from '../api/client'
import type { Issue } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import DashboardShell from '../components/DashboardShell'
import StatusPill from '../components/StatusPill'

type UiIssue = {
  id: number
  title: string
  meta: string
  status: 'Open' | 'In progress' | 'Resolved'
  action: string
  updatedAt: string
}

function statusLabel(status: string): UiIssue['status'] {
  if (status === 'in_progress') return 'In progress'
  if (status === 'resolved') return 'Resolved'
  return 'Open'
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

function toUiIssue(issue: Issue): UiIssue {
  const metaParts = [`Reported ${timeAgo(issue.createdAt)}`]
  if (issue.assigneeUserId) metaParts.push(`Assigned to staff #${issue.assigneeUserId}`)

  return {
    id: issue.id,
    title: `${issue.title}`,
    meta: metaParts.join(' • '),
    status: statusLabel(issue.status),
    action: issue.status === 'in_progress' ? 'Comment' : 'View',
    updatedAt: issue.updatedAt,
  }
}

export default function StudentHomePage() {
  const { token } = useAuth()
  const navigate = useNavigate()

  const [stats, setStats] = useState({ open: 0, in_progress: 0, resolved: 0 })
  const [recent, setRecent] = useState<UiIssue[]>([])
  const [error, setError] = useState<string | null>(null)
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState<'all' | 'urgent' | 'pending'>('all')
  const [resolvedToday, setResolvedToday] = useState(0)

  useEffect(() => {
    if (!token) return
    let alive = true

    async function load() {
      setError(null)
      try {
        const [s, r] = await Promise.all([getStats(token!), getRecentIssues(token!)])
        if (!alive) return

        setStats(s.stats)
        setRecent(r.issues.map(toUiIssue))

        // Calculate resolved today: count issues resolved on today's date
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const todayCount = r.issues.filter((issue) => {
          if (issue.status !== 'resolved') return false
          const updatedDate = new Date(issue.updatedAt)
          updatedDate.setHours(0, 0, 0, 0)
          return updatedDate.getTime() === today.getTime()
        }).length
        setResolvedToday(todayCount)
      } catch (e: any) {
        if (!alive) return
        setError(e?.message ?? 'Failed to load data')
      }
    }

    load()
    return () => {
      alive = false
    }
  }, [token])

  return (
    <DashboardShell
      variant="student"
      activeKey="home"
      right={
        <div className="stack">
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title">Help & Contacts</div>
                <div className="muted">24/7</div>
              </div>
            </div>

            <div className="kv">
              <div className="kv__row">
                <div className="kv__k">Maintenance:</div>
                <div className="kv__v">+91 98765 43210</div>
              </div>
              <div className="kv__row">
                <div className="kv__k">Warden:</div>
                <div className="kv__v">+91 91234 56789</div>
              </div>
            </div>

            <div className="muted" style={{ marginTop: 10 }}>
              Contact for immediate assistance
            </div>

            <button className="btn btn-primary btn-block" type="button">
              Call Support
            </button>
          </div>

          <div className="card">
            <div className="card-title">Status Overview</div>
            <div className="overview">
              <div className="overview__row">
                <div className="muted">Open</div>
                <div className="overview__val">{stats.open}</div>
              </div>
              <div className="overview__row">
                <div className="muted">In progress</div>
                <div className="overview__val">{stats.in_progress}</div>
              </div>
              <div className="overview__row">
                <div className="muted">Resolved</div>
                <div className="overview__val">{stats.resolved}</div>
              </div>
            </div>
          </div>
        </div>
      }
    >
      <header className="topbar">
        <div className="topbar__title">
          <div>
            <div className="page-title">
              Welcome back,
              <br />
              <span className="page-title__accent">Student</span>
            </div>
            <div className="muted">Here’s what’s happening around your hostel</div>
          </div>
        </div>

        <div className="topbar__search topbar__search--wide">
          <FiSearch className="input-icon" />
          <input
            className="input input--search"
            placeholder="Search your issues..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="topbar__actions">
          <button className="btn btn-primary" type="button" onClick={() => navigate('/student/report')}>
            <FiFlag />
            Report Issue
          </button>
        </div>
      </header>

      {error ? <div className="error" style={{ marginBottom: 12 }}>{error}</div> : null}

      <section className="student-grid">
        <div className="left-rail">
          <div className="card stat-split">
            <div>
              <div className="muted">Open Issues</div>
              <div className="stat-big">{stats.open}</div>
            </div>
            <div className="divider" />
            <div>
              <div className="muted">Resolved Today</div>
              <div className="stat-big">{resolvedToday}</div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Filters</div>
            <div className="chip-grid">
              <button
                type="button"
                className={`chip ${activeFilter === 'all' ? 'chip--active' : ''}`}
                onClick={() => setActiveFilter('all')}
              >
                All
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => navigate('/student/issues')}
              >
                My Reports
              </button>
              <button
                type="button"
                className={`chip ${activeFilter === 'urgent' ? 'chip--active' : ''}`}
                onClick={() => setActiveFilter('urgent')}
              >
                Urgent
              </button>
              <button
                type="button"
                className={`chip ${activeFilter === 'pending' ? 'chip--active' : ''}`}
                onClick={() => setActiveFilter('pending')}
              >
                Pending
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header card-header--spread">
            <div>
              <div className="card-title">Recent issues</div>
              <div className="muted">Synced from server</div>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              type="button"
              onClick={() => setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest')}
            >
              Sort: {sortOrder === 'newest' ? 'Newest' : 'Oldest'} ▾
            </button>
          </div>

          <div className="issue-list">
            {[...recent]
              .filter((issue) => {
                // Apply active filter
                if (activeFilter === 'urgent') {
                  return issue.status === 'Open'
                }
                if (activeFilter === 'pending') {
                  return issue.status === 'Open' || issue.status === 'In progress'
                }
                return true // 'all' filter
              })
              .filter((issue) => {
                if (!searchQuery.trim()) return true
                const query = searchQuery.toLowerCase()
                return (
                  issue.title.toLowerCase().includes(query) ||
                  issue.meta.toLowerCase().includes(query)
                )
              })
              .sort((a, b) => {
                const dateA = new Date(a.updatedAt).getTime()
                const dateB = new Date(b.updatedAt).getTime()
                return sortOrder === 'newest' ? dateB - dateA : dateA - dateB
              })
              .map((issue) => (
                <div key={issue.id} className="issue-row">
                  <div className="issue-row__main">
                    <div className="issue-row__title">{issue.title}</div>
                    <div className="muted">{issue.meta}</div>
                  </div>
                  <div className="issue-row__right">
                    <StatusPill status={issue.status} />
                    <button
                      className="btn btn-outline btn-sm"
                      type="button"
                      onClick={() => navigate(`/issues/${issue.id}`)}
                    >
                      {issue.action}
                    </button>
                  </div>
                </div>
              ))}

            {!recent.length ? <div className="muted">No issues yet.</div> : null}
          </div>

          <button className="btn btn-ghost btn-block" type="button" onClick={() => navigate('/student/issues')}>
            View all issues
          </button>
        </div>

        <div className="card student-grid__full">
          <div className="card-title">Announcements</div>
          <div className="muted" style={{ marginBottom: 12 }}>
            View institution updates and notices.
          </div>
          <button className="btn btn-outline" type="button" onClick={() => navigate('/student/announcements')}>
            View announcements
          </button>
        </div>
      </section>
    </DashboardShell>
  )
}
