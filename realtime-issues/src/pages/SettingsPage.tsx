import { useState } from 'react'
import { FiLock, FiBell, FiMoon, FiSun, FiCheck } from 'react-icons/fi'
import { changePassword, updateSettings } from '../api/client'
import type { Theme } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import DashboardShell from '../components/DashboardShell'

export default function SettingsPage() {
  const { token, user } = useAuth()

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSuccess, setPasswordSuccess] = useState(false)
  const [passwordLoading, setPasswordLoading] = useState(false)

  // Settings state
  const [notifyEmail, setNotifyEmail] = useState(user?.notifyEmail ?? true)
  const [theme, setTheme] = useState<Theme>(user?.theme ?? 'light')
  const [settingsError, setSettingsError] = useState<string | null>(null)
  const [settingsSuccess, setSettingsSuccess] = useState(false)
  const [settingsLoading, setSettingsLoading] = useState(false)

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault()
    setPasswordError(null)
    setPasswordSuccess(false)

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match')
      return
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters')
      return
    }

    if (!token) return

    setPasswordLoading(true)
    try {
      await changePassword(token, currentPassword, newPassword)
      setPasswordSuccess(true)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      setPasswordError(err?.message ?? 'Failed to change password')
    } finally {
      setPasswordLoading(false)
    }
  }

  async function handleSettingsSave() {
    if (!token) return

    setSettingsError(null)
    setSettingsSuccess(false)
    setSettingsLoading(true)

    try {
      await updateSettings(token, { notifyEmail, theme })
      setSettingsSuccess(true)
      
      // Apply theme to document
      document.documentElement.setAttribute('data-theme', theme)
    } catch (err: any) {
      setSettingsError(err?.message ?? 'Failed to update settings')
    } finally {
      setSettingsLoading(false)
    }
  }

  return (
    <DashboardShell variant="student" activeKey="settings">
      <div className="page-title">Settings</div>
      <div className="muted" style={{ marginBottom: 20 }}>
        Manage your account settings and preferences.
      </div>

      <div className="stack">
        {/* Change Password Section */}
        <div className="card">
          <div className="card-header">
            <FiLock className="card-icon" />
            <div className="card-title">Change Password</div>
          </div>

          <form onSubmit={handlePasswordChange} className="settings-form">
            {passwordError && (
              <div className="error" style={{ marginBottom: 12 }}>{passwordError}</div>
            )}
            {passwordSuccess && (
              <div className="success" style={{ marginBottom: 12 }}>
                <FiCheck /> Password changed successfully!
              </div>
            )}

            <label className="field">
              <span className="field__label">Current Password</span>
              <input
                type="password"
                className="input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                disabled={passwordLoading}
              />
            </label>

            <label className="field">
              <span className="field__label">New Password</span>
              <input
                type="password"
                className="input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                disabled={passwordLoading}
              />
            </label>

            <label className="field">
              <span className="field__label">Confirm New Password</span>
              <input
                type="password"
                className="input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                disabled={passwordLoading}
              />
            </label>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={passwordLoading}
            >
              {passwordLoading ? 'Changing...' : 'Change Password'}
            </button>
          </form>
        </div>

        {/* Notification Preferences */}
        <div className="card">
          <div className="card-header">
            <FiBell className="card-icon" />
            <div className="card-title">Notification Preferences</div>
          </div>

          <div className="settings-option">
            <div className="settings-option__info">
              <div className="settings-option__label">Email Notifications</div>
              <div className="muted">Receive email updates about your issues</div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.checked)}
              />
              <span className="toggle__slider" />
            </label>
          </div>
        </div>

        {/* Theme Preferences */}
        <div className="card">
          <div className="card-header">
            {theme === 'dark' ? <FiMoon className="card-icon" /> : <FiSun className="card-icon" />}
            <div className="card-title">Appearance</div>
          </div>

          <div className="settings-option">
            <div className="settings-option__info">
              <div className="settings-option__label">Theme</div>
              <div className="muted">Choose your preferred color scheme</div>
            </div>
            <div className="theme-toggle">
              <button
                type="button"
                className={`theme-btn ${theme === 'light' ? 'theme-btn--active' : ''}`}
                onClick={() => setTheme('light')}
              >
                <FiSun /> Light
              </button>
              <button
                type="button"
                className={`theme-btn ${theme === 'dark' ? 'theme-btn--active' : ''}`}
                onClick={() => setTheme('dark')}
              >
                <FiMoon /> Dark
              </button>
            </div>
          </div>
        </div>

        {/* Save Settings Button */}
        <div className="card">
          {settingsError && (
            <div className="error" style={{ marginBottom: 12 }}>{settingsError}</div>
          )}
          {settingsSuccess && (
            <div className="success" style={{ marginBottom: 12 }}>
              <FiCheck /> Settings saved successfully!
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={handleSettingsSave}
            disabled={settingsLoading}
          >
            {settingsLoading ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </DashboardShell>
  )
}
