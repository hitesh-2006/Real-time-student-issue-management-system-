import { useEffect, useState } from 'react'
import { FiPlus, FiEdit2, FiTrash2, FiUser } from 'react-icons/fi'
import { listUsers, createUser, deleteUser, updateUserProfile } from '../api/client'
import type { User } from '../api/types'
import { STAFF_SPECIALTIES } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import DashboardShell from '../components/DashboardShell'

export default function ManageUsersPage() {
  const { token } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [filter, setFilter] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // Create user modal
  const [showCreate, setShowCreate] = useState(false)
  const [newUser, setNewUser] = useState({
    username: '',
    password: '',
    role: 'student',
    fullName: '',
    phone: '',
    specialty: '',
    staffBlock: '',
    // Student fields
    studentId: '',
    dateOfBirth: '',
    department: '',
    yearSemester: '',
    hostelBlock: '',
    collegeEmail: ''
  })
  const [creating, setCreating] = useState(false)

  // Edit user modal
  const [editUser, setEditUser] = useState<User | null>(null)
  const [editData, setEditData] = useState({
    fullName: '',
    phone: '',
    specialty: '',
    staffBlock: '',
    // Student fields
    studentId: '',
    dateOfBirth: '',
    department: '',
    yearSemester: '',
    hostelBlock: '',
    collegeEmail: ''
  })
  const [saving, setSaving] = useState(false)

  async function loadUsers() {
    if (!token) return
    setLoading(true)
    try {
      const res = await listUsers(token!, filter || undefined)
      setUsers(res.users)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [token, filter])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    setCreating(true)
    setError(null)
    try {
      await createUser(token!, newUser)
      setShowCreate(false)
      setNewUser({
        username: '', password: '', role: 'student', fullName: '', phone: '', specialty: '', staffBlock: '',
        studentId: '', dateOfBirth: '', department: '', yearSemester: '', hostelBlock: '', collegeEmail: ''
      })
      loadUsers()
    } catch (e: any) {
      setError(e?.message ?? 'Failed to create user')
    } finally {
      setCreating(false)
    }
  }

  async function handleDelete(userId: number) {
    if (!token || !confirm('Are you sure you want to delete this user?')) return
    try {
      await deleteUser(token!, userId)
      loadUsers()
    } catch (e: any) {
      setError(e?.message ?? 'Failed to delete user')
    }
  }

  async function handleEditSave(e: React.FormEvent) {
    e.preventDefault()
    if (!token || !editUser) return
    setSaving(true)
    try {
      const formData = new FormData()
      if (editData.fullName) formData.append('fullName', editData.fullName)
      if (editData.phone) formData.append('phone', editData.phone)

      if (editUser.role === 'staff') {
        if (editData.specialty) formData.append('specialty', editData.specialty)
        if (editData.staffBlock) formData.append('staffBlock', editData.staffBlock)
      }

      if (editUser.role === 'student') {
        if (editData.studentId) formData.append('studentId', editData.studentId)
        if (editData.dateOfBirth) formData.append('dateOfBirth', editData.dateOfBirth)
        if (editData.department) formData.append('department', editData.department)
        if (editData.yearSemester) formData.append('yearSemester', editData.yearSemester)
        if (editData.hostelBlock) formData.append('hostelBlock', editData.hostelBlock)
        if (editData.collegeEmail) formData.append('collegeEmail', editData.collegeEmail)
      }

      await updateUserProfile(token!, editUser.id, formData)
      setEditUser(null)
      loadUsers()
    } catch (e: any) {
      setError(e?.message ?? 'Failed to update user')
    } finally {
      setSaving(false)
    }
  }

  function openEdit(user: User) {
    setEditUser(user)
    setEditData({
      fullName: user.fullName || '',
      phone: user.phone || '',
      specialty: user.specialty || '',
      staffBlock: user.staffBlock || '',
      studentId: user.studentId || '',
      dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '',
      department: user.department || '',
      yearSemester: user.yearSemester || '',
      hostelBlock: user.hostelBlock || '',
      collegeEmail: user.collegeEmail || '',
    })
  }

  return (
    <DashboardShell variant="admin" activeKey="users">
      <div className="admin-header">
        <div>
          <div className="page-title">Manage Users</div>
          <div className="muted">Create, edit, and manage user accounts</div>
        </div>
        <button className="btn btn-teal" onClick={() => setShowCreate(true)}>
          <FiPlus /> Add User
        </button>
      </div>

      {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="form-grid">
          <label className="field">
            <span className="field__label">Filter by Role</span>
            <select className="input" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All Users</option>
              <option value="student">Students</option>
              <option value="staff">Staff</option>
              <option value="admin">Admins</option>
            </select>
          </label>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="muted">Loading...</div>
        ) : users.length === 0 ? (
          <div className="muted">No users found.</div>
        ) : (
          <div className="user-list">
            {users.map((user) => (
              <div key={user.id} className="user-row">
                <div className="user-row__avatar">
                  {user.profilePhoto ? (
                    <img src={user.profilePhoto} alt="" />
                  ) : (
                    <FiUser />
                  )}
                </div>
                <div className="user-row__info">
                  <div className="user-row__name">{user.fullName || user.username}</div>
                  <div className="muted">@{user.username} • {user.role}</div>
                  {user.phone && <div className="muted">📞 {user.phone}</div>}
                  {user.specialty && <div className="muted">🔧 {user.specialty}{user.staffBlock ? ` · ${user.staffBlock}` : ''}</div>}
                </div>
                <div className="user-row__actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => openEdit(user)}>
                    <FiEdit2 />
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(user.id)}>
                    <FiTrash2 />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create User Modal */}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Create User</div>
            <form onSubmit={handleCreate} className="form">
              <div className="form-grid">
                <label className="field">
                  <span className="field__label">Username</span>
                  <input className="input" value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} required />
                </label>
                <label className="field">
                  <span className="field__label">Password</span>
                  <input type="password" className="input" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} required minLength={6} />
                </label>
                <label className="field">
                  <span className="field__label">Role</span>
                  <select className="input" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
                    <option value="student">Student</option>
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </label>
                <label className="field">
                  <span className="field__label">Full Name</span>
                  <input className="input" value={newUser.fullName} onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })} />
                </label>
              </div>

              {newUser.role === 'staff' && (
                <>
                  <div className="divider" style={{ margin: '8px 0', height: 1, background: '#eee' }} />
                  <div style={{ fontWeight: 600, color: '#64748b' }}>Staff Details</div>
                  <div className="form-grid">
                    <label className="field">
                      <span className="field__label">Phone</span>
                      <input className="input" value={newUser.phone} onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })} />
                    </label>
                    <label className="field">
                      <span className="field__label">Specialty</span>
                      <select className="input" value={newUser.specialty} onChange={(e) => setNewUser({ ...newUser, specialty: e.target.value })}>
                        <option value="">Select...</option>
                        {STAFF_SPECIALTIES.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span className="field__label">Assigned Block</span>
                      <input className="input" value={newUser.staffBlock} onChange={(e) => setNewUser({ ...newUser, staffBlock: e.target.value })} placeholder="e.g., Block A" />
                    </label>
                  </div>
                </>
              )}

              {newUser.role === 'student' && (
                <>
                  <div className="divider" style={{ margin: '8px 0', height: 1, background: '#eee' }} />
                  <div style={{ fontWeight: 600, color: '#64748b' }}>Student Details</div>
                  <div className="form-grid">
                    <label className="field">
                      <span className="field__label">Student ID</span>
                      <input className="input" value={newUser.studentId} onChange={(e) => setNewUser({ ...newUser, studentId: e.target.value })} />
                    </label>
                    <label className="field">
                      <span className="field__label">Date of Birth</span>
                      <input type="date" className="input" value={newUser.dateOfBirth} onChange={(e) => setNewUser({ ...newUser, dateOfBirth: e.target.value })} />
                    </label>
                    <label className="field">
                      <span className="field__label">Department</span>
                      <input className="input" value={newUser.department} onChange={(e) => setNewUser({ ...newUser, department: e.target.value })} />
                    </label>
                    <label className="field">
                      <span className="field__label">Year / Sem</span>
                      <input className="input" value={newUser.yearSemester} onChange={(e) => setNewUser({ ...newUser, yearSemester: e.target.value })} placeholder="e.g. 3rd Year / 6th Sem" />
                    </label>
                    <label className="field">
                      <span className="field__label">Hostel / Block</span>
                      <input className="input" value={newUser.hostelBlock} onChange={(e) => setNewUser({ ...newUser, hostelBlock: e.target.value })} />
                    </label>
                    <label className="field">
                      <span className="field__label">College Email</span>
                      <input className="input" type="email" value={newUser.collegeEmail} onChange={(e) => setNewUser({ ...newUser, collegeEmail: e.target.value })} />
                    </label>
                  </div>
                </>
              )}

              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn-teal" disabled={creating}>{creating ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editUser && (
        <div className="modal-overlay" onClick={() => setEditUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Edit User: {editUser.username}</div>
            <form onSubmit={handleEditSave} className="form">
              <div className="form-grid">
                <label className="field">
                  <span className="field__label">Full Name</span>
                  <input className="input" value={editData.fullName} onChange={(e) => setEditData({ ...editData, fullName: e.target.value })} />
                </label>
                <label className="field">
                  <span className="field__label">Phone</span>
                  <input className="input" value={editData.phone} onChange={(e) => setEditData({ ...editData, phone: e.target.value })} />
                </label>
              </div>

              {editUser.role === 'staff' && (
                <>
                  <div className="divider" style={{ margin: '8px 0', height: 1, background: '#eee' }} />
                  <div style={{ fontWeight: 600, color: '#64748b' }}>Staff Details</div>
                  <div className="form-grid">
                    <label className="field">
                      <span className="field__label">Specialty</span>
                      <select className="input" value={editData.specialty} onChange={(e) => setEditData({ ...editData, specialty: e.target.value })}>
                        <option value="">None</option>
                        {STAFF_SPECIALTIES.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span className="field__label">Assigned Block</span>
                      <input className="input" value={editData.staffBlock} onChange={(e) => setEditData({ ...editData, staffBlock: e.target.value })} placeholder="e.g., Block A" />
                    </label>
                  </div>
                </>
              )}

              {editUser.role === 'student' && (
                <>
                  <div className="divider" style={{ margin: '8px 0', height: 1, background: '#eee' }} />
                  <div style={{ fontWeight: 600, color: '#64748b' }}>Student Details</div>
                  <div className="form-grid">
                    <label className="field">
                      <span className="field__label">Student ID</span>
                      <input className="input" value={editData.studentId} onChange={(e) => setEditData({ ...editData, studentId: e.target.value })} />
                    </label>
                    <label className="field">
                      <span className="field__label">Date of Birth</span>
                      <input type="date" className="input" value={editData.dateOfBirth} onChange={(e) => setEditData({ ...editData, dateOfBirth: e.target.value })} />
                    </label>
                    <label className="field">
                      <span className="field__label">Department</span>
                      <input className="input" value={editData.department} onChange={(e) => setEditData({ ...editData, department: e.target.value })} />
                    </label>
                    <label className="field">
                      <span className="field__label">Year / Sem</span>
                      <input className="input" value={editData.yearSemester} onChange={(e) => setEditData({ ...editData, yearSemester: e.target.value })} placeholder="e.g. 3rd Year / 6th Sem" />
                    </label>
                    <label className="field">
                      <span className="field__label">Hostel / Block</span>
                      <input className="input" value={editData.hostelBlock} onChange={(e) => setEditData({ ...editData, hostelBlock: e.target.value })} />
                    </label>
                    <label className="field">
                      <span className="field__label">College Email</span>
                      <input className="input" type="email" value={editData.collegeEmail} onChange={(e) => setEditData({ ...editData, collegeEmail: e.target.value })} />
                    </label>
                  </div>
                </>
              )}

              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setEditUser(null)}>Cancel</button>
                <button type="submit" className="btn btn-teal" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
