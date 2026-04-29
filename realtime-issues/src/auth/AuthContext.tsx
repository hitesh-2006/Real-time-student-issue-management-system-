import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { Role, User } from '../api/types'
import * as api from '../api/client'

type AuthState = {
  token: string | null
  user: User | null
  isLoading: boolean
  login: (username: string, password: string) => Promise<User>
  logout: () => void
  updateLocalPhoto: (photoUrl: string) => void
}

const AuthContext = createContext<AuthState | null>(null)

const STORAGE_KEY = 'rtissues_token'
const PHOTO_KEY = 'rtissues_local_photo'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_KEY)
  )
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let alive = true

    async function hydrate() {
      if (!token) {
        if (alive) {
          setUser(null)
          setIsLoading(false)
        }
        return
      }

      try {
        const me = await api.getMyUser(token)
        if (alive) {
          const u = me.user
          // Apply local override if exists - use user-specific key
          if (u) {
            const localPhoto = localStorage.getItem(`rtissues_local_photo_${u.id}`)
            if (localPhoto) {
              u.profilePhoto = localPhoto
            }
          }
          setUser(u)
        }
      } catch {
        // token might be invalid; clear
        localStorage.removeItem(STORAGE_KEY)
        if (alive) {
          setToken(null)
          setUser(null)
        }
      } finally {
        if (alive) setIsLoading(false)
      }
    }

    hydrate()
    return () => {
      alive = false
    }
  }, [token])

  const value = useMemo<AuthState>(
    () => ({
      token,
      user,
      isLoading,
      async login(username: string, password: string) {
        const res = await api.login(username, password)
        localStorage.setItem(STORAGE_KEY, res.token)
        setToken(res.token)
        setUser(res.user)
        return res.user
      },
      logout() {
        localStorage.removeItem(STORAGE_KEY)
        setToken(null)
        setUser(null)
      },
      updateLocalPhoto(photoUrl: string) {
        if (user) {
          localStorage.setItem(`rtissues_local_photo_${user.id}`, photoUrl)
          setUser({ ...user, profilePhoto: photoUrl })
        }
      },
    }),
    [token, user, isLoading]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export function hasRole(user: User | null, ...roles: Role[]) {
  if (!user) return false
  return roles.includes(user.role)
}
