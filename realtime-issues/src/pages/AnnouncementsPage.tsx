import { useEffect, useState } from 'react'
import { listAnnouncements } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import DashboardShell from '../components/DashboardShell'

export default function AnnouncementsPage() {
  const { token } = useAuth()
  const [ann, setAnn] = useState<any[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    let alive = true

    async function load() {
      try {
        const res = await listAnnouncements(token!)
        if (!alive) return
        setAnn(res.announcements)
      } catch (e: any) {
        if (!alive) return
        setError(e?.message ?? 'Failed to load announcements')
      }
    }

    load()
    return () => {
      alive = false
    }
  }, [token])

  return (
    <DashboardShell variant="student" activeKey="ann">
      <div className="page-title">Announcements</div>
      {error ? <div className="error" style={{ margin: '12px 0' }}>{error}</div> : null}

      <div className="stack">
        {ann.map((a) => (
          <div key={a.id} className="card">
            <div className="card-title">{a.title}</div>
            <div className="muted" style={{ marginBottom: 10 }}>
              {new Date(a.created_at).toLocaleString()}
            </div>
            <div>{a.body}</div>
          </div>
        ))}
        {!ann.length ? <div className="card muted">No announcements.</div> : null}
      </div>
    </DashboardShell>
  )
}
