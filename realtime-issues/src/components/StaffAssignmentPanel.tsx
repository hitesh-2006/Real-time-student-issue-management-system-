import { useEffect, useState } from 'react'
import { FiCheck, FiPhone, FiAlertCircle } from 'react-icons/fi'
import { getStaffWithStatus, assignIssueToStaff, completeStaffIssues } from '../api/client'
import type { Issue, StaffWithStatus } from '../api/types'
import { STAFF_SPECIALTIES } from '../api/types'
import { useAuth } from '../auth/AuthContext'

type Props = {
  issue: Issue
  onAssigned: () => void
}

export default function StaffAssignmentPanel({ issue, onAssigned }: Props) {
  const { token } = useAuth()
  const [staff, setStaff] = useState<StaffWithStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<string>(STAFF_SPECIALTIES[0])
  const [assigning, setAssigning] = useState<number | null>(null)
  const [completing, setCompleting] = useState<number | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  async function loadStaff() {
    if (!token) return
    setLoading(true)
    try {
      const res = await getStaffWithStatus(token!)
      setStaff(res.staff)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load staff')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStaff()
  }, [token])

  // Clear success message after 3 seconds
  useEffect(() => {
    if (successMsg) {
      const t = setTimeout(() => setSuccessMsg(null), 3000)
      return () => clearTimeout(t)
    }
  }, [successMsg])

  const filteredStaff = staff.filter(s => s.specialty === activeTab)

  async function handleAssign(staffMember: StaffWithStatus) {
    if (!token || assigning) return
    setAssigning(staffMember.id)
    setError(null)
    try {
      await assignIssueToStaff(token!, issue.id, staffMember.id)
      // Show SMS notification alert
      alert(`SMS sent to ${staffMember.specialty} Staff!\n\nMessage: "New issue assigned: ${issue.title} – Block ${issue.block}, Room ${issue.room}"`)
      setSuccessMsg(`✔ Staff Assigned\n✔ SMS Notification Sent`)
      await loadStaff()
      onAssigned()
    } catch (e: any) {
      setError(e?.message ?? 'Failed to assign staff')
    } finally {
      setAssigning(null)
    }
  }

  async function handleComplete(staffMember: StaffWithStatus) {
    if (!token || completing) return
    if (!confirm(`Mark all ${staffMember.activeIssueCount} issues assigned to ${staffMember.fullName || staffMember.username} as completed?`)) {
      return
    }
    setCompleting(staffMember.id)
    setError(null)
    try {
      const res = await completeStaffIssues(token!, staffMember.id)
      setSuccessMsg(`✔ ${res.resolved} issues marked as completed`)
      await loadStaff()
      onAssigned()
    } catch (e: any) {
      setError(e?.message ?? 'Failed to complete issues')
    } finally {
      setCompleting(null)
    }
  }

  // Find currently assigned staff
  const assignedStaff = issue.assigneeUserId 
    ? staff.find(s => s.id === issue.assigneeUserId)
    : null

  return (
    <div className="staff-assignment-panel">
      {/* Issue Summary Card */}
      <div className="issue-summary-card">
        <div className="issue-summary-header">
          <div className="issue-summary-title">{issue.title}</div>
          {issue.priority === 'urgent' && (
            <span className="pill pill--urgent">Urgent</span>
          )}
        </div>
        <div className="issue-summary-details">
          <div>Category: <strong>{issue.category}</strong></div>
          <div>Location: <strong>Block {issue.block} · Room {issue.room}</strong></div>
          <div>Status: <strong className={`status-${issue.status}`}>
            {issue.status === 'in_progress' ? 'In Progress' : issue.status.charAt(0).toUpperCase() + issue.status.slice(1)}
          </strong></div>
          {assignedStaff && (
            <div>Assigned Staff: <strong>{assignedStaff.fullName || assignedStaff.username}</strong></div>
          )}
        </div>
      </div>

      {/* Specialty Tabs */}
      <div className="specialty-tabs">
        {STAFF_SPECIALTIES.map(specialty => (
          <button
            key={specialty}
            className={`specialty-tab ${activeTab === specialty ? 'specialty-tab--active' : ''}`}
            onClick={() => setActiveTab(specialty)}
          >
            {specialty}
          </button>
        ))}
      </div>

      {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}
      {successMsg && (
        <div className="success" style={{ marginBottom: 12, whiteSpace: 'pre-line' }}>
          {successMsg}
        </div>
      )}

      {/* Staff List */}
      <div className="staff-panel-card">
        <div className="staff-panel-title">{activeTab} Staff</div>
        
        {loading ? (
          <div className="muted">Loading staff...</div>
        ) : filteredStaff.length === 0 ? (
          <div className="muted">No {activeTab} staff found.</div>
        ) : (
          <div className="staff-assignment-list">
            {filteredStaff.map(staffMember => (
              <div key={staffMember.id} className="staff-assignment-row">
                <div className="staff-assignment-info">
                  <div className="staff-assignment-name">
                    {staffMember.fullName || staffMember.username}
                  </div>
                  <div className="staff-assignment-meta">
                    {staffMember.specialty} · {staffMember.staffBlock || 'No Block'}
                  </div>
                  {staffMember.isBusy && staffMember.currentIssues.length > 0 && (
                    <div className="staff-current-issue">
                      <FiAlertCircle size={12} />
                      <span>
                        {staffMember.currentIssues[0].title} – Block {staffMember.currentIssues[0].block}, Room {staffMember.currentIssues[0].room}
                      </span>
                    </div>
                  )}
                </div>
                
                <div className="staff-assignment-actions">
                  {staffMember.phone && (
                    <div className="staff-phone">
                      <FiPhone size={12} /> {staffMember.phone}
                    </div>
                  )}
                  
                  <span className={`staff-status ${staffMember.isBusy ? 'staff-status--busy' : 'staff-status--free'}`}>
                    {staffMember.isBusy ? 'Busy' : 'Free'}
                  </span>
                  
                  {!staffMember.isBusy ? (
                    <button
                      className="btn btn-teal btn-sm"
                      onClick={() => handleAssign(staffMember)}
                      disabled={assigning === staffMember.id}
                    >
                      {assigning === staffMember.id ? 'Assigning...' : 'Assign'}
                    </button>
                  ) : (
                    <button
                      className="btn btn-success btn-sm"
                      onClick={() => handleComplete(staffMember)}
                      disabled={completing === staffMember.id}
                    >
                      <FiCheck />
                      {completing === staffMember.id ? 'Completing...' : 'Completed'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Note */}
      <div className="staff-assignment-note">
        Assigning staff will automatically mark the issue as <strong>In Progress</strong>.
      </div>
    </div>
  )
}
