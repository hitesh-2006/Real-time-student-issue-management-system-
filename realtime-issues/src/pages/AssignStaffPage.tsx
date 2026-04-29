import { useEffect, useState } from 'react'
import { FiCheck, FiPhone, FiSend } from 'react-icons/fi'
import { listIssues, listUsers, bulkAssignIssues } from '../api/client'
import type { Issue, User } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import DashboardShell from '../components/DashboardShell'
import StatusPill from '../components/StatusPill'

export default function AssignStaffPage() {
  const { token } = useAuth()
  const [issues, setIssues] = useState<Issue[]>([])
  const [staff, setStaff] = useState<User[]>([])
  const [selectedIssues, setSelectedIssues] = useState<number[]>([])
  const [selectedStaff, setSelectedStaff] = useState<number | null>(null)
  const [specialtyFilter, setSpecialtyFilter] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [assigning, setAssigning] = useState(false)

  useEffect(() => {
    if (!token) return
    setLoading(true)
    Promise.all([
      listIssues(token!),
      listUsers(token!, 'staff'),
    ])
      .then(([issuesRes, staffRes]) => {
        // Only show unassigned or open issues
        setIssues(issuesRes.issues.filter(i => i.status === 'open' || !i.assigneeUserId))
        setStaff(staffRes.users)
      })
      .catch((e) => setError(e?.message ?? 'Failed to load data'))
      .finally(() => setLoading(false))
  }, [token])

  const filteredStaff = specialtyFilter
    ? staff.filter(s => s.specialty === specialtyFilter)
    : staff

  const specialties = [...new Set(staff.map(s => s.specialty).filter(Boolean))]

  function toggleIssue(id: number) {
    setSelectedIssues(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  function selectAll() {
    setSelectedIssues(issues.map(i => i.id))
  }

  function selectNone() {
    setSelectedIssues([])
  }

  async function handleAssign() {
    if (!token || selectedIssues.length === 0 || selectedStaff === null) return
    setAssigning(true)
    setError(null)
    setSuccess(null)
    try {
      const res = await bulkAssignIssues(token!, selectedIssues, selectedStaff)
      setSuccess(`Successfully assigned ${res.updated} issues!`)
      setSelectedIssues([])
      // Refresh issues
      const issuesRes = await listIssues(token!)
      setIssues(issuesRes.issues.filter(i => i.status === 'open' || !i.assigneeUserId))
    } catch (e: any) {
      setError(e?.message ?? 'Failed to assign issues')
    } finally {
      setAssigning(false)
    }
  }

  const selectedStaffUser = staff.find(s => s.id === selectedStaff)

  return (
    <DashboardShell variant="admin" activeKey="assign">
      <div className="admin-header">
        <div>
          <div className="page-title">Assign Staff</div>
          <div className="muted">Bulk assign staff members to issues by specialty</div>
        </div>
      </div>

      {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}
      {success && <div className="success" style={{ marginBottom: 12 }}><FiCheck /> {success}</div>}

      {loading ? (
        <div className="card"><div className="muted">Loading...</div></div>
      ) : (
        <div className="assign-grid">
          {/* Staff Selection */}
          <div className="card">
            <div className="card-title">Select Staff</div>
            <div className="field" style={{ marginTop: 12 }}>
              <span className="field__label">Filter by Specialty</span>
              <select className="input" value={specialtyFilter} onChange={(e) => setSpecialtyFilter(e.target.value)}>
                <option value="">All Specialties</option>
                {specialties.map(s => (
                  <option key={s} value={s!}>{s}</option>
                ))}
              </select>
            </div>

            <div className="staff-list" style={{ marginTop: 12 }}>
              {filteredStaff.length === 0 ? (
                <div className="muted">No staff found</div>
              ) : (
                filteredStaff.map(s => (
                  <div
                    key={s.id}
                    className={`staff-card ${selectedStaff === s.id ? 'staff-card--selected' : ''}`}
                    onClick={() => setSelectedStaff(s.id)}
                  >
                    <div className="staff-card__name">{s.fullName || s.username}</div>
                    <div className="muted">{s.specialty || 'General'}</div>
                    {s.phone && (
                      <div className="staff-card__phone">
                        <FiPhone size={12} /> {s.phone}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Issues Selection */}
          <div className="card">
            <div className="card-header card-header--spread">
              <div className="card-title">Select Issues ({selectedIssues.length} selected)</div>
              <div>
                <button className="btn btn-ghost btn-sm" onClick={selectAll}>Select All</button>
                <button className="btn btn-ghost btn-sm" onClick={selectNone}>Clear</button>
              </div>
            </div>

            <div className="issue-list" style={{ maxHeight: 400, overflow: 'auto' }}>
              {issues.length === 0 ? (
                <div className="muted">No unassigned issues</div>
              ) : (
                issues.map(issue => (
                  <div
                    key={issue.id}
                    className={`issue-row issue-row--click ${selectedIssues.includes(issue.id) ? 'issue-row--selected' : ''}`}
                    onClick={() => toggleIssue(issue.id)}
                  >
                    <input
                      type="checkbox"
                      checked={selectedIssues.includes(issue.id)}
                      onChange={() => toggleIssue(issue.id)}
                      style={{ marginRight: 12 }}
                    />
                    <div className="issue-row__main">
                      <div className="issue-row__title">{issue.title}</div>
                      <div className="muted">{issue.category} • {issue.hostel}</div>
                    </div>
                    <StatusPill status={issue.priority === 'urgent' ? 'Urgent' : 'Open'} />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Action Panel */}
          <div className="card assign-action">
            <div className="card-title">Assignment Summary</div>
            <div style={{ marginTop: 12 }}>
              <div className="kv">
                <div className="kv__row">
                  <div className="kv__k">Issues:</div>
                  <div className="kv__v">{selectedIssues.length}</div>
                </div>
                <div className="kv__row">
                  <div className="kv__k">Staff:</div>
                  <div className="kv__v">{selectedStaffUser?.fullName || selectedStaffUser?.username || 'None selected'}</div>
                </div>
                {selectedStaffUser?.phone && (
                  <div className="kv__row">
                    <div className="kv__k">Phone:</div>
                    <div className="kv__v">{selectedStaffUser.phone}</div>
                  </div>
                )}
              </div>
            </div>

            <button
              className="btn btn-teal btn-block"
              style={{ marginTop: 16 }}
              onClick={handleAssign}
              disabled={assigning || selectedIssues.length === 0 || selectedStaff === null}
            >
              <FiSend /> {assigning ? 'Assigning...' : 'Assign & Notify'}
            </button>

            <div className="muted" style={{ marginTop: 8, fontSize: '0.85rem', textAlign: 'center' }}>
              Staff will be notified via their phone number
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
