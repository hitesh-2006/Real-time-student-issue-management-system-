import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const { token, isLoading } = useAuth()

  if (isLoading) return <div className="page">Loading…</div>
  if (!token) return <Navigate to="/login" replace />

  return <>{children}</>
}
