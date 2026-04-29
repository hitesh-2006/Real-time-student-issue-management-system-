import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiAlertTriangle } from 'react-icons/fi'
import { getUrgentIssues } from '../api/client'
import type { Issue } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import DashboardShell from '../components/DashboardShell'
import StatusPill from '../components/StatusPill'

export default function UrgentIssuesPage() {
  const { token } = useAuth()
  const navigate = useNavigate()
  const [issues, setIssues] = useState<Issue[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) return
    setLoading(true)
    getUrgentIssues(token!)
      .then((res) => setIssues(res.issues))
      .catch((e) => setError(e?.message ?? 'Failed to load urgent issues'))
      .finally(() => setLoading(false))
  }, [token])

  return (
    <DashboardShell variant="admin" activeKey="urgent">
      <div className="admin-header">
        <div>
          <div className="page-title">
            <FiAlertTriangle style={{ color: 'var(--danger)', marginRight: 10 }} />
            Urgent Issues
          </div>
          <div className="muted">Issues requiring immediate attention</div>
        </div>
      </div>

      {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}

      <div className="card">
        {loading ? (
          <div className="muted">Loading...</div>
        ) : issues.length === 0 ? (
          <div className="muted">No urgent issues at the moment.</div>
        ) : (
          <div className="issue-list">
            {issues.map((issue) => (
              <div
                key={issue.id}
                className="issue-row issue-row--click"
                onClick={() => navigate(`/issues/${issue.id}`)}
              >
                <div className="issue-row__main">
                  <div className="issue-row__title">{issue.title}</div>
                  <div className="muted">
                    {issue.category} • {issue.hostel} / Block {issue.block} / Room {issue.room}
                  </div>
                </div>
                <div className="issue-row__right">
                  <StatusPill status="Urgent" />
                  <button className="btn btn-teal btn-sm" type="button">
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
