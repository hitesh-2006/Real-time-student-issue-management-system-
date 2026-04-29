import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createIssue } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import DashboardShell from '../components/DashboardShell'

export default function ReportIssuePage() {
  const { token } = useAuth()
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [hostel, setHostel] = useState('Hostel A')
  const [block, setBlock] = useState('A')
  const [room, setRoom] = useState('')
  const [priority, setPriority] = useState('medium')
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [photos, setPhotos] = useState<FileList | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return

    setError(null)
    setSaving(true)
    try {
      const fd = new FormData()
      fd.append('title', title)
      fd.append('description', description)
      fd.append('category', category)
      fd.append('hostel', hostel)
      fd.append('block', block)
      fd.append('room', room)
      fd.append('priority', priority)
      fd.append('isAnonymous', String(isAnonymous))

      if (photos) {
        Array.from(photos).forEach((f) => fd.append('photos', f))
      }

      const res = await createIssue(token, fd)
      navigate(`/issues/${res.id}`)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to create issue')
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardShell variant="student" activeKey="report">
      <div className="page-title">Report Issue</div>
      <div className="muted" style={{ marginBottom: 12 }}>
        Submit an issue with category, location, priority, and optional photos.
      </div>

      <div className="card">
        <form className="form" onSubmit={onSubmit}>
          <div className="form-grid">
            <label className="field">
              <span className="field__label">Title</span>
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>

            <label className="field">
              <span className="field__label">Category</span>
              <select
                className="input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              >
                <option value="">-- Select Category --</option>
                <option value="Mess / Food Quality">Mess / Food Quality</option>
                <option value="Water / Electricity Problem">Water / Electricity Problem</option>
                <option value="Wi-Fi / Internet Issue">Wi-Fi / Internet Issue</option>
                <option value="Hostel Room / Furniture">Hostel Room / Furniture</option>
                <option value="Cleanliness / Hygiene">Cleanliness / Hygiene</option>
                <option value="Security / Safety">Security / Safety</option>
                <option value="Other Non-Academic Issue">Other Non-Academic Issue</option>
              </select>
            </label>

            <label className="field field--full">
              <span className="field__label">Description</span>
              <textarea
                className="input textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
              />
            </label>

            <label className="field">
              <span className="field__label">Hostel</span>
              <input className="input" value={hostel} onChange={(e) => setHostel(e.target.value)} />
            </label>

            <label className="field">
              <span className="field__label">Block</span>
              <input className="input" value={block} onChange={(e) => setBlock(e.target.value)} />
            </label>

            <label className="field">
              <span className="field__label">Room</span>
              <input className="input" value={room} onChange={(e) => setRoom(e.target.value)} />
            </label>

            <label className="field">
              <span className="field__label">Priority</span>
              <select className="input" value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>

            <label className="field">
              <span className="field__label">Photos</span>
              <input
                className="input"
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => setPhotos(e.target.files)}
              />
            </label>

            <label className="check field--full">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
              />
              <span>Report anonymously (identity hidden in UI)</span>
            </label>
          </div>

          {error ? <div className="error">{error}</div> : null}

          <div className="form-actions">
            <button className="btn btn-outline" type="button" onClick={() => navigate('/student')}>
              Cancel
            </button>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Submitting…' : 'Submit Issue'}
            </button>
          </div>
        </form>
      </div>
    </DashboardShell>
  )
}
