import { Navigate } from 'react-router-dom'
import type { Role } from '../api/types'
import { useAuth } from './AuthContext'

export default function RequireRole({
  roles,
  children,
}: {
  roles: Role[]
  children: React.ReactNode
}) {
  const { user, isLoading, token } = useAuth()

  if (isLoading) return <div className="page">Loading…</div>
  if (!token) return <Navigate to="/login" replace />
  if (!user || !roles.includes(user.role)) return <Navigate to="/login" replace />

  return <>{children}</>
}
