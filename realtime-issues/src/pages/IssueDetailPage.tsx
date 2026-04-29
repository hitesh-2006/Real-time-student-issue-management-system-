import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  addComment,
  getIssue,
  updateIssue,
} from '../api/client'
import type { Issue } from '../api/types'
import { hasRole, useAuth } from '../auth/AuthContext'
import DashboardShell from '../components/DashboardShell'
import StaffAssignmentPanel from '../components/StaffAssignmentPanel'
import StatusPill from '../components/StatusPill'

function statusLabel(status: string): 'Open' | 'In progress' | 'Resolved' {
  if (status === 'in_progress') return 'In progress'
  if (status === 'resolved') return 'Resolved'
  return 'Open'
}

export default function IssueDetailPage() {
  const { id } = useParams()
  const issueId = Number(id)

  const { token, user } = useAuth()
  const navigate = useNavigate()

  const [issue, setIssue] = useState<Issue | null>(null)
  const [photos, setPhotos] = useState<any[]>([])
  const [comments, setComments] = useState<any[]>([])
  const [showStaffPanel, setShowStaffPanel] = useState(false)

  const [commentBody, setCommentBody] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const variant = useMemo(() => (user?.role === 'admin' ? 'admin' : 'student'), [user])

  useEffect(() => {
    if (!token || !Number.isFinite(issueId)) return

    let alive = true
    async function load() {
      setError(null)
      try {
        const data = await getIssue(token!, issueId)
        if (!alive) return
        setIssue(data.issue)
        setPhotos(data.photos)
        setComments(data.comments)
      } catch (e: any) {
        if (!alive) return
        setError(e?.message ?? 'Failed to load issue')
      }
    }

    load()
    return () => {
      alive = false
    }
  }, [token, issueId, user])

  async function onAddComment(e: React.FormEvent) {
    e.preventDefault()
    if (!token || !issue) return

    setSaving(true)
    try {
      await addComment(token, issue.id, commentBody)
      setCommentBody('')
      const data = await getIssue(token, issue.id)
      setIssue(data.issue)
      setPhotos(data.photos)
      setComments(data.comments)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to add comment')
    } finally {
      setSaving(false)
    }
  }

  async function onAdminUpdate(patch: any) {
    if (!token || !issue) return

    setSaving(true)
    try {
      await updateIssue(token, issue.id, patch)
      const data = await getIssue(token, issue.id)
      setIssue(data.issue)
      setPhotos(data.photos)
      setComments(data.comments)
    } catch (e: any) {
      setError(e?.message ?? 'Update failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardShell variant={variant as any} activeKey={variant === 'admin' ? 'all' : 'my'}>
      <div className="card">
        <div className="card-header card-header--spread">
          <div>
            <div className="card-title">Issue Details</div>
            <div className="muted">ID: {issueId}</div>
          </div>
          <button className="btn btn-ghost" type="button" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>

        {error ? <div className="error" style={{ marginBottom: 12 }}>{error}</div> : null}

        {issue ? (
          <>
            <div className="issue-head">
              <div>
                <div className="issue-title">{issue.title}</div>
                <div className="muted">
                  {issue.category} • {issue.hostel} / Block {issue.block} / Room {issue.room}
                </div>
              </div>
              <div className="issue-badges">
                <StatusPill status={statusLabel(issue.status)} />
                <span className="pill pill--in-progress">Priority: {issue.priority}</span>
              </div>
            </div>

            <div style={{ marginTop: 12 }}>{issue.description}</div>

            {hasRole(user, 'admin') ? (
              <div className="admin-controls">
                <div className="form-grid">
                  <label className="field">
                    <span className="field__label">Status</span>
                    <select
                      className="input"
                      value={issue.status}
                      onChange={(e) => onAdminUpdate({ status: e.target.value })}
                      disabled={saving}
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </label>

                  <label className="field">
                    <span className="field__label">Priority</span>
                    <select
                      className="input"
                      value={issue.priority}
                      onChange={(e) => onAdminUpdate({ priority: e.target.value })}
                      disabled={saving}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </label>

                  <div className="field">
                    <span className="field__label">Assign Staff</span>
                    <button
                      type="button"
                      className="btn btn-teal btn-block"
                      onClick={() => setShowStaffPanel(true)}
                    >
                      {issue.assigneeUserId ? 'Change Assignment' : 'Assign Staff'}
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Staff Assignment Panel Modal */}
            {showStaffPanel && (
              <div className="modal-overlay" onClick={() => setShowStaffPanel(false)}>
                <div className="modal modal--large" onClick={(e) => e.stopPropagation()}>
                  <div className="modal-header">
                    <div className="modal-title">Assign Staff to Issue</div>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setShowStaffPanel(false)}
                    >
                      Close
                    </button>
                  </div>
                  <StaffAssignmentPanel
                    issue={issue}
                    onAssigned={async () => {
                      const data = await getIssue(token!, issue.id)
                      setIssue(data.issue)
                    }}
                  />
                </div>
              </div>
            )}

            {photos.length ? (
              <div style={{ marginTop: 16 }}>
                <div className="card-title">Photos</div>
                <div className="photo-grid">
                  {photos.map((p) => (
                    <a
                      key={p.id}
                      className="photo"
                      href={`${(import.meta as any).env?.VITE_API_URL ?? 'http://localhost:4000'}${p.url}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <img
                        src={`${(import.meta as any).env?.VITE_API_URL ?? 'http://localhost:4000'}${p.url}`}
                        alt={p.originalName}
                      />
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            <div style={{ marginTop: 16 }}>
              <div className="card-title">Comments</div>
              <div className="comment-list">
                {comments.length ? (
                  comments.map((c) => (
                    <div key={c.id} className="comment">
                      <div className="comment__meta muted">
                        {c.user?.username ?? 'System'} • {new Date(c.createdAt).toLocaleString()}
                      </div>
                      <div>{c.body}</div>
                    </div>
                  ))
                ) : (
                  <div className="muted">No comments yet.</div>
                )}
              </div>

              <form className="comment-form" onSubmit={onAddComment}>
                <input
                  className="input"
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Add a comment…"
                />
                <button className="btn btn-primary" type="submit" disabled={saving || !commentBody}>
                  Send
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="muted">Loading…</div>
        )}
      </div>
    </DashboardShell>
  )
}
