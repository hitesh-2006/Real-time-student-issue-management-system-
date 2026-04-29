import { useRef, useState } from 'react'
import { FiUser, FiCamera } from 'react-icons/fi'
import { useAuth } from '../auth/AuthContext'
import DashboardShell from '../components/DashboardShell'
import { updateMyProfile } from '../api/client'

export default function ProfilePage() {
  const { user, token, updateLocalPhoto } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length || !user || !token) return

    const file = e.target.files[0]
    const formData = new FormData()
    formData.append('profilePhoto', file) // Assuming API expects 'profilePhoto' key

    try {
      setUploading(true)
      await updateMyProfile(token, formData)
      // Reload to show new photo
      window.location.reload()
    } catch (err: any) {
      console.error('Failed to upload photo', err)
      const status = err?.status

      if (status === 403 || status === 404 || status === 500) {
        // Server doesn't allow uploads - save locally instead
        const reader = new FileReader()
        reader.onload = (e) => {
          const base64 = e.target?.result as string
          updateLocalPhoto(base64)
          alert('Photo updated locally (server restrictions apply)')
        }
        reader.onerror = () => {
          alert('Failed to save photo locally')
        }
        reader.readAsDataURL(file)
      } else {
        const msg = err?.message || 'Unknown error'
        alert(`Failed to upload photo. Server says: ${msg} (Status: ${status})`)
      }
    } finally {
      setUploading(false)
    }
  }

  if (!user) {
    return (
      <DashboardShell variant="student" activeKey="profile">
        <div className="card">
          <div className="muted">Loading profile...</div>
        </div>
      </DashboardShell>
    )
  }

  // Format date safely
  const formattedDOB = user.dateOfBirth
    ? new Date(user.dateOfBirth).toLocaleDateString('en-GB') // DD-MM-YYYY format preference
    : ''

  return (
    <DashboardShell variant="student" activeKey="profile">
      <div className="card" style={{ maxWidth: 1000 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 250px) 1fr', gap: 40, alignItems: 'start' }}>

          {/* Left Column: Photo */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <div className="profile-photo" style={{ width: 180, height: 180, borderRadius: '50%', border: '4px solid #eef2ff', position: 'relative' }}>
              {user.profilePhoto ? (
                <img src={user.profilePhoto} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div className="profile-photo__placeholder" style={{ borderRadius: '50%' }}>
                  <FiUser size={80} />
                </div>
              )}
              {uploading && (
                <div style={{
                  position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.7)',
                  display: 'grid', placeItems: 'center', borderRadius: '50%'
                }}>
                  <div className="muted">Uploading...</div>
                </div>
              )}
            </div>

            <input
              type="file"
              ref={fileInputRef}
              style={{ display: 'none' }}
              accept="image/*"
              onChange={handleFileSelect}
            />

            <button
              className="btn btn-ghost"
              style={{ color: 'var(--primary)', fontWeight: 600 }}
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              type="button"
            >
              <FiCamera style={{ marginRight: 8 }} />
              {uploading ? 'Uploading...' : 'Change Photo'}
            </button>
          </div>

          {/* Right Column: Details */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
              <FiUser size={24} style={{ color: '#312e81' }} />
              <h1 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>Student Profile</h1>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px 24px' }}>

              <div className="field">
                <label className="field__label" style={{ color: 'var(--muted)', marginBottom: 8 }}>Full Name</label>
                <div className="input" style={{ background: '#fafafa', color: '#334155' }}>
                  {user.fullName || user.username}
                </div>
              </div>

              <div className="field">
                <label className="field__label" style={{ color: 'var(--muted)', marginBottom: 8 }}>Date of Birth</label>
                <div className="input" style={{ background: '#fafafa', color: '#334155' }}>
                  {formattedDOB || '-'}
                </div>
              </div>

              <div className="field">
                <label className="field__label" style={{ color: 'var(--muted)', marginBottom: 8 }}>Student ID / Roll Number</label>
                <div className="input" style={{ background: '#fafafa', color: '#334155' }}>
                  {user.studentId || '-'}
                </div>
              </div>

              <div className="field">
                <label className="field__label" style={{ color: 'var(--muted)', marginBottom: 8 }}>Department</label>
                <div className="input" style={{ background: '#fafafa', color: '#334155' }}>
                  {user.department || '-'}
                </div>
              </div>

              <div className="field">
                <label className="field__label" style={{ color: 'var(--muted)', marginBottom: 8 }}>Year / Semester</label>
                <div className="input" style={{ background: '#fafafa', color: '#334155' }}>
                  {user.yearSemester || '-'}
                </div>
              </div>

              <div className="field">
                <label className="field__label" style={{ color: 'var(--muted)', marginBottom: 8 }}>Hostel / Block</label>
                <div className="input" style={{ background: '#fafafa', color: '#334155' }}>
                  {user.hostelBlock || '-'}
                </div>
              </div>

              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label className="field__label" style={{ color: 'var(--muted)', marginBottom: 8 }}>College Email ID</label>
                <div className="input" style={{ background: '#fafafa', color: '#334155' }}>
                  {user.collegeEmail || '-'}
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </DashboardShell>
  )
}
