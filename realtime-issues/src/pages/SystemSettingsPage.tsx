import { useEffect, useState } from 'react'
import { FiPlus, FiEdit2, FiTrash2, FiCheck, FiSettings, FiList, FiHome, FiBell, FiMail } from 'react-icons/fi'
import {
  listCategories, createCategory, updateCategory, deleteCategory,
  listHostels, createHostel, updateHostel, deleteHostel,
  listAnnouncements, createAnnouncement, updateAnnouncement, deleteAnnouncement,
  getSystemSettings, updateSystemSettings
} from '../api/client'
import type { Category, Hostel, Announcement } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import DashboardShell from '../components/DashboardShell'

type Tab = 'categories' | 'hostels' | 'notifications' | 'announcements'

export default function SystemSettingsPage() {
  const { token } = useAuth()
  const [activeTab, setActiveTab] = useState<Tab>('categories')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Categories state
  const [categories, setCategories] = useState<Category[]>([])
  const [catLoading, setCatLoading] = useState(true)
  const [showCatModal, setShowCatModal] = useState(false)
  const [editCat, setEditCat] = useState<Category | null>(null)
  const [catForm, setCatForm] = useState({ name: '', description: '' })
  const [catSaving, setCatSaving] = useState(false)

  // Hostels state
  const [hostels, setHostels] = useState<Hostel[]>([])
  const [hostelLoading, setHostelLoading] = useState(true)
  const [showHostelModal, setShowHostelModal] = useState(false)
  const [editHostel, setEditHostel] = useState<Hostel | null>(null)
  const [hostelForm, setHostelForm] = useState({ name: '', blocks: '' })
  const [hostelSaving, setHostelSaving] = useState(false)

  // Announcements state
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [annLoading, setAnnLoading] = useState(true)
  const [showAnnModal, setShowAnnModal] = useState(false)
  const [editAnn, setEditAnn] = useState<Announcement | null>(null)
  const [annForm, setAnnForm] = useState({ title: '', body: '' })
  const [annSaving, setAnnSaving] = useState(false)

  // System settings state
  const [settings, setSettings] = useState<Record<string, string>>({})
  const [settingsLoading, setSettingsLoading] = useState(true)
  const [settingsSaving, setSettingsSaving] = useState(false)

  // Load categories
  async function loadCategories() {
    if (!token) return
    setCatLoading(true)
    try {
      const res = await listCategories(token!)
      setCategories(res.categories)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load categories')
    } finally {
      setCatLoading(false)
    }
  }

  // Load hostels
  async function loadHostels() {
    if (!token) return
    setHostelLoading(true)
    try {
      const res = await listHostels(token!)
      setHostels(res.hostels)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load hostels')
    } finally {
      setHostelLoading(false)
    }
  }

  // Load announcements
  async function loadAnnouncements() {
    if (!token) return
    setAnnLoading(true)
    try {
      const res = await listAnnouncements(token!)
      setAnnouncements(res.announcements)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load announcements')
    } finally {
      setAnnLoading(false)
    }
  }

  // Load system settings
  async function loadSettings() {
    if (!token) return
    setSettingsLoading(true)
    try {
      const res = await getSystemSettings(token!)
      setSettings(res.settings)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load settings')
    } finally {
      setSettingsLoading(false)
    }
  }

  useEffect(() => {
    loadCategories()
    loadHostels()
    loadAnnouncements()
    loadSettings()
  }, [token])

  // Category handlers
  async function handleCatSave(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    setCatSaving(true)
    setError(null)
    try {
      if (editCat) {
        await updateCategory(token!, editCat.id, catForm)
      } else {
        await createCategory(token!, catForm)
      }
      setShowCatModal(false)
      setEditCat(null)
      setCatForm({ name: '', description: '' })
      setSuccess(editCat ? 'Category updated!' : 'Category created!')
      loadCategories()
    } catch (e: any) {
      setError(e?.message ?? 'Failed to save category')
    } finally {
      setCatSaving(false)
    }
  }

  async function handleCatDelete(id: number) {
    if (!token || !confirm('Delete this category?')) return
    try {
      await deleteCategory(token!, id)
      setSuccess('Category deleted!')
      loadCategories()
    } catch (e: any) {
      setError(e?.message ?? 'Failed to delete category')
    }
  }

  async function handleCatToggle(cat: Category) {
    if (!token) return
    try {
      await updateCategory(token!, cat.id, { isActive: !cat.isActive })
      loadCategories()
    } catch (e: any) {
      setError(e?.message ?? 'Failed to update category')
    }
  }

  // Hostel handlers
  async function handleHostelSave(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    setHostelSaving(true)
    setError(null)
    try {
      const blocks = hostelForm.blocks.split(',').map(b => b.trim()).filter(Boolean)
      if (editHostel) {
        await updateHostel(token!, editHostel.id, { name: hostelForm.name, blocks })
      } else {
        await createHostel(token!, { name: hostelForm.name, blocks })
      }
      setShowHostelModal(false)
      setEditHostel(null)
      setHostelForm({ name: '', blocks: '' })
      setSuccess(editHostel ? 'Hostel updated!' : 'Hostel created!')
      loadHostels()
    } catch (e: any) {
      setError(e?.message ?? 'Failed to save hostel')
    } finally {
      setHostelSaving(false)
    }
  }

  async function handleHostelDelete(id: number) {
    if (!token || !confirm('Delete this hostel?')) return
    try {
      await deleteHostel(token!, id)
      setSuccess('Hostel deleted!')
      loadHostels()
    } catch (e: any) {
      setError(e?.message ?? 'Failed to delete hostel')
    }
  }

  async function handleHostelToggle(hostel: Hostel) {
    if (!token) return
    try {
      await updateHostel(token!, hostel.id, { isActive: !hostel.isActive })
      loadHostels()
    } catch (e: any) {
      setError(e?.message ?? 'Failed to update hostel')
    }
  }

  // Announcement handlers
  async function handleAnnSave(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    setAnnSaving(true)
    setError(null)
    try {
      if (editAnn) {
        await updateAnnouncement(token!, editAnn.id, annForm)
      } else {
        await createAnnouncement(token!, annForm)
      }
      setShowAnnModal(false)
      setEditAnn(null)
      setAnnForm({ title: '', body: '' })
      setSuccess(editAnn ? 'Announcement updated!' : 'Announcement created!')
      loadAnnouncements()
    } catch (e: any) {
      setError(e?.message ?? 'Failed to save announcement')
    } finally {
      setAnnSaving(false)
    }
  }

  async function handleAnnDelete(id: number) {
    if (!token || !confirm('Delete this announcement?')) return
    try {
      await deleteAnnouncement(token!, id)
      setSuccess('Announcement deleted!')
      loadAnnouncements()
    } catch (e: any) {
      setError(e?.message ?? 'Failed to delete announcement')
    }
  }

  // Settings handler
  async function handleSettingsSave() {
    if (!token) return
    setSettingsSaving(true)
    setError(null)
    try {
      await updateSystemSettings(token!, settings)
      setSuccess('Settings saved!')
    } catch (e: any) {
      setError(e?.message ?? 'Failed to save settings')
    } finally {
      setSettingsSaving(false)
    }
  }

  function openCatEdit(cat: Category) {
    setEditCat(cat)
    setCatForm({ name: cat.name, description: cat.description || '' })
    setShowCatModal(true)
  }

  function openHostelEdit(hostel: Hostel) {
    setEditHostel(hostel)
    setHostelForm({ name: hostel.name, blocks: hostel.blocks.join(', ') })
    setShowHostelModal(true)
  }

  function openAnnEdit(ann: Announcement) {
    setEditAnn(ann)
    setAnnForm({ title: ann.title, body: ann.body })
    setShowAnnModal(true)
  }

  // Clear messages after 3 seconds
  useEffect(() => {
    if (success) {
      const t = setTimeout(() => setSuccess(null), 3000)
      return () => clearTimeout(t)
    }
  }, [success])

  return (
    <DashboardShell variant="admin" activeKey="settings">
      <div className="admin-header">
        <div>
          <div className="page-title"><FiSettings style={{ marginRight: 10 }} />System Settings</div>
          <div className="muted">Manage categories, hostels, notifications, and announcements</div>
        </div>
      </div>

      {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}
      {success && <div className="success" style={{ marginBottom: 12 }}><FiCheck /> {success}</div>}

      {/* Tab Navigation */}
      <div className="settings-tabs">
        <button
          className={`settings-tab ${activeTab === 'categories' ? 'settings-tab--active' : ''}`}
          onClick={() => setActiveTab('categories')}
        >
          <FiList /> Categories
        </button>
        <button
          className={`settings-tab ${activeTab === 'hostels' ? 'settings-tab--active' : ''}`}
          onClick={() => setActiveTab('hostels')}
        >
          <FiHome /> Hostels
        </button>
        <button
          className={`settings-tab ${activeTab === 'notifications' ? 'settings-tab--active' : ''}`}
          onClick={() => setActiveTab('notifications')}
        >
          <FiMail /> Email Settings
        </button>
        <button
          className={`settings-tab ${activeTab === 'announcements' ? 'settings-tab--active' : ''}`}
          onClick={() => setActiveTab('announcements')}
        >
          <FiBell /> Announcements
        </button>
      </div>

      {/* Categories Tab */}
      {activeTab === 'categories' && (
        <div className="card">
          <div className="card-header card-header--spread">
            <div className="card-title">Issue Categories</div>
            <button className="btn btn-teal" onClick={() => { setEditCat(null); setCatForm({ name: '', description: '' }); setShowCatModal(true) }}>
              <FiPlus /> Add Category
            </button>
          </div>
          {catLoading ? (
            <div className="muted">Loading...</div>
          ) : categories.length === 0 ? (
            <div className="muted">No categories yet.</div>
          ) : (
            <div className="settings-list">
              {categories.map(cat => (
                <div key={cat.id} className={`settings-item ${!cat.isActive ? 'settings-item--inactive' : ''}`}>
                  <div className="settings-item__info">
                    <div className="settings-item__name">{cat.name}</div>
                    {cat.description && <div className="muted">{cat.description}</div>}
                  </div>
                  <div className="settings-item__actions">
                    <label className="toggle toggle--sm">
                      <input type="checkbox" checked={cat.isActive} onChange={() => handleCatToggle(cat)} />
                      <span className="toggle__slider" />
                    </label>
                    <button className="btn btn-ghost btn-sm" onClick={() => openCatEdit(cat)}><FiEdit2 /></button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleCatDelete(cat.id)}><FiTrash2 /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Hostels Tab */}
      {activeTab === 'hostels' && (
        <div className="card">
          <div className="card-header card-header--spread">
            <div className="card-title">Hostels & Blocks</div>
            <button className="btn btn-teal" onClick={() => { setEditHostel(null); setHostelForm({ name: '', blocks: '' }); setShowHostelModal(true) }}>
              <FiPlus /> Add Hostel
            </button>
          </div>
          {hostelLoading ? (
            <div className="muted">Loading...</div>
          ) : hostels.length === 0 ? (
            <div className="muted">No hostels yet.</div>
          ) : (
            <div className="settings-list">
              {hostels.map(hostel => (
                <div key={hostel.id} className={`settings-item ${!hostel.isActive ? 'settings-item--inactive' : ''}`}>
                  <div className="settings-item__info">
                    <div className="settings-item__name">{hostel.name}</div>
                    <div className="muted">Blocks: {hostel.blocks.length > 0 ? hostel.blocks.join(', ') : 'None'}</div>
                  </div>
                  <div className="settings-item__actions">
                    <label className="toggle toggle--sm">
                      <input type="checkbox" checked={hostel.isActive} onChange={() => handleHostelToggle(hostel)} />
                      <span className="toggle__slider" />
                    </label>
                    <button className="btn btn-ghost btn-sm" onClick={() => openHostelEdit(hostel)}><FiEdit2 /></button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleHostelDelete(hostel.id)}><FiTrash2 /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="card">
          <div className="card-title">Email Notification Settings</div>
          {settingsLoading ? (
            <div className="muted">Loading...</div>
          ) : (
            <div className="settings-form" style={{ marginTop: 16 }}>
              <label className="field">
                <span className="field__label">SMTP Host</span>
                <input
                  className="input"
                  value={settings.smtp_host || ''}
                  onChange={(e) => setSettings({ ...settings, smtp_host: e.target.value })}
                  placeholder="smtp.example.com"
                />
              </label>
              <label className="field">
                <span className="field__label">SMTP Port</span>
                <input
                  className="input"
                  value={settings.smtp_port || ''}
                  onChange={(e) => setSettings({ ...settings, smtp_port: e.target.value })}
                  placeholder="587"
                />
              </label>
              <label className="field">
                <span className="field__label">SMTP Username</span>
                <input
                  className="input"
                  value={settings.smtp_user || ''}
                  onChange={(e) => setSettings({ ...settings, smtp_user: e.target.value })}
                  placeholder="noreply@example.com"
                />
              </label>
              <label className="field">
                <span className="field__label">SMTP Password</span>
                <input
                  type="password"
                  className="input"
                  value={settings.smtp_pass || ''}
                  onChange={(e) => setSettings({ ...settings, smtp_pass: e.target.value })}
                  placeholder="••••••••"
                />
              </label>
              <label className="field">
                <span className="field__label">From Email</span>
                <input
                  className="input"
                  value={settings.email_from || ''}
                  onChange={(e) => setSettings({ ...settings, email_from: e.target.value })}
                  placeholder="noreply@example.com"
                />
              </label>
              <div className="settings-option" style={{ marginTop: 16 }}>
                <div className="settings-option__info">
                  <div className="settings-option__label">Enable Email Notifications</div>
                  <div className="muted">Send email notifications to users and staff</div>
                </div>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={settings.email_enabled === 'true'}
                    onChange={(e) => setSettings({ ...settings, email_enabled: e.target.checked ? 'true' : 'false' })}
                  />
                  <span className="toggle__slider" />
                </label>
              </div>
              <button
                className="btn btn-teal"
                style={{ marginTop: 16 }}
                onClick={handleSettingsSave}
                disabled={settingsSaving}
              >
                {settingsSaving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Announcements Tab */}
      {activeTab === 'announcements' && (
        <div className="card">
          <div className="card-header card-header--spread">
            <div className="card-title">Announcements</div>
            <button className="btn btn-teal" onClick={() => { setEditAnn(null); setAnnForm({ title: '', body: '' }); setShowAnnModal(true) }}>
              <FiPlus /> New Announcement
            </button>
          </div>
          {annLoading ? (
            <div className="muted">Loading...</div>
          ) : announcements.length === 0 ? (
            <div className="muted">No announcements yet.</div>
          ) : (
            <div className="settings-list">
              {announcements.map(ann => (
                <div key={ann.id} className="settings-item">
                  <div className="settings-item__info">
                    <div className="settings-item__name">{ann.title}</div>
                    <div className="muted" style={{ whiteSpace: 'pre-wrap' }}>{ann.body.slice(0, 100)}{ann.body.length > 100 ? '...' : ''}</div>
                    <div className="muted" style={{ fontSize: '0.8rem', marginTop: 4 }}>
                      {new Date(ann.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="settings-item__actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => openAnnEdit(ann)}><FiEdit2 /></button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleAnnDelete(ann.id)}><FiTrash2 /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Category Modal */}
      {showCatModal && (
        <div className="modal-overlay" onClick={() => setShowCatModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">{editCat ? 'Edit Category' : 'Add Category'}</div>
            <form onSubmit={handleCatSave} className="form">
              <label className="field">
                <span className="field__label">Name</span>
                <input className="input" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} required />
              </label>
              <label className="field">
                <span className="field__label">Description (optional)</span>
                <textarea className="input" rows={3} value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
              </label>
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowCatModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-teal" disabled={catSaving}>{catSaving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hostel Modal */}
      {showHostelModal && (
        <div className="modal-overlay" onClick={() => setShowHostelModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">{editHostel ? 'Edit Hostel' : 'Add Hostel'}</div>
            <form onSubmit={handleHostelSave} className="form">
              <label className="field">
                <span className="field__label">Hostel Name</span>
                <input className="input" value={hostelForm.name} onChange={(e) => setHostelForm({ ...hostelForm, name: e.target.value })} required />
              </label>
              <label className="field">
                <span className="field__label">Blocks (comma-separated)</span>
                <input className="input" value={hostelForm.blocks} onChange={(e) => setHostelForm({ ...hostelForm, blocks: e.target.value })} placeholder="A, B, C, D" />
              </label>
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowHostelModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-teal" disabled={hostelSaving}>{hostelSaving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Announcement Modal */}
      {showAnnModal && (
        <div className="modal-overlay" onClick={() => setShowAnnModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">{editAnn ? 'Edit Announcement' : 'New Announcement'}</div>
            <form onSubmit={handleAnnSave} className="form">
              <label className="field">
                <span className="field__label">Title</span>
                <input className="input" value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} required />
              </label>
              <label className="field">
                <span className="field__label">Body</span>
                <textarea className="input" rows={5} value={annForm.body} onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })} required />
              </label>
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowAnnModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-teal" disabled={annSaving}>{annSaving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
