import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

type RoleToggle = 'student' | 'admin'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [role, setRole] = useState<RoleToggle>('student')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const title = useMemo(() => (role === 'admin' ? 'Admin' : 'Student'), [role])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()

    setError(null)
    setLoading(true)
    try {
      const user = await login(username, password)

      // Validate that selected role matches actual user role
      if (role === 'admin' && user.role !== 'admin') {
        setError('Invalid credentials for Admin login. Please select Student login.')
        return
      }
      if (role === 'student' && user.role === 'admin') {
        setError('Invalid credentials for Student login. Please select Admin login.')
        return
      }

      navigate(user.role === 'admin' ? '/admin' : '/student')
    } catch (e: any) {
      setError(e?.message ?? 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-split">
        {/* Left Panel - Branding */}
        <div className="auth-left">
          <div className="auth-left__content">
            <h1 className="platform-title">
              Real-Time Issue<br />Reporting Platform
            </h1>

            <ul className="platform-features">
              <li>
                <span className="checkmark">✓</span>
                Report issues instantly
              </li>
              <li>
                <span className="checkmark">✓</span>
                Track status transparently
              </li>
              <li>
                <span className="checkmark">✓</span>
                Faster resolution & accountability
              </li>
            </ul>
          </div>

          <div className="auth-illustration">
            <img src="/students-illustration.png" alt="Students collaborating" />
          </div>
        </div>

        {/* Right Panel - Login Form */}
        <div className="auth-right">
          <div className="auth-card">
            <div className="segmented" role="tablist" aria-label="Select role">
              <button
                type="button"
                className={`segmented__btn ${role === 'student' ? 'segmented__btn--active' : ''}`}
                onClick={() => setRole('student')}
                role="tab"
                aria-selected={role === 'student'}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="8.5" cy="7" r="4" />
                  <polyline points="17 11 19 13 23 9" />
                </svg>
                Student
              </button>
              <button
                type="button"
                className={`segmented__btn ${role === 'admin' ? 'segmented__btn--active' : ''}`}
                onClick={() => setRole('admin')}
                role="tab"
                aria-selected={role === 'admin'}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5z" />
                  <path d="M2 17l10 5 10-5" />
                  <path d="M2 12l10 5 10-5" />
                </svg>
                Admin
              </button>
            </div>

            <p className="auth-header-text">Report and track your issues</p>
            <h2 className="auth-title">Log in</h2>
            <p className="auth-subtitle">Sign in as {title} to continue</p>
            <p className="auth-subtitle">Demo user: <span className='kal'><b>admin/admin123</b></span> and <span><b>student/student123</b></span></p>

            <form className="auth-form" onSubmit={onSubmit}>
              <label className="field">
                <span className="field__label">Username</span>
                <input
                  className="input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={role === 'admin' ? 'admin' : 'student'}
                  autoComplete="username"
                />
              </label>

              <label className="field">
                <span className="field__label">Password</span>
                <div className="field__input-wrapper">
                  <input
                    className="input"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </label>

              {error ? <div className="error">{error}</div> : null}

              <div className="auth-links">
                <button type="button" className="link-btn" onClick={() => { }}>
                  Forgot Password?
                </button>
              </div>

              <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
                {loading ? 'Logging in…' : 'Log in'}
              </button>
            </form>

            <div className="auth-footer">
              <div className="auth-footer__security">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                Secure Login
              </div>
              <div className="auth-footer__copyright">
                © 2026 RealTime Issues Platform
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
