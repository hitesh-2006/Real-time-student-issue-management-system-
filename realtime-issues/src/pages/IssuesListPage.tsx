import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listIssues } from '../api/client'
import type { Issue } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import DashboardShell from '../components/DashboardShell'
import StatusPill from '../components/StatusPill'

function statusLabel(status: string): 'Open' | 'In progress' | 'Resolved' {
  if (status === 'in_progress') return 'In progress'
  if (status === 'resolved') return 'Resolved'
  return 'Open'
}

export default function IssuesListPage() {
  const { token, user } = useAuth()
  const navigate = useNavigate()

  const [issues, setIssues] = useState<Issue[]>([])
  const [error, setError] = useState<string | null>(null)

  const variant = useMemo(() => (user?.role === 'admin' ? 'admin' : 'student'), [user])

  useEffect(() => {
    if (!token) return
    let alive = true

    async function load() {
      setError(null)
      try {
        const data = await listIssues(token!)
        if (!alive) return
        setIssues(data.issues)
      } catch (e: any) {
        if (!alive) return
        setError(e?.message ?? 'Failed to load issues')
      }
    }

    load()
    return () => {
      alive = false
    }
  }, [token])

  return (
    <DashboardShell variant={variant as any} activeKey={variant === 'admin' ? 'all' : 'my'}>
      <div className="page-title">{variant === 'admin' ? 'All Issues' : 'My Reports'}</div>
      {error ? <div className="error" style={{ margin: '12px 0' }}>{error}</div> : null}

      <div className="card">
        <div className="issue-list">
          {issues.map((issue) => (
            <div
              key={issue.id}
              className="issue-row issue-row--click"
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/issues/${issue.id}`)}
              onKeyDown={(e) => e.key === 'Enter' && navigate(`/issues/${issue.id}`)}
            >
              <div className="issue-row__main">
                <div className="issue-row__title">{issue.title}</div>
                <div className="muted">
                  {issue.category} • {issue.hostel} / Block {issue.block} / Room {issue.room}
                </div>
              </div>
              <div className="issue-row__right">
                <StatusPill status={statusLabel(issue.status)} />
                <span className="muted">{issue.priority}</span>
              </div>
            </div>
          ))}

          {!issues.length ? <div className="muted">No issues yet.</div> : null}
        </div>
      </div>
    </DashboardShell>
  )
}
